import { eq, desc, sql, and, gte, like, or } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  products,
  customerConversations,
  chatMessages,
  orders,
  botStatusLogs,
  analyticsSnapshots,
  importJobs,
  botSettings,
  adminContacts,
  botConfig,
  supportThreads,
  supportMessages,
  adminStatus,
  categories,
  invoices,
  type User,
  type InsertUser,
  type Product,
  type InsertProduct,
  type CustomerConversation,
  type InsertCustomerConversation,
  type ChatMessage,
  type InsertChatMessage,
  type Order,
  type InsertOrder,
  type BotStatusLog,
  type InsertBotStatusLog,
  type AnalyticsSnapshot,
  type InsertAnalyticsSnapshot,
  type ImportJob,
  type InsertImportJob,
  type BotSetting,
  type InsertBotSetting,
  type AdminContact,
  type InsertAdminContact,
  type BotConfig,
  type InsertBotConfig,
  type SupportThread,
  type InsertSupportThread,
  type SupportMessage,
  type InsertSupportMessage,
  type AdminStatus,
  type InsertAdminStatus,
  type Category,
  type InsertCategory,
  type Invoice,
  type InsertInvoice,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUser(id: string, data: Partial<InsertUser & { 
    isActive: boolean;
    subscriptionStartedAt: Date | null;
    planExpiresAt: Date | null;
    isRestricted: boolean;
    restrictionReason: string | null;
  }>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getBotConfigByUserId(userId: string): Promise<BotConfig | undefined>;
  updateBotConfigByUserId(userId: string, config: Partial<InsertBotConfig>): Promise<BotConfig>;
  getAllProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;
  searchProducts(query: string): Promise<Product[]>;
  getAllConversations(): Promise<CustomerConversation[]>;
  getConversation(id: number): Promise<CustomerConversation | undefined>;
  createConversation(conversation: InsertCustomerConversation): Promise<CustomerConversation>;
  updateConversation(id: number, data: Partial<InsertCustomerConversation>): Promise<CustomerConversation | undefined>;
  getMessagesByConversation(conversationId: number): Promise<ChatMessage[]>;
  createMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getAllOrders(): Promise<Order[]>;
  getOrder(id: number): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, data: Partial<InsertOrder>): Promise<Order | undefined>;
  getBotStatusLogs(limit?: number): Promise<BotStatusLog[]>;
  createBotStatusLog(log: InsertBotStatusLog): Promise<BotStatusLog>;
  getAnalyticsSnapshots(period?: string): Promise<AnalyticsSnapshot[]>;
  createAnalyticsSnapshot(snapshot: InsertAnalyticsSnapshot): Promise<AnalyticsSnapshot>;
  getAllImportJobs(): Promise<ImportJob[]>;
  getImportJob(id: number): Promise<ImportJob | undefined>;
  createImportJob(job: InsertImportJob): Promise<ImportJob>;
  updateImportJob(id: number, data: Partial<InsertImportJob>): Promise<ImportJob | undefined>;
  getAllSettings(): Promise<BotSetting[]>;
  getSetting(key: string): Promise<BotSetting | undefined>;
  setSetting(key: string, value: unknown): Promise<BotSetting>;
  getAllAdminContacts(): Promise<AdminContact[]>;
  getAdminContact(id: number): Promise<AdminContact | undefined>;
  createAdminContact(contact: InsertAdminContact): Promise<AdminContact>;
  deleteAdminContact(id: number): Promise<boolean>;
  // Support chat
  getAllSupportThreads(): Promise<SupportThread[]>;
  getSupportThreadsByUser(userId: string): Promise<SupportThread[]>;
  getSupportThread(id: number): Promise<SupportThread | undefined>;
  createSupportThread(thread: InsertSupportThread): Promise<SupportThread>;
  updateSupportThread(id: number, data: Partial<InsertSupportThread>): Promise<SupportThread | undefined>;
  getSupportMessages(threadId: number): Promise<SupportMessage[]>;
  createSupportMessage(message: InsertSupportMessage): Promise<SupportMessage>;
  markMessagesAsRead(threadId: number, role: string): Promise<void>;
  getUnreadMessageCount(userId: string): Promise<number>;
  // Admin status
  getAdminStatus(): Promise<AdminStatus | undefined>;
  updateAdminStatus(adminId: string, isOnline: boolean): Promise<AdminStatus>;
  // Categories
  getCategoriesByUser(userId: string): Promise<Category[]>;
  getCategoryByUserAndId(userId: string, id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategoryByUser(userId: string, id: number, data: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategoryByUser(userId: string, id: number): Promise<boolean>;
  // Invoices
  getAllInvoices(): Promise<Invoice[]>;
  getInvoicesByUser(userId: string): Promise<Invoice[]>;
  getInvoice(id: number): Promise<Invoice | undefined>;
  getInvoiceByNumber(invoiceNumber: string): Promise<Invoice | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice | undefined>;
  deleteInvoice(id: number): Promise<boolean>;
  getNextInvoiceNumber(): Promise<string>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUser(id: string, data: Partial<InsertUser & { 
    isActive: boolean;
    subscriptionStartedAt: Date | null;
    planExpiresAt: Date | null;
    isRestricted: boolean;
    restrictionReason: string | null;
  }>): Promise<User | undefined> {
    const [updated] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return updated;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getBotConfigByUserId(userId: string): Promise<BotConfig | undefined> {
    const [config] = await db.select().from(botConfig).where(eq(botConfig.userId, userId));
    return config;
  }

  async updateBotConfigByUserId(userId: string, config: Partial<InsertBotConfig>): Promise<BotConfig> {
    const existing = await this.getBotConfigByUserId(userId);
    if (existing) {
      const [updated] = await db.update(botConfig)
        .set({ ...config, updatedAt: new Date() })
        .where(eq(botConfig.id, existing.id))
        .returning();
      return updated;
    }
    const [newConfig] = await db.insert(botConfig).values({ ...config, userId } as InsertBotConfig).returning();
    return newConfig;
  }

  async getAllProducts(): Promise<Product[]> {
    return db.select().from(products).orderBy(desc(products.createdAt));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updated] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: number): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async searchProducts(query: string): Promise<Product[]> {
    const searchPattern = `%${query}%`;
    return db.select().from(products).where(
      or(
        like(products.name, searchPattern),
        like(products.category, searchPattern),
        like(products.description, searchPattern)
      )
    );
  }

  async getAllConversations(): Promise<CustomerConversation[]> {
    return db.select().from(customerConversations).orderBy(desc(customerConversations.lastMessageAt));
  }

  async getConversation(id: number): Promise<CustomerConversation | undefined> {
    const [conv] = await db.select().from(customerConversations).where(eq(customerConversations.id, id));
    return conv;
  }

  async createConversation(conversation: InsertCustomerConversation): Promise<CustomerConversation> {
    const [newConv] = await db.insert(customerConversations).values(conversation).returning();
    return newConv;
  }

  async updateConversation(id: number, data: Partial<InsertCustomerConversation>): Promise<CustomerConversation | undefined> {
    const [updated] = await db.update(customerConversations).set(data).where(eq(customerConversations.id, id)).returning();
    return updated;
  }

  async getMessagesByConversation(conversationId: number): Promise<ChatMessage[]> {
    return db.select().from(chatMessages).where(eq(chatMessages.conversationId, conversationId)).orderBy(chatMessages.createdAt);
  }

  async createMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }

  async getAllOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async updateOrder(id: number, data: Partial<InsertOrder>): Promise<Order | undefined> {
    const [updated] = await db.update(orders).set(data).where(eq(orders.id, id)).returning();
    return updated;
  }

  async getBotStatusLogs(limit = 50): Promise<BotStatusLog[]> {
    return db.select().from(botStatusLogs).orderBy(desc(botStatusLogs.createdAt)).limit(limit);
  }

  async createBotStatusLog(log: InsertBotStatusLog): Promise<BotStatusLog> {
    const [newLog] = await db.insert(botStatusLogs).values(log).returning();
    return newLog;
  }

  async getAnalyticsSnapshots(period?: string): Promise<AnalyticsSnapshot[]> {
    if (period) {
      return db.select().from(analyticsSnapshots).where(eq(analyticsSnapshots.period, period)).orderBy(desc(analyticsSnapshots.createdAt));
    }
    return db.select().from(analyticsSnapshots).orderBy(desc(analyticsSnapshots.createdAt));
  }

  async createAnalyticsSnapshot(snapshot: InsertAnalyticsSnapshot): Promise<AnalyticsSnapshot> {
    const [newSnapshot] = await db.insert(analyticsSnapshots).values(snapshot).returning();
    return newSnapshot;
  }

  async getAllImportJobs(): Promise<ImportJob[]> {
    return db.select().from(importJobs).orderBy(desc(importJobs.createdAt));
  }

  async getImportJob(id: number): Promise<ImportJob | undefined> {
    const [job] = await db.select().from(importJobs).where(eq(importJobs.id, id));
    return job;
  }

  async createImportJob(job: InsertImportJob): Promise<ImportJob> {
    const [newJob] = await db.insert(importJobs).values(job).returning();
    return newJob;
  }

  async updateImportJob(id: number, data: Partial<InsertImportJob>): Promise<ImportJob | undefined> {
    const [updated] = await db.update(importJobs).set(data).where(eq(importJobs.id, id)).returning();
    return updated;
  }

  async getAllSettings(): Promise<BotSetting[]> {
    return db.select().from(botSettings);
  }

  async getSetting(key: string): Promise<BotSetting | undefined> {
    const [setting] = await db.select().from(botSettings).where(eq(botSettings.key, key));
    return setting;
  }

  async setSetting(key: string, value: unknown): Promise<BotSetting> {
    const existing = await this.getSetting(key);
    if (existing) {
      const [updated] = await db.update(botSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(botSettings.key, key))
        .returning();
      return updated;
    }
    const [newSetting] = await db.insert(botSettings).values({ key, value }).returning();
    return newSetting;
  }

  async getAllAdminContacts(): Promise<AdminContact[]> {
    return db.select().from(adminContacts);
  }

  async getAdminContact(id: number): Promise<AdminContact | undefined> {
    const [contact] = await db.select().from(adminContacts).where(eq(adminContacts.id, id));
    return contact;
  }

  async createAdminContact(contact: InsertAdminContact): Promise<AdminContact> {
    const [newContact] = await db.insert(adminContacts).values(contact).returning();
    return newContact;
  }

  async deleteAdminContact(id: number): Promise<boolean> {
    const result = await db.delete(adminContacts).where(eq(adminContacts.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Support chat methods
  async getAllSupportThreads(): Promise<SupportThread[]> {
    return db.select().from(supportThreads).orderBy(desc(supportThreads.lastMessageAt));
  }

  async getSupportThreadsByUser(userId: string): Promise<SupportThread[]> {
    return db.select().from(supportThreads).where(eq(supportThreads.userId, userId)).orderBy(desc(supportThreads.lastMessageAt));
  }

  async getSupportThread(id: number): Promise<SupportThread | undefined> {
    const [thread] = await db.select().from(supportThreads).where(eq(supportThreads.id, id));
    return thread;
  }

  async createSupportThread(thread: InsertSupportThread): Promise<SupportThread> {
    const [newThread] = await db.insert(supportThreads).values(thread).returning();
    return newThread;
  }

  async updateSupportThread(id: number, data: Partial<InsertSupportThread>): Promise<SupportThread | undefined> {
    const [updated] = await db.update(supportThreads).set(data).where(eq(supportThreads.id, id)).returning();
    return updated;
  }

  async getSupportMessages(threadId: number): Promise<SupportMessage[]> {
    return db.select().from(supportMessages).where(eq(supportMessages.threadId, threadId)).orderBy(supportMessages.createdAt);
  }

  async createSupportMessage(message: InsertSupportMessage): Promise<SupportMessage> {
    const [newMessage] = await db.insert(supportMessages).values(message).returning();
    // Update thread's lastMessageAt
    await db.update(supportThreads).set({ lastMessageAt: new Date() }).where(eq(supportThreads.id, message.threadId));
    return newMessage;
  }

  async markMessagesAsRead(threadId: number, role: string): Promise<void> {
    // Mark messages from the other role as read
    const targetRole = role === 'admin' ? 'user' : 'admin';
    await db.update(supportMessages)
      .set({ isRead: true })
      .where(and(eq(supportMessages.threadId, threadId), eq(supportMessages.senderRole, targetRole)));
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    // Get unread messages for this user (messages from admin that user hasn't read)
    const threads = await this.getSupportThreadsByUser(userId);
    let count = 0;
    for (const thread of threads) {
      const messages = await db.select().from(supportMessages)
        .where(and(eq(supportMessages.threadId, thread.id), eq(supportMessages.senderRole, 'admin'), eq(supportMessages.isRead, false)));
      count += messages.length;
    }
    return count;
  }

  // Admin status methods
  async getAdminStatus(): Promise<AdminStatus | undefined> {
    const [status] = await db.select().from(adminStatus).limit(1);
    return status;
  }

  async updateAdminStatus(adminId: string, isOnline: boolean): Promise<AdminStatus> {
    const existing = await db.select().from(adminStatus).where(eq(adminStatus.adminId, adminId));
    if (existing.length > 0) {
      const [updated] = await db.update(adminStatus)
        .set({ isOnline, lastSeenAt: new Date() })
        .where(eq(adminStatus.adminId, adminId))
        .returning();
      return updated;
    }
    const [newStatus] = await db.insert(adminStatus).values({ adminId, isOnline, lastSeenAt: new Date() }).returning();
    return newStatus;
  }

  // Category methods
  async getCategoriesByUser(userId: string): Promise<Category[]> {
    return db.select().from(categories).where(eq(categories.userId, userId)).orderBy(categories.name);
  }

  async getCategoryByUserAndId(userId: string, id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)));
    return category;
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategoryByUser(userId: string, id: number, data: Partial<InsertCategory>): Promise<Category | undefined> {
    const [updated] = await db.update(categories).set(data).where(and(eq(categories.id, id), eq(categories.userId, userId))).returning();
    return updated;
  }

  async deleteCategoryByUser(userId: string, id: number): Promise<boolean> {
    const result = await db.delete(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Invoice methods
  async getAllInvoices(): Promise<Invoice[]> {
    return db.select().from(invoices).orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByUser(userId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt));
  }

  async getInvoice(id: number): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async getInvoiceByNumber(invoiceNumber: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.invoiceNumber, invoiceNumber));
    return invoice;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice | undefined> {
    const [updated] = await db.update(invoices).set({ ...data, updatedAt: new Date() }).where(eq(invoices.id, id)).returning();
    return updated;
  }

  async deleteInvoice(id: number): Promise<boolean> {
    const result = await db.delete(invoices).where(eq(invoices.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getNextInvoiceNumber(): Promise<string> {
    const [latest] = await db.select({ invoiceNumber: invoices.invoiceNumber })
      .from(invoices)
      .orderBy(desc(invoices.id))
      .limit(1);
    
    const currentYear = new Date().getFullYear();
    const prefix = `INV-${currentYear}-`;
    
    if (!latest) {
      return `${prefix}0001`;
    }
    
    const lastNumber = latest.invoiceNumber;
    const match = lastNumber.match(/INV-\d+-(\d+)/);
    if (match) {
      const nextNum = parseInt(match[1], 10) + 1;
      return `${prefix}${nextNum.toString().padStart(4, '0')}`;
    }
    
    return `${prefix}0001`;
  }
}

export const storage = new DatabaseStorage();
