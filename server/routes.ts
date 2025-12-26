import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { insertProductSchema, insertAdminContactSchema } from "@shared/schema";
import OpenAI from "openai";

const upload = multer({ storage: multer.memoryStorage() });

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

// Bot state
let botState = {
  status: "idle" as "active" | "idle" | "error",
  lastActivity: new Date().toISOString(),
  currentAction: undefined as string | undefined,
  errorMessage: undefined as string | undefined,
  uptime: 0,
  messagesProcessed: 0,
  activeConversations: 0,
  startTime: Date.now(),
};

// OpenAI client for AI assistance
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Initialize default data on startup
  await initializeDefaultData();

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

  app.post("/api/bot/restart", async (req: Request, res: Response) => {
    try {
      botState = {
        status: "idle",
        lastActivity: new Date().toISOString(),
        currentAction: undefined,
        errorMessage: undefined,
        uptime: 0,
        messagesProcessed: 0,
        activeConversations: 0,
        startTime: Date.now(),
      };

      await storage.createBotStatusLog({
        status: "active",
        action: "Bot Restarted",
        details: "Bot was manually restarted by admin",
      });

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
      await storage.createAnalyticsSnapshot({
        period: type,
        data: {
          productsCount: products.length,
          ordersCount: orders.length,
          conversationsCount: conversations.length,
          generatedAt: new Date().toISOString(),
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
      botState.status = "active";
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
