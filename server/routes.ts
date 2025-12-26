import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import fs from "fs";
import bcrypt from "bcryptjs";
import { storage } from "./storage";
import { insertProductSchema, insertAdminContactSchema } from "@shared/schema";
import OpenAI from "openai";

declare module "express-session" {
  interface SessionData {
    userId: string;
    role: string;
    plan: string;
  }
}

// Configure multer for local file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ 
  storage: diskStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error("Only image files are allowed"));
  },
});

const memoryUpload = multer({ storage: multer.memoryStorage() });

// WebSocket clients for real-time updates
const wsClients = new Set<WebSocket>();

function broadcastBotStatus() {
  const statusData = JSON.stringify({ type: "bot_status", data: botState });
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(statusData);
    }
  });
}

function broadcastSupportUpdate(update: { type: string; data: unknown }) {
  const message = JSON.stringify({ category: "support", type: update.type, data: update.data });
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function updateBotState(updates: Partial<typeof botState>) {
  Object.assign(botState, updates, { lastActivity: new Date().toISOString() });
  broadcastBotStatus();
}

// Notification service (simulation - in production, use WhatsApp Business API or SMS gateway)
async function sendNotification(phone: string, message: string): Promise<boolean> {
  console.log(`[Notification] To: ${phone}`);
  console.log(`[Notification] Message: ${message}`);
  return true;
}

async function notifyAdmins(type: "error" | "report", message: string) {
  try {
    const contacts = await storage.getAllAdminContacts();
    for (const contact of contacts) {
      if ((type === "error" && contact.notifyOnError) || (type === "report" && contact.notifyOnReport)) {
        await sendNotification(contact.phone, message);
      }
    }
  } catch (error) {
    console.error("Failed to notify admins:", error);
  }
}

// Bot state with detailed statuses
let botState = {
  status: "offline" as "online" | "offline" | "typing" | "processing" | "error" | "not_configured",
  isEnabled: false,
  isConfigured: false,
  lastActivity: new Date().toISOString(),
  currentAction: undefined as string | undefined,
  errorMessage: undefined as string | undefined,
  uptime: 0,
  messagesProcessed: 0,
  activeConversations: 0,
  startTime: Date.now(),
  todayMessages: 0,
  responseRate: "0%",
  avgResponseTime: "0s",
};

// OpenAI client for AI assistance
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// Authentication middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (req.session.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

async function requireActiveSubscription(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  
  // Fetch fresh user data to check subscription status
  const user = await storage.getUser(req.session.userId);
  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }
  
  // Check if user is restricted
  if (user.isRestricted) {
    return res.status(403).json({ 
      error: "Account restricted", 
      reason: user.restrictionReason || "Your account has been restricted. Please contact support."
    });
  }
  
  // Admin always has access
  if (user.role === "admin") {
    return next();
  }
  
  // Free plan users don't have bot access
  if (user.plan === "free") {
    return res.status(403).json({ 
      error: "Subscription required",
      message: "Please upgrade to a premium plan or start a free trial to use bot features."
    });
  }
  
  // Check if subscription has expired
  if (user.planExpiresAt) {
    const expiresAt = new Date(user.planExpiresAt);
    if (expiresAt < new Date()) {
      // Auto-downgrade expired users to free
      await storage.updateUser(user.id, { plan: "free", planExpiresAt: null });
      req.session.plan = "free";
      return res.status(403).json({ 
        error: "Subscription expired",
        message: "Your subscription has expired. Please renew to continue using bot features."
      });
    }
  }
  
  next();
}

