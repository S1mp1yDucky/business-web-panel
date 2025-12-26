import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal, serial, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
// Plans: free, premium, free_trial_3day, free_trial_1week
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"),
  plan: text("plan").notNull().default("free"),
  isActive: boolean("is_active").notNull().default(true),
  // Subscription management
  subscriptionStartedAt: timestamp("subscription_started_at"),
  planExpiresAt: timestamp("plan_expires_at"),
  // Admin restrictions
  isRestricted: boolean("is_restricted").notNull().default(false),
  restrictionReason: text("restriction_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  plan: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Bot configuration table (per-user)
export const botConfig = pgTable("bot_config", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  whatsappPhoneNumberId: text("whatsapp_phone_number_id"),
  whatsappBusinessAccountId: text("whatsapp_business_account_id"),
  accessToken: text("access_token"),
  webhookVerifyToken: text("webhook_verify_token"),
  isConfigured: boolean("is_configured").notNull().default(false),
  // AI Response Settings
  businessName: text("business_name").default("My Business"),
  welcomeMessage: text("welcome_message"),
  responseLanguage: text("response_language").default("en"), // en, ur, both
  responseStyle: text("response_style").default("friendly"), // friendly, professional, casual
  customInstructions: text("custom_instructions"),
  lastSyncAt: timestamp("last_sync_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertBotConfigSchema = createInsertSchema(botConfig).omit({
  id: true,
  updatedAt: true,
});

export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;
export type BotConfig = typeof botConfig.$inferSelect;

// Products table
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  stock: integer("stock").notNull().default(0),
  specifications: jsonb("specifications").$type<Record<string, string>>(),
  tags: text("tags").array(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// Customer conversations table
export const customerConversations = pgTable("customer_conversations", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerName: text("customer_name"),
  language: text("language").default("en"),
  status: text("status").notNull().default("active"),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCustomerConversationSchema = createInsertSchema(customerConversations).omit({
  id: true,
  createdAt: true,
});

export type InsertCustomerConversation = z.infer<typeof insertCustomerConversationSchema>;
export type CustomerConversation = typeof customerConversations.$inferSelect;

// Chat messages table
export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  intent: text("intent"),
  recommendedProducts: integer("recommended_products").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

// Orders table
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id"),
  customerPhone: text("customer_phone").notNull(),
  customerName: text("customer_name"),
  items: jsonb("items").$type<Array<{ productId: number; quantity: number; price: string }>>().notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
});

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// Bot status logs
export const botStatusLogs = pgTable("bot_status_logs", {
  id: serial("id").primaryKey(),
  status: text("status").notNull(),
  action: text("action"),
  details: text("details"),
  customerId: text("customer_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBotStatusLogSchema = createInsertSchema(botStatusLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertBotStatusLog = z.infer<typeof insertBotStatusLogSchema>;
export type BotStatusLog = typeof botStatusLogs.$inferSelect;

// Analytics snapshots
export const analyticsSnapshots = pgTable("analytics_snapshots", {
  id: serial("id").primaryKey(),
  period: text("period").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  metrics: jsonb("metrics").$type<{
    totalMessages: number;
    totalConversations: number;
    totalOrders: number;
    totalRevenue: string;
    avgResponseTime: number;
    topProducts: Array<{ productId: number; count: number }>;
    languageBreakdown: Record<string, number>;
  }>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAnalyticsSnapshotSchema = createInsertSchema(analyticsSnapshots).omit({
  id: true,
  createdAt: true,
});

export type InsertAnalyticsSnapshot = z.infer<typeof insertAnalyticsSnapshotSchema>;
export type AnalyticsSnapshot = typeof analyticsSnapshots.$inferSelect;

// Import jobs
export const importJobs = pgTable("import_jobs", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  status: text("status").notNull().default("pending"),
  totalRows: integer("total_rows"),
  processedRows: integer("processed_rows").default(0),
  errorRows: integer("error_rows").default(0),
  errors: jsonb("errors").$type<Array<{ row: number; error: string }>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertImportJobSchema = createInsertSchema(importJobs).omit({
  id: true,
  createdAt: true,
});

export type InsertImportJob = z.infer<typeof insertImportJobSchema>;
export type ImportJob = typeof importJobs.$inferSelect;

// Bot settings
export const botSettings = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertBotSettingSchema = createInsertSchema(botSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertBotSetting = z.infer<typeof insertBotSettingSchema>;
export type BotSetting = typeof botSettings.$inferSelect;

// Admin contacts for notifications
export const adminContacts = pgTable("admin_contacts", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  name: text("name"),
  notifyOnError: boolean("notify_on_error").default(true),
  notifyOnReport: boolean("notify_on_report").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAdminContactSchema = createInsertSchema(adminContacts).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminContact = z.infer<typeof insertAdminContactSchema>;
export type AdminContact = typeof adminContacts.$inferSelect;

// Support threads for live chat with admin
export const supportThreads = pgTable("support_threads", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  subject: text("subject"),
  status: text("status").notNull().default("open"), // open, closed
  userEmail: text("user_email"),
  userWhatsApp: text("user_whatsapp"),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSupportThreadSchema = createInsertSchema(supportThreads).omit({
  id: true,
  createdAt: true,
});

export type InsertSupportThread = z.infer<typeof insertSupportThreadSchema>;
export type SupportThread = typeof supportThreads.$inferSelect;

// Support messages
export const supportMessages = pgTable("support_messages", {
  id: serial("id").primaryKey(),
  threadId: integer("thread_id").notNull(),
  senderId: varchar("sender_id").notNull(),
  senderRole: text("sender_role").notNull(), // user, admin
  content: text("content").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSupportMessageSchema = createInsertSchema(supportMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertSupportMessage = z.infer<typeof insertSupportMessageSchema>;
export type SupportMessage = typeof supportMessages.$inferSelect;

// Admin online status tracking
export const adminStatus = pgTable("admin_status", {
  id: serial("id").primaryKey(),
  adminId: varchar("admin_id").notNull().unique(),
  isOnline: boolean("is_online").notNull().default(false),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
});

export const insertAdminStatusSchema = createInsertSchema(adminStatus).omit({
  id: true,
});

export type InsertAdminStatus = z.infer<typeof insertAdminStatusSchema>;
export type AdminStatus = typeof adminStatus.$inferSelect;

// Categories table (per-user)
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
});

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

// Invoices table
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  userId: varchar("user_id").notNull(),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  customerEmail: text("customer_email"),
  customerAddress: text("customer_address"),
  items: jsonb("items").$type<Array<{
    description: string;
    quantity: number;
    unitPrice: string;
    total: string;
  }>>().notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxRate: decimal("tax_rate", { precision: 5, scale: 2 }).default("0"),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).default("0"),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("draft"), // draft, sent, paid, overdue, cancelled
  dueDate: timestamp("due_date"),
  paidAt: timestamp("paid_at"),
  notes: text("notes"),
  createdBy: varchar("created_by").notNull(), // admin or user id
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;

// Export chat schema for AI integration
export * from "./models/chat";