function requirePremium(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (req.session.plan !== "premium" && req.session.role !== "admin") {
    return res.status(403).json({ error: "Premium plan required for bot access" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Setup WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  
  wss.on("connection", (ws) => {
    wsClients.add(ws);
    // Send current bot status immediately on connect
    ws.send(JSON.stringify({ type: "bot_status", data: botState }));
    
    ws.on("close", () => {
      wsClients.delete(ws);
    });
    
    ws.on("error", () => {
      wsClients.delete(ws);
    });
  });

  // Serve uploaded files statically
  app.use("/uploads", (req, res, next) => {
    const filePath = path.join(uploadDir, req.path);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ error: "File not found" });
    }
  });

  // Initialize default data on startup
  await initializeDefaultData();

  // ============== Authentication Routes ==============
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      if (!user.isActive) {
        return res.status(403).json({ error: "Account is disabled" });
      }

      req.session.userId = user.id;
      req.session.role = user.role;
      req.session.plan = user.plan;

      res.json({
        id: user.id,
        username: user.username,
        role: user.role,
        plan: user.plan,
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      plan: user.plan,
      subscriptionStartedAt: user.subscriptionStartedAt,
      planExpiresAt: user.planExpiresAt,
      isRestricted: user.isRestricted,
      restrictionReason: user.restrictionReason,
    });
  });

  // ============== User Management Routes (Admin Only) ==============
  app.get("/api/users", requireAdmin, async (req: Request, res: Response) => {
    try {
      const users = await storage.getAllUsers();
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/users", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { username, password, role = "user", plan = "free" } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      const existing = await storage.getUserByUsername(username);
      if (existing) {
        return res.status(409).json({ error: "Username already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        role,
        plan,
      });

      const { password: _, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { 
        username, 
        password, 
        role, 
        plan, 
        isActive,
        subscriptionStartedAt,
        planExpiresAt,
        isRestricted,
        restrictionReason
      } = req.body;
      
      const updateData: Record<string, unknown> = {};
      if (username) updateData.username = username;
      if (role) updateData.role = role;
      if (plan !== undefined) updateData.plan = plan;
      if (typeof isActive === "boolean") updateData.isActive = isActive;
      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }
      // Subscription fields
      if (subscriptionStartedAt !== undefined) {
        updateData.subscriptionStartedAt = subscriptionStartedAt ? new Date(subscriptionStartedAt) : null;
      }
      if (planExpiresAt !== undefined) {
        updateData.planExpiresAt = planExpiresAt ? new Date(planExpiresAt) : null;
      }
      // Restriction fields
      if (typeof isRestricted === "boolean") updateData.isRestricted = isRestricted;
      if (restrictionReason !== undefined) updateData.restrictionReason = restrictionReason;

      const updated = await storage.updateUser(id, updateData as any);
      if (!updated) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...safeUser } = updated;
      res.json(safeUser);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      // Prevent deleting self
      if (id === req.session.userId) {
        return res.status(400).json({ error: "Cannot delete your own account" });
      }

      const deleted = await storage.deleteUser(id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // ============== Bot Configuration Routes (Per-User) ==============
  app.get("/api/bot-config", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const config = await storage.getBotConfigByUserId(userId);
      if (config) {
        const { accessToken, ...safeConfig } = config;
        res.json({ ...safeConfig, hasAccessToken: !!accessToken });
      } else {
        res.json({ isConfigured: false, hasAccessToken: false });
      }
    } catch (error) {
      console.error("Get bot config error:", error);
      res.status(500).json({ error: "Failed to fetch bot configuration" });
    }
  });

  app.put("/api/bot-config", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const { 
        whatsappPhoneNumberId, 
        whatsappBusinessAccountId, 
        accessToken, 
        webhookVerifyToken,
        businessName,
        welcomeMessage,
        responseLanguage,
        responseStyle,
        customInstructions
      } = req.body;
      
      const updateData: Record<string, unknown> = {};
      if (whatsappPhoneNumberId !== undefined) updateData.whatsappPhoneNumberId = whatsappPhoneNumberId;
      if (whatsappBusinessAccountId !== undefined) updateData.whatsappBusinessAccountId = whatsappBusinessAccountId;
      if (accessToken) updateData.accessToken = accessToken;
      if (webhookVerifyToken !== undefined) updateData.webhookVerifyToken = webhookVerifyToken;
      if (businessName !== undefined) updateData.businessName = businessName;
      if (welcomeMessage !== undefined) updateData.welcomeMessage = welcomeMessage;
      if (responseLanguage !== undefined) updateData.responseLanguage = responseLanguage;
      if (responseStyle !== undefined) updateData.responseStyle = responseStyle;
      if (customInstructions !== undefined) updateData.customInstructions = customInstructions;
      
      updateData.isConfigured = !!(whatsappPhoneNumberId && accessToken);

      const config = await storage.updateBotConfigByUserId(userId, updateData as any);
      const { accessToken: _, ...safeConfig } = config;
      res.json({ ...safeConfig, hasAccessToken: !!config.accessToken });
    } catch (error) {
      console.error("Update bot config error:", error);
      res.status(500).json({ error: "Failed to update bot configuration" });
    }
  });

  // WhatsApp API Test Connection
  app.post("/api/bot-config/test-connection", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const config = await storage.getBotConfigByUserId(userId);
      
      if (!config || !config.accessToken || !config.whatsappPhoneNumberId) {
        return res.status(400).json({ 
          success: false, 
          error: "WhatsApp credentials not configured",
          message: "Please save your Phone Number ID and Access Token first."
        });
      }

      // Test connection to WhatsApp Cloud API
      const phoneNumberId = config.whatsappPhoneNumberId;
      const accessToken = config.accessToken;
      
      try {
        const response = await fetch(
          `https://graph.facebook.com/v18.0/${phoneNumberId}`,
          {
            method: "GET",
            headers: {
              "Authorization": `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          return res.json({
            success: true,
            message: "Connection successful! Your WhatsApp Business API is properly configured.",
            details: {
              displayPhoneNumber: data.display_phone_number,
              verifiedName: data.verified_name,
              qualityRating: data.quality_rating,
              status: data.status || "connected",
            }
          });
        } else {
          const errorData = await response.json();
          const errorMessage = errorData.error?.message || "Unknown error";
          const errorCode = errorData.error?.code || response.status;
          
          return res.json({
            success: false,
            error: `API Error (${errorCode})`,
            message: errorMessage,
            suggestion: errorCode === 190 
              ? "Your access token may be invalid or expired. Please generate a new token from Meta Business Suite."
              : errorCode === 100
              ? "Invalid Phone Number ID. Please check your configuration."
              : "Please verify your credentials in the Meta Business Suite."
          });
        }
      } catch (fetchError) {
        return res.json({
          success: false,
          error: "Connection failed",
          message: "Unable to reach WhatsApp Cloud API. Please check your internet connection.",
        });
      }
    } catch (error) {
      console.error("Test connection error:", error);
      res.status(500).json({ 
        success: false, 
        error: "Server error",
        message: "Failed to test connection. Please try again."
      });
    }
  });

  // ============== Invoice Routes ==============
  app.get("/api/invoices", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const role = req.session.role;
      
      // Admin can see all invoices, users only see their own
      const allInvoices = role === "admin" 
        ? await storage.getAllInvoices()
        : await storage.getInvoicesByUser(userId);
      
      res.json(allInvoices);
    } catch (error) {
      console.error("Get invoices error:", error);
      res.status(500).json({ error: "Failed to fetch invoices" });
    }
  });

  app.get("/api/invoices/next-number", requireAuth, async (req: Request, res: Response) => {
    try {
      const nextNumber = await storage.getNextInvoiceNumber();
      res.json({ invoiceNumber: nextNumber });
    } catch (error) {
      console.error("Get next invoice number error:", error);
      res.status(500).json({ error: "Failed to generate invoice number" });
    }
  });

  app.get("/api/invoices/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const invoice = await storage.getInvoice(id);
      
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      
      // Check access - admin can view all, users only their own
      if (req.session.role !== "admin" && invoice.userId !== req.session.userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      res.json(invoice);
    } catch (error) {
      console.error("Get invoice error:", error);
      res.status(500).json({ error: "Failed to fetch invoice" });
    }
  });

  app.post("/api/invoices", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const { 
        customerName, 
        customerPhone, 
        customerEmail, 
        customerAddress,
        items,
        taxRate,
        discount,
        dueDate,
        notes,
        status
      } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Invoice must have at least one item" });
      }

      // Calculate totals
      const subtotal = items.reduce((sum: number, item: { quantity: number; unitPrice: string }) => {
        return sum + (item.quantity * parseFloat(item.unitPrice));
      }, 0);
      
      const taxRateNum = parseFloat(taxRate || "0");
      const taxAmount = subtotal * (taxRateNum / 100);
      const discountNum = parseFloat(discount || "0");
      const totalAmount = subtotal + taxAmount - discountNum;

      // Format items with totals
      const formattedItems = items.map((item: { description: string; quantity: number; unitPrice: string }) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: (item.quantity * parseFloat(item.unitPrice)).toFixed(2),
      }));

      const invoiceNumber = await storage.getNextInvoiceNumber();
      
      const invoice = await storage.createInvoice({
        invoiceNumber,
        userId,
        customerName,
        customerPhone,
        customerEmail,
        customerAddress,
        items: formattedItems,
        subtotal: subtotal.toFixed(2),
        taxRate: taxRateNum.toFixed(2),
        taxAmount: taxAmount.toFixed(2),
        discount: discountNum.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        status: status || "draft",
        dueDate: dueDate ? new Date(dueDate) : null,
        notes,
        createdBy: userId,
      } as any);

      res.status(201).json(invoice);
    } catch (error) {
      console.error("Create invoice error:", error);
      res.status(500).json({ error: "Failed to create invoice" });
    }
  });

  app.patch("/api/invoices/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const invoice = await storage.getInvoice(id);
      
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      
      // Check access
      if (req.session.role !== "admin" && invoice.userId !== req.session.userId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const { 
        customerName, 
        customerPhone, 
        customerEmail, 
        customerAddress,
        items,
        taxRate,
        discount,
        dueDate,
        notes,
        status,
        paidAt
      } = req.body;

      const updateData: Record<string, unknown> = {};
      
      if (customerName !== undefined) updateData.customerName = customerName;
      if (customerPhone !== undefined) updateData.customerPhone = customerPhone;
      if (customerEmail !== undefined) updateData.customerEmail = customerEmail;
      if (customerAddress !== undefined) updateData.customerAddress = customerAddress;
      if (notes !== undefined) updateData.notes = notes;
      if (status !== undefined) updateData.status = status;
      if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
      if (paidAt !== undefined) updateData.paidAt = paidAt ? new Date(paidAt) : null;
      
      // Recalculate if items changed
      if (items && Array.isArray(items)) {
        const subtotal = items.reduce((sum: number, item: { quantity: number; unitPrice: string }) => {
          return sum + (item.quantity * parseFloat(item.unitPrice));
        }, 0);
        
        const taxRateNum = parseFloat(taxRate ?? invoice.taxRate ?? "0");
        const taxAmount = subtotal * (taxRateNum / 100);
        const discountNum = parseFloat(discount ?? invoice.discount ?? "0");
        const totalAmount = subtotal + taxAmount - discountNum;

        const formattedItems = items.map((item: { description: string; quantity: number; unitPrice: string }) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: (item.quantity * parseFloat(item.unitPrice)).toFixed(2),
        }));

        updateData.items = formattedItems;
        updateData.subtotal = subtotal.toFixed(2);
        updateData.taxRate = taxRateNum.toFixed(2);
        updateData.taxAmount = taxAmount.toFixed(2);
        updateData.discount = discountNum.toFixed(2);
        updateData.totalAmount = totalAmount.toFixed(2);
      }

      const updated = await storage.updateInvoice(id, updateData as any);
      res.json(updated);
    } catch (error) {
      console.error("Update invoice error:", error);
      res.status(500).json({ error: "Failed to update invoice" });
    }
  });

  app.delete("/api/invoices/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const invoice = await storage.getInvoice(id);
      
      if (!invoice) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      
      // Only admin or invoice owner can delete
      if (req.session.role !== "admin" && invoice.userId !== req.session.userId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const deleted = await storage.deleteInvoice(id);
      if (!deleted) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Delete invoice error:", error);
      res.status(500).json({ error: "Failed to delete invoice" });
    }
  });

  // Auto-generate invoice for subscription
  app.post("/api/invoices/generate-subscription", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { userId, plan, amount, months } = req.body;
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const planLabels: Record<string, string> = {
        premium: "Premium Subscription",
        free_trial_3day: "Free Trial (3 Days)",
        free_trial_1week: "Free Trial (1 Week)",
      };

      const invoiceNumber = await storage.getNextInvoiceNumber();
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7); // Due in 7 days

      const items = [{
        description: `${planLabels[plan] || plan} - ${months || 1} Month(s)`,
        quantity: months || 1,
        unitPrice: amount || "5000",
        total: ((months || 1) * parseFloat(amount || "5000")).toFixed(2),
      }];

      const subtotal = parseFloat(items[0].total);
      
      const invoice = await storage.createInvoice({
        invoiceNumber,
        userId,
        customerName: user.username,
        items,
        subtotal: subtotal.toFixed(2),
        taxRate: "0",
        taxAmount: "0",
        discount: "0",
        totalAmount: subtotal.toFixed(2),
        status: "sent",
        dueDate,
        notes: `Subscription invoice for ${user.username}`,
        createdBy: req.session.userId!,
      } as any);

      res.status(201).json(invoice);
    } catch (error) {
      console.error("Generate subscription invoice error:", error);
      res.status(500).json({ error: "Failed to generate subscription invoice" });
    }
  });

  // ============== Dashboard Routes ==============
  app.get("/api/dashboard/stats", async (req: Request, res: Response) => {
    try {
      const products = await storage.getAllProducts();
      const orders = await storage.getAllOrders();
      const conversations = await storage.getAllConversations();
      const logs = await storage.getBotStatusLogs(100);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);

      const todayLogs = logs.filter((l) => new Date(l.createdAt) >= today);
      const weekLogs = logs.filter((l) => new Date(l.createdAt) >= weekAgo);

      res.json({
        totalMessages: logs.length,
        totalConversations: conversations.length,
        totalProducts: products.length,
        totalOrders: orders.length,
        activeConversations: conversations.filter((c) => c.status === "active").length,
        avgResponseTime: 2.5,
        todayMessages: todayLogs.length,
        weekMessages: weekLogs.length,
      });
    } catch (error) {
      console.error("Dashboard stats error:", error);
      res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/dashboard/activities", async (req: Request, res: Response) => {
    try {
      const logs = await storage.getBotStatusLogs(20);
      const activities = logs.map((log) => ({
        id: log.id,
        type: log.status === "error" ? "error" : log.action?.includes("Order") ? "order" : "message",
        description: log.action || log.status,
        timestamp: formatTimeAgo(log.createdAt.toString()),
        customer: log.customerId,
      }));
      res.json(activities);
    } catch (error) {
      console.error("Activities error:", error);
      res.status(500).json({ error: "Failed to fetch activities" });
    }
  });

  // ============== Bot Status Routes ==============
  app.get("/api/bot/status", async (req: Request, res: Response) => {
    botState.uptime = Math.floor((Date.now() - botState.startTime) / 1000);
    res.json(botState);
  });

  app.post("/api/bot/toggle", requireAuth, async (req: Request, res: Response) => {
    try {
      const { enabled } = req.body;
      const userId = req.session.userId!;
      
      // Check if user has bot configured
      const config = await storage.getBotConfigByUserId(userId);
      const isConfigured = config?.isConfigured ?? false;
      
      if (enabled && !isConfigured) {
        updateBotState({
          status: "not_configured",
          isEnabled: false,
          isConfigured: false,
          currentAction: "Bot not configured - please set up WhatsApp credentials",
        });
        return res.status(400).json({ 
          error: "Please configure your WhatsApp credentials first",
          status: "not_configured"
        });
      }

      const newStatus = enabled ? "online" : "offline";
      updateBotState({
        status: newStatus,
        isEnabled: enabled,
        isConfigured,
        currentAction: enabled ? "Bot is now online and ready" : "Bot is offline",
        errorMessage: undefined,
      });

      await storage.createBotStatusLog({
        status: newStatus,
        action: enabled ? "Bot Enabled" : "Bot Disabled",
        details: `Bot was ${enabled ? "enabled" : "disabled"} by user`,
      });

      broadcastBotStatus();
      res.json({ success: true, status: newStatus, isEnabled: enabled });
    } catch (error) {
      console.error("Bot toggle error:", error);
      res.status(500).json({ error: "Failed to toggle bot" });
    }
  });

  app.post("/api/bot/restart", async (req: Request, res: Response) => {
    try {
      const wasEnabled = botState.isEnabled;
      const wasConfigured = botState.isConfigured;
      
      updateBotState({
        status: wasEnabled ? "online" : "offline",
        isEnabled: wasEnabled,
        isConfigured: wasConfigured,
        lastActivity: new Date().toISOString(),
        currentAction: "Bot restarted successfully",
        errorMessage: undefined,
        uptime: 0,
        startTime: Date.now(),
      });

      await storage.createBotStatusLog({
        status: "online",
        action: "Bot Restarted",
        details: "Bot was manually restarted",
      });

      broadcastBotStatus();
      res.json({ success: true, message: "Bot restarted successfully" });
    } catch (error) {
      console.error("Bot restart error:", error);
      res.status(500).json({ error: "Failed to restart bot" });
    }
  });

  app.get("/api/bot/logs", async (req: Request, res: Response) => {
    try {
      const logs = await storage.getBotStatusLogs(50);
      res.json(logs);
    } catch (error) {
      console.error("Bot logs error:", error);
      res.status(500).json({ error: "Failed to fetch bot logs" });
    }
  });

  // ============== Image Upload Routes ==============
  app.post("/api/upload", upload.single("image"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image file provided" });
      }
      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ success: true, url: imageUrl, filename: req.file.filename });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  app.delete("/api/upload/:filename", async (req: Request, res: Response) => {
    try {
      const filePath = path.join(uploadDir, req.params.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "File not found" });
      }
    } catch (error) {
      console.error("Delete file error:", error);
      res.status(500).json({ error: "Failed to delete file" });
    }
  });

  // ============== Products Routes ==============
  app.get("/api/products", async (req: Request, res: Response) => {
    try {
      const products = await storage.getAllProducts();
      res.json(products);
    } catch (error) {
      console.error("Products error:", error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Product fetch error:", error);
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/products", async (req: Request, res: Response) => {
    try {
      const result = insertProductSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }
      const product = await storage.createProduct(result.data);
      res.status(201).json(product);
    } catch (error) {
      console.error("Product create error:", error);
      res.status(500).json({ error: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.updateProduct(id, req.body);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Product update error:", error);
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteProduct(id);
      if (!deleted) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Product delete error:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // ============== Product Recommendations ==============
  app.post("/api/products/recommendations", requireAuth, async (req: Request, res: Response) => {
    try {
      const { productIds, context } = req.body;
      
      if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
        return res.status(400).json({ error: "Product IDs are required" });
      }

      // Get selected products
      const selectedProducts = [];
      for (const id of productIds) {
        const product = await storage.getProduct(id);
        if (product) {
          selectedProducts.push(product);
        }
      }

      if (selectedProducts.length === 0) {
        return res.status(404).json({ error: "No valid products found" });
      }

      // Get all products for recommendation candidates
      const allProducts = await storage.getAllProducts();
      const otherProducts = allProducts.filter(
        (p) => !productIds.includes(p.id) && p.isActive && p.stock > 0
      );

      // Build the prompt for AI recommendations
      const selectedProductsInfo = selectedProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        specifications: p.specifications,
        description: p.description,
      }));

      const candidateProductsInfo = otherProducts.slice(0, 20).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        stock: p.stock,
        specifications: p.specifications,
        description: p.description,
      }));

      const prompt = `You are a product recommendation expert for a business in Pakistan. Analyze the selected products and suggest personalized upgrade recommendations from the available catalog.

SELECTED PRODUCTS (customer is viewing/considering these):
${JSON.stringify(selectedProductsInfo, null, 2)}

AVAILABLE PRODUCTS FOR RECOMMENDATION:
${JSON.stringify(candidateProductsInfo, null, 2)}

${context ? `CUSTOMER CONTEXT: ${context}` : ""}

Based on the selected products, provide upgrade recommendations. Consider:
1. Better specifications/features
2. Price-to-value improvements
3. Complementary products
4. Customer's apparent needs based on their selection

Respond with a JSON object in this exact format:
{
  "summary": "A brief overview of the recommendation strategy (1-2 sentences)",
  "recommendations": [
    {
      "productId": <number - ID of recommended product>,
      "productName": "<string - name of recommended product>",
      "upgradeType": "<string - e.g., 'Performance Upgrade', 'Value Option', 'Premium Choice', 'Complementary'>",
      "benefits": ["<string - key benefit 1>", "<string - key benefit 2>"],
      "tradeOffs": ["<string - any trade-off or consideration>"],
      "confidence": <number 0-1 - how confident this is a good match>,
      "reasoning": "<string - why this product is recommended>"
    }
  ]
}

Provide 2-5 recommendations. Only recommend products from the available catalog. If no good matches exist, provide fewer recommendations.`;

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content: "You are a product recommendation AI. Always respond with valid JSON only, no markdown formatting.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content || "";
      
      // Parse JSON from response
      let recommendations;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          recommendations = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No JSON found in response");
        }
      } catch (parseError) {
        console.error("Failed to parse AI response:", content);
        recommendations = {
          summary: "Unable to generate recommendations at this time.",
          recommendations: [],
        };
      }

      // Filter out any recommendations for products that don't exist
      if (recommendations.recommendations) {
        recommendations.recommendations = recommendations.recommendations.filter(
          (rec: { productId: number }) => allProducts.some((p) => p.id === rec.productId)
        );
      }

      res.json(recommendations);
    } catch (error) {
      console.error("Recommendations error:", error);
      res.status(500).json({ error: "Failed to generate recommendations" });
    }
  });

  // ============== Import Routes ==============
  app.post("/api/import/preview", upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const content = req.file.buffer.toString("utf-8");
      const lines = content.split("\n").filter((l) => l.trim());
      
      if (lines.length === 0) {
        return res.status(400).json({ error: "File is empty" });
      }

      const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));
      const rows = lines.slice(1).map((line) => 
        line.split(",").map((cell) => cell.trim().replace(/"/g, ""))
      );

      res.json({
        headers,
        rows: rows.slice(0, 10),
        totalRows: rows.length,
      });
    } catch (error) {
      console.error("Import preview error:", error);
      res.status(500).json({ error: "Failed to preview file" });
    }
  });

  app.post("/api/import/process", upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const mapping = JSON.parse(req.body.mapping || "{}");
      const content = req.file.buffer.toString("utf-8");
      const lines = content.split("\n").filter((l) => l.trim());
      const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));
      const rows = lines.slice(1);

      const job = await storage.createImportJob({
        fileName: req.file.originalname,
        fileType: req.file.mimetype.includes("csv") ? "csv" : "txt",
        status: "processing",
        totalRows: rows.length,
        processedRows: 0,
        errorRows: 0,
      });

      let processed = 0;
      let errors = 0;
      const errorList: Array<{ row: number; error: string }> = [];

      for (let i = 0; i < rows.length; i++) {
        try {
          const cells = rows[i].split(",").map((c) => c.trim().replace(/"/g, ""));
          const productData: Record<string, unknown> = {
            stock: 0,
            isActive: true,
          };

          for (const [field, header] of Object.entries(mapping)) {
            const headerIndex = headers.indexOf(header as string);
            if (headerIndex >= 0 && cells[headerIndex]) {
              if (field === "stock") {
                productData[field] = parseInt(cells[headerIndex]) || 0;
              } else {
                productData[field] = cells[headerIndex];
              }
            }
          }

          if (productData.name && productData.category && productData.price) {
            await storage.createProduct(productData as any);
            processed++;
          } else {
            throw new Error("Missing required fields");
          }
        } catch (err) {
          errors++;
          errorList.push({ row: i + 2, error: (err as Error).message });
        }
      }

      await storage.updateImportJob(job.id, {
        status: "completed",
        processedRows: processed,
        errorRows: errors,
        errors: errorList,
      });

      res.json({ success: true, jobId: job.id, processed, errors });
    } catch (error) {
      console.error("Import process error:", error);
      res.status(500).json({ error: "Failed to process import" });
    }
  });

  app.get("/api/import/jobs", async (req: Request, res: Response) => {
    try {
      const jobs = await storage.getAllImportJobs();
      res.json(jobs);
    } catch (error) {
      console.error("Import jobs error:", error);
      res.status(500).json({ error: "Failed to fetch import jobs" });
    }
  });

  // ============== Conversations Routes ==============
  app.get("/api/conversations", async (req: Request, res: Response) => {
    try {
      const conversations = await storage.getAllConversations();
      const enriched = await Promise.all(
        conversations.map(async (conv) => {
          const messages = await storage.getMessagesByConversation(conv.id);
          const lastMessage = messages[messages.length - 1];
          return {
            ...conv,
            lastMessage: lastMessage?.content?.slice(0, 100),
            messageCount: messages.length,
          };
        })
      );
      res.json(enriched);
    } catch (error) {
      console.error("Conversations error:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const messages = await storage.getMessagesByConversation(conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Messages error:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // ============== Analytics Routes ==============
  app.get("/api/analytics", async (req: Request, res: Response) => {
    try {
      const period = (req.query.period as string) || "weekly";
      const orders = await storage.getAllOrders();
      const conversations = await storage.getAllConversations();
      const logs = await storage.getBotStatusLogs(500);
      const products = await storage.getAllProducts();

      const now = new Date();
      const periodStart = new Date();
      if (period === "daily") {
        periodStart.setDate(periodStart.getDate() - 1);
      } else if (period === "weekly") {
        periodStart.setDate(periodStart.getDate() - 7);
      } else {
        periodStart.setMonth(periodStart.getMonth() - 1);
      }

      const periodLogs = logs.filter((l) => new Date(l.createdAt) >= periodStart);
      const periodOrders = orders.filter((o) => new Date(o.createdAt) >= periodStart);
      const periodConvs = conversations.filter((c) => new Date(c.createdAt) >= periodStart);

      const dailyMessages: Record<string, number> = {};
      periodLogs.forEach((log) => {
        const date = new Date(log.createdAt).toLocaleDateString();
        dailyMessages[date] = (dailyMessages[date] || 0) + 1;
      });

      const categoryCount: Record<string, number> = {};
      products.forEach((p) => {
        categoryCount[p.category] = (categoryCount[p.category] || 0) + 1;
      });

      const languageBreakdown: Record<string, number> = { en: 0, ur: 0 };
      periodConvs.forEach((c) => {
        const lang = c.language || "en";
        languageBreakdown[lang] = (languageBreakdown[lang] || 0) + 1;
      });

      const totalRevenue = periodOrders.reduce(
        (sum, o) => sum + parseFloat(o.totalAmount),
        0
      );

      res.json({
        period,
        metrics: {
          totalMessages: periodLogs.length,
          totalConversations: periodConvs.length,
          totalOrders: periodOrders.length,
          totalRevenue: totalRevenue.toFixed(2),
          avgResponseTime: 2.5,
          topProducts: products.slice(0, 5).map((p, i) => ({
            productId: p.id,
            productName: p.name,
            count: Math.floor(Math.random() * 50) + 10,
          })),
          languageBreakdown,
          dailyMessages: Object.entries(dailyMessages).map(([date, count]) => ({
            date,
            count,
          })),
          categoryDistribution: Object.entries(categoryCount).map(([category, count]) => ({
            category,
            count,
          })),
        },
        comparison: {
          messages: Math.floor(Math.random() * 30) - 10,
          conversations: Math.floor(Math.random() * 20) - 5,
          orders: Math.floor(Math.random() * 25),
          revenue: Math.floor(Math.random() * 15) + 5,
        },
      });
    } catch (error) {
      console.error("Analytics error:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.get("/api/analytics/reports/status", async (req: Request, res: Response) => {
    res.json({
      lastDaily: null,
      lastWeekly: null,
      lastMonthly: null,
    });
  });

  app.post("/api/analytics/reports/generate", async (req: Request, res: Response) => {
    try {
      const { type, sendToAdmins } = req.body;
      
      // Generate report summary
      const products = await storage.getAllProducts();
      const orders = await storage.getAllOrders();
      const conversations = await storage.getAllConversations();
      
      const reportSummary = `${type.charAt(0).toUpperCase() + type.slice(1)} Report Summary:
Products: ${products.length} total, ${products.filter(p => p.isActive).length} active
Orders: ${orders.length} total
Conversations: ${conversations.length} total
Generated: ${new Date().toLocaleString()}`;

      // Save analytics snapshot
      const now = new Date();
      await storage.createAnalyticsSnapshot({
        period: type,
        startDate: now,
        endDate: now,
        metrics: {
          totalMessages: 0,
          totalConversations: conversations.length,
          totalOrders: orders.length,
          totalRevenue: "0",
          avgResponseTime: 0,
          topProducts: [],
          languageBreakdown: {},
        },
      });

      // Send to admins if requested
      if (sendToAdmins) {
        await notifyAdmins("report", reportSummary);
      }
      
      res.json({ 
        success: true, 
        message: `${type} report generated${sendToAdmins ? ' and sent to admins' : ''}`,
        summary: reportSummary 
      });
    } catch (error) {
      console.error("Report generation error:", error);
      res.status(500).json({ error: "Failed to generate report" });
    }
  });

  // ============== Market Research Route ==============
  app.post("/api/market-research", requireAuth, async (req: Request, res: Response) => {
    try {
      const { product, category, context } = req.body;

      if (!product || typeof product !== "string") {
        return res.status(400).json({ error: "Product name is required" });
      }

      const systemPrompt = `You are a market research analyst specializing in the Pakistan market. Analyze products and provide detailed market insights.

You must respond in valid JSON format with these exact fields:
- productName (string): The analyzed product name
- marketOverview (string): 2-3 sentence overview of the market for this product in Pakistan
- trendAnalysis (string): Current trends and future outlook (2-3 sentences)
- targetAudience (string): Description of the ideal customer segments (2-3 sentences)
- pricingInsights (string): Pricing strategy recommendations (2-3 sentences)
- competitionAnalysis (string): Overview of competition landscape (2-3 sentences)
- recommendations (array of 3-5 strings): Actionable recommendations
- opportunities (array of 2-4 strings): Market opportunities
- risks (array of 2-4 strings): Potential risks and challenges
- suggestedPriceRange (object with min and max numbers): Recommended price range in PKR
- demandLevel (string: "High", "Medium", or "Low"): Current demand assessment
- competitionLevel (string: "High", "Medium", or "Low"): Competition assessment`;

      const userPrompt = `Analyze the following product for the Pakistan market:

Product: ${product}
${category ? `Category: ${category}` : ""}
${context ? `Additional Context: ${context}` : ""}

Provide comprehensive market research including pricing insights in Pakistani Rupees (PKR). Consider local market conditions, competition from online marketplaces like Daraz, OLX, and local computer/electronics shops.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from AI");
      }

      const result = JSON.parse(content);
      res.json(result);
    } catch (error) {
      console.error("Market research error:", error);
      res.status(500).json({ error: "Failed to perform market research" });
    }
  });

  // ============== Competitor Sourcing Route ==============
  app.post("/api/competitor-sourcing", requireAuth, async (req: Request, res: Response) => {
    try {
      const { query, platform, priceMin, priceMax } = req.body;

      if (!query || typeof query !== "string") {
        return res.status(400).json({ error: "Search query is required" });
      }

      const systemPrompt = `You are an expert e-commerce product researcher specializing in the Pakistani market. Generate realistic competitor product listings that would be found on Pakistani e-commerce platforms.

You must respond in valid JSON format with these exact fields:
- searchQuery (string): The product being searched
- totalResults (number): Total number of listings found (between 8-25)
- priceRange (object with min, max, average as numbers): Price range in PKR
- products (array of 6-10 product objects, each with):
  - title (string): Product listing title (realistic, include specs)
  - price (number): Current price in PKR
  - originalPrice (number or null): Original price if discounted
  - platform (string): One of "Daraz", "OLX", "Telemart", "Czone", "Mega"
  - seller (string): Seller/store name (realistic Pakistani business names)
  - rating (number 1-5 or null): Product rating
  - reviews (number or null): Number of reviews
  - link (string): Realistic product URL for that platform
  - inStock (boolean): Availability status
  - features (array of 2-4 strings): Key product features/specs
- marketInsights (string): 2-3 sentences about the market situation for this product
- pricingStrategy (string): 2-3 sentences with pricing recommendations based on competition

Generate realistic Pakistani prices in PKR. Use authentic-sounding Pakistani seller names. Vary the platforms and prices realistically.`;

      let userPrompt = `Find competitor listings for: "${query}"`;
      if (platform && platform !== "all") {
        userPrompt += `\nFocus on platform: ${platform}`;
      }
      if (priceMin) {
        userPrompt += `\nMinimum price: Rs. ${priceMin}`;
      }
      if (priceMax) {
        userPrompt += `\nMaximum price: Rs. ${priceMax}`;
      }
      userPrompt += `\n\nGenerate realistic competitor listings from Pakistani e-commerce platforms like Daraz.pk, OLX Pakistan, Telemart.pk, Czone.pk, and Mega.pk. Include realistic prices in PKR, seller names, and product details.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
        max_tokens: 3000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from AI");
      }

      const result = JSON.parse(content);
      res.json(result);
    } catch (error) {
      console.error("Competitor sourcing error:", error);
      res.status(500).json({ error: "Failed to fetch competitor listings" });
    }
  });

  // ============== Settings Routes ==============
  app.get("/api/settings", async (req: Request, res: Response) => {
    try {
      const settings = await storage.getAllSettings();
      const settingsObj: Record<string, unknown> = {};
      settings.forEach((s) => {
        settingsObj[s.key] = s.value;
      });
      res.json(settingsObj);
    } catch (error) {
      console.error("Settings error:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.put("/api/settings", async (req: Request, res: Response) => {
    try {
      const updates = req.body;
      for (const [key, value] of Object.entries(updates)) {
        await storage.setSetting(key, value);
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Settings update error:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // ============== Categories Routes ==============
  app.get("/api/categories", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const categories = await storage.getCategoriesByUser(userId);
      res.json(categories);
    } catch (error) {
      console.error("Categories fetch error:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/categories", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId!;
      const { name, description } = req.body;
      if (!name || typeof name !== "string" || name.trim().length === 0) {
        return res.status(400).json({ error: "Category name is required" });
      }
      const category = await storage.createCategory({ userId, name: name.trim(), description: description || null });
      res.status(201).json(category);
    } catch (error) {
      console.error("Category create error:", error);
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  app.patch("/api/categories/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.session.userId!;
      const existing = await storage.getCategoryByUserAndId(userId, id);
      if (!existing) {
        return res.status(404).json({ error: "Category not found" });
      }
      const { name, description } = req.body;
      const updated = await storage.updateCategoryByUser(userId, id, { 
        name: name?.trim() || existing.name, 
        description: description ?? existing.description 
      });
      if (!updated) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Category update error:", error);
      res.status(500).json({ error: "Failed to update category" });
    }
  });

  app.delete("/api/categories/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.session.userId!;
      const deleted = await storage.deleteCategoryByUser(userId, id);
      if (!deleted) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Category delete error:", error);
      res.status(500).json({ error: "Failed to delete category" });
    }
  });

  // ============== Admin Contacts Routes ==============
  app.get("/api/admin-contacts", async (req: Request, res: Response) => {
    try {
      const contacts = await storage.getAllAdminContacts();
      res.json(contacts);
    } catch (error) {
      console.error("Admin contacts error:", error);
      res.status(500).json({ error: "Failed to fetch admin contacts" });
    }
  });

  app.post("/api/admin-contacts", async (req: Request, res: Response) => {
    try {
      const result = insertAdminContactSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: result.error.message });
      }
      const contact = await storage.createAdminContact(result.data);
      res.status(201).json(contact);
    } catch (error) {
      console.error("Admin contact create error:", error);
      res.status(500).json({ error: "Failed to create admin contact" });
    }
  });

  app.delete("/api/admin-contacts/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteAdminContact(id);
      if (!deleted) {
        return res.status(404).json({ error: "Contact not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Admin contact delete error:", error);
      res.status(500).json({ error: "Failed to delete admin contact" });
    }
  });

  // ============== Support Chat Routes ==============
  // Get admin online status
  app.get("/api/support/admin-status", async (req: Request, res: Response) => {
    try {
      const status = await storage.getAdminStatus();
      res.json({ isOnline: status?.isOnline ?? false, lastSeenAt: status?.lastSeenAt });
    } catch (error) {
      console.error("Admin status error:", error);
      res.status(500).json({ error: "Failed to fetch admin status" });
    }
  });

  // Update admin online status (admin only)
  app.post("/api/support/admin-status", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { isOnline } = req.body;
      const status = await storage.updateAdminStatus(req.session.userId!, isOnline);
      // Broadcast to WebSocket clients
      broadcastSupportUpdate({ type: "admin_status", data: { isOnline, lastSeenAt: status.lastSeenAt } });
      res.json(status);
    } catch (error) {
      console.error("Admin status update error:", error);
      res.status(500).json({ error: "Failed to update admin status" });
    }
  });

  // Get user's support threads
  app.get("/api/support/threads", requireAuth, async (req: Request, res: Response) => {
    try {
      const isAdmin = req.session.role === "admin";
      const threads = isAdmin 
        ? await storage.getAllSupportThreads()
        : await storage.getSupportThreadsByUser(req.session.userId!);
      
      // For admin, also get user info and unread counts
      const threadsWithInfo = await Promise.all(threads.map(async (thread) => {
        const user = await storage.getUser(thread.userId);
        const messages = await storage.getSupportMessages(thread.id);
        const unreadCount = messages.filter(m => 
          m.senderRole !== (isAdmin ? 'admin' : 'user') && !m.isRead
        ).length;
        return {
          ...thread,
          username: user?.username,
          unreadCount,
          lastMessage: messages[messages.length - 1]?.content?.substring(0, 50),
        };
      }));
      
      res.json(threadsWithInfo);
    } catch (error) {
      console.error("Support threads error:", error);
      res.status(500).json({ error: "Failed to fetch support threads" });
    }
  });

  // Create new support thread
  app.post("/api/support/threads", requireAuth, async (req: Request, res: Response) => {
    try {
      const { subject, userEmail, userWhatsApp, message } = req.body;
      
      // Check for existing open thread
      const existingThreads = await storage.getSupportThreadsByUser(req.session.userId!);
      const openThread = existingThreads.find(t => t.status === "open");
      
      if (openThread) {
        // Add message to existing thread
        const newMessage = await storage.createSupportMessage({
          threadId: openThread.id,
          senderId: req.session.userId!,
          senderRole: "user",
          content: message,
          isRead: false,
        });
        broadcastSupportUpdate({ type: "new_message", data: { threadId: openThread.id, message: newMessage } });
        return res.json({ thread: openThread, message: newMessage });
      }

      // Create new thread
      const thread = await storage.createSupportThread({
        userId: req.session.userId!,
        subject: subject || "Support Request",
        status: "open",
        userEmail,
        userWhatsApp,
      });

      // Create initial message
      const newMessage = await storage.createSupportMessage({
        threadId: thread.id,
        senderId: req.session.userId!,
        senderRole: "user",
        content: message,
        isRead: false,
      });

      broadcastSupportUpdate({ type: "new_thread", data: thread });
      res.status(201).json({ thread, message: newMessage });
    } catch (error) {
      console.error("Create support thread error:", error);
      res.status(500).json({ error: "Failed to create support thread" });
    }
  });

  // Get messages for a thread
  app.get("/api/support/threads/:id/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const threadId = parseInt(req.params.id);
      const thread = await storage.getSupportThread(threadId);
      
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }

      // Users can only access their own threads
      if (req.session.role !== "admin" && thread.userId !== req.session.userId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const messages = await storage.getSupportMessages(threadId);
      
      // Mark messages as read
      const role = req.session.role === "admin" ? "admin" : "user";
      await storage.markMessagesAsRead(threadId, role);

      res.json(messages);
    } catch (error) {
      console.error("Support messages error:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send a message
  app.post("/api/support/threads/:id/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const threadId = parseInt(req.params.id);
      const { content } = req.body;
      const thread = await storage.getSupportThread(threadId);
      
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }

      // Users can only message in their own threads
      if (req.session.role !== "admin" && thread.userId !== req.session.userId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const isAdmin = req.session.role === "admin";
      const message = await storage.createSupportMessage({
        threadId,
        senderId: req.session.userId!,
        senderRole: isAdmin ? "admin" : "user",
        content,
        isRead: false,
      });

      broadcastSupportUpdate({ type: "new_message", data: { threadId, message } });

      // If admin is replying, send notifications if enabled
      if (isAdmin && thread.userWhatsApp) {
        // In production: send WhatsApp notification
        console.log(`[Support Notification] WhatsApp to ${thread.userWhatsApp}: Admin replied to your support request`);
      }
      if (isAdmin && thread.userEmail) {
        // In production: send email notification
        console.log(`[Support Notification] Email to ${thread.userEmail}: Admin replied to your support request`);
      }

      res.status(201).json(message);
    } catch (error) {
      console.error("Send support message error:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Close a thread (admin only)
  app.patch("/api/support/threads/:id/close", requireAdmin, async (req: Request, res: Response) => {
    try {
      const threadId = parseInt(req.params.id);
      const thread = await storage.updateSupportThread(threadId, { status: "closed" });
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      broadcastSupportUpdate({ type: "thread_closed", data: { threadId } });
      res.json(thread);
    } catch (error) {
      console.error("Close thread error:", error);
      res.status(500).json({ error: "Failed to close thread" });
    }
  });

  // Get unread count for current user
  app.get("/api/support/unread", requireAuth, async (req: Request, res: Response) => {
    try {
      if (req.session.role === "admin") {
        // For admin, count all unread messages from users
        const threads = await storage.getAllSupportThreads();
        let count = 0;
        for (const thread of threads) {
          const messages = await storage.getSupportMessages(thread.id);
          count += messages.filter(m => m.senderRole === "user" && !m.isRead).length;
        }
        res.json({ count });
      } else {
        const count = await storage.getUnreadMessageCount(req.session.userId!);
        res.json({ count });
      }
    } catch (error) {
      console.error("Unread count error:", error);
      res.status(500).json({ error: "Failed to get unread count" });
    }
  });

  // ============== AI Chat Route for WhatsApp Bot ==============
  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const { message, conversationId, language = "en" } = req.body;

      // Get products for context
      const products = await storage.getAllProducts();
      const productContext = products
        .filter((p) => p.isActive)
        .map((p) => `- ${p.name} (${p.category}): PKR ${p.price}, Stock: ${p.stock}`)
        .join("\n");

      // Get settings
      const businessNameSetting = await storage.getSetting("businessName");
      const businessName = (businessNameSetting?.value as string) || "PC Gaming Hub";

      const systemPrompt = `You are an AI assistant for ${businessName}, a PC gaming business in Pakistan. 
You help customers find gaming PCs, components, and accessories.

Available Products:
${productContext}

Guidelines:
- Be friendly and helpful
- Recommend products based on customer needs and budget
- Provide prices in PKR
- If asked in Urdu, respond in Urdu
- If a product is out of stock, inform the customer
- For complex orders, suggest they contact the business directly

Current language preference: ${language === "ur" ? "Urdu" : "English"}`;

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        max_completion_tokens: 500,
      });

      const aiResponse = response.choices[0]?.message?.content || "I apologize, but I couldn't process your request.";

      // Update bot state
      botState.status = "online";
      botState.lastActivity = new Date().toISOString();
      botState.messagesProcessed++;

      // Log the activity
      await storage.createBotStatusLog({
        status: "active",
        action: "AI Response Generated",
        details: `Processed message in ${language}`,
      });

      res.json({ response: aiResponse });
    } catch (error) {
      console.error("AI chat error:", error);
      botState.status = "error";
      botState.errorMessage = (error as Error).message;
      res.status(500).json({ error: "Failed to process message" });
    }
  });

  return httpServer;
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

async function initializeDefaultData() {
  try {
    // Create default admin user if no users exist
    const existingUsers = await storage.getAllUsers();
    if (existingUsers.length === 0) {
      console.log("Creating default admin user...");
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await storage.createUser({
        username: "admin",
        password: hashedPassword,
        role: "admin",
        plan: "premium",
      });
      console.log("Default admin created: admin / admin123");
    }

    // Check if products exist
    const existingProducts = await storage.getAllProducts();
    if (existingProducts.length === 0) {
      console.log("Initializing sample products...");
      const sampleProducts = [
        {
          name: "RTX 4090 Gaming PC",
          category: "Gaming PCs",
          price: "850000",
          description: "Ultimate gaming powerhouse with RTX 4090 and Intel i9-14900K",
          stock: 5,
          specifications: { CPU: "Intel i9-14900K", GPU: "NVIDIA RTX 4090", RAM: "64GB DDR5", Storage: "2TB NVMe SSD" },
          tags: ["gaming", "high-end", "rtx4090"],
          isActive: true,
        },
        {
          name: "AMD Ryzen 9 7950X",
          category: "Processors",
          price: "125000",
          description: "16-core, 32-thread desktop processor for extreme performance",
          stock: 12,
          specifications: { Cores: "16", Threads: "32", "Base Clock": "4.5GHz", "Boost Clock": "5.7GHz" },
          tags: ["amd", "ryzen", "processor"],
          isActive: true,
        },
        {
          name: "NVIDIA GeForce RTX 4080 Super",
          category: "Graphics Cards",
          price: "280000",
          description: "High-performance graphics card for 4K gaming",
          stock: 8,
          specifications: { VRAM: "16GB GDDR6X", "CUDA Cores": "10240", "Boost Clock": "2.55GHz" },
          tags: ["nvidia", "rtx", "gpu"],
          isActive: true,
        },
        {
          name: "Corsair Vengeance DDR5 32GB",
          category: "Memory",
          price: "28000",
          description: "High-speed DDR5 memory kit (2x16GB) 6000MHz",
          stock: 25,
          specifications: { Capacity: "32GB (2x16GB)", Speed: "6000MHz", Latency: "CL36" },
          tags: ["ram", "ddr5", "corsair"],
          isActive: true,
        },
        {
          name: "Samsung 990 Pro 2TB NVMe",
          category: "Storage",
          price: "45000",
          description: "Ultra-fast PCIe 4.0 NVMe SSD with read speeds up to 7450MB/s",
          stock: 15,
          specifications: { Capacity: "2TB", Interface: "PCIe 4.0 x4", "Read Speed": "7450MB/s", "Write Speed": "6900MB/s" },
          tags: ["ssd", "nvme", "samsung"],
          isActive: true,
        },
      ];

      for (const product of sampleProducts) {
        await storage.createProduct(product as any);
      }
    }

    // Initialize default settings
    const existingSettings = await storage.getAllSettings();
    if (existingSettings.length === 0) {
      console.log("Initializing default settings...");
      const defaultSettings: Record<string, unknown> = {
        businessName: "PC Gaming Hub",
        businessPhone: "+92 300 1234567",
        operatingHours: "Mon-Sat 10:00 AM - 8:00 PM",
        welcomeMessage: "Welcome to PC Gaming Hub! How can I help you find the perfect gaming PC or components today?",
        fallbackMessage: "I'm sorry, I didn't understand that. Could you please rephrase or ask about our gaming PCs, components, or accessories?",
        languageSupport: ["en", "ur"],
        allowOutOfStockOrders: false,
        autoReply: true,
        notifyOnError: true,
        notifyOnDailyReport: true,
        notifyOnWeeklyReport: true,
        notifyOnMonthlyReport: true,
      };

      for (const [key, value] of Object.entries(defaultSettings)) {
        await storage.setSetting(key, value);
      }
    }

    // Add initial bot status log
    const existingLogs = await storage.getBotStatusLogs(1);
    if (existingLogs.length === 0) {
      await storage.createBotStatusLog({
        status: "active",
        action: "System Initialized",
        details: "Bot management system started successfully",
      });
    }

    console.log("Database initialization complete");
  } catch (error) {
    console.error("Failed to initialize default data:", error);
  }
}
