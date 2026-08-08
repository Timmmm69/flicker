import { sql } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  timestamp, 
  boolean, 
  integer, 
  decimal,
  uuid,
  index,
  bigint,
  jsonb
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Checkin day constants and types
export const CHECKIN_DAYS = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
} as const;

export const CHECKIN_DAY_LABELS = {
  [CHECKIN_DAYS.MONDAY]: "Понедельник",
  [CHECKIN_DAYS.TUESDAY]: "Вторник", 
  [CHECKIN_DAYS.WEDNESDAY]: "Среда",
  [CHECKIN_DAYS.THURSDAY]: "Четверг",
  [CHECKIN_DAYS.FRIDAY]: "Пятница",
  [CHECKIN_DAYS.SATURDAY]: "Суббота",
  [CHECKIN_DAYS.SUNDAY]: "Воскресенье",
} as const;

export type CheckinDay = typeof CHECKIN_DAYS[keyof typeof CHECKIN_DAYS];

// Companies table
export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Departments table
export const departments = pgTable("departments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  inviteCode: varchar("invite_code", { length: 13 }).notNull().unique(), // Format: XXX-XXXX-XXXX
  checkinDay: integer("checkin_day").default(5).notNull(), // 1=Monday, 2=Tuesday, ..., 7=Sunday, default=Friday
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("dept_company_idx").on(table.companyId),
  index("invite_code_idx").on(table.inviteCode),
]);

// Users table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  role: varchar("role", { length: 20 }).notNull(), // "admin", "user", or "super_admin"
  companyId: uuid("company_id").references(() => companies.id), // Nullable for super_admin
  departmentId: uuid("department_id").references(() => departments.id),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  isActive: boolean("is_active").default(true),
  lastCheckinAt: timestamp("last_checkin_at"),
  telegramId: varchar("telegram_id", { length: 20 }).unique(),
  telegramSettings: jsonb("telegram_settings").$type<{
    language?: "ru" | "en";
    notificationsEnabled?: boolean;
    notificationTime?: string; // Format: "HH:MM"
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("user_company_idx").on(table.companyId),
  index("user_department_idx").on(table.departmentId),
  index("user_email_idx").on(table.email),
  index("user_telegram_idx").on(table.telegramId),
]);

// Password reset tokens
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  token: varchar("token", { length: 255 }).notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("reset_token_idx").on(table.token),
  index("reset_user_idx").on(table.userId),
]);

// Telegram link codes (one-time codes for linking Telegram accounts)
export const telegramLinkCodes = pgTable("telegram_link_codes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 8 }).notNull().unique(), // Format: ABC12345
  userId: uuid("user_id").notNull().references(() => users.id),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("telegram_code_idx").on(table.code),
  index("telegram_user_idx").on(table.userId),
]);

// Weekly checkin responses (linked to user for personal tracking)
export const checkinResponses = pgTable("checkin_responses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  weekYear: varchar("week_year", { length: 10 }).notNull(), // Format: 2024-W01
  clarity: integer("clarity").notNull(), // 1-5 scale
  recognition: integer("recognition").notNull(), // 1-5 scale
  meaning: integer("meaning").notNull(), // 1-5 scale
  control: integer("control").notNull(), // 1-5 scale
  energy: integer("energy").notNull(), // -100 to +100 scale
  teamCohesion: integer("team_cohesion").notNull().default(3), // 1-5 scale - Командная сплочённость
  lifeBalance: integer("life_balance").notNull().default(3), // 1-5 scale - Баланс жизни
  psychologicalSafety: integer("psychological_safety").notNull().default(3), // 1-5 scale - Психологическая безопасность
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("checkin_user_idx").on(table.userId),
  index("checkin_week_idx").on(table.weekYear),
]);

// Anonymous feedback data (completely separate from user identity)
export const anonymousFeedback = pgTable("anonymous_feedback", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  anonymousId: uuid("anonymous_id").notNull(), // Random UUID not linked to user
  departmentId: uuid("department_id").notNull().references(() => departments.id),
  weekYear: varchar("week_year", { length: 10 }).notNull(),
  clarity: integer("clarity").notNull(),
  recognition: integer("recognition").notNull(),
  meaning: integer("meaning").notNull(),
  control: integer("control").notNull(),
  energy: integer("energy").notNull(),
  teamCohesion: integer("team_cohesion").notNull().default(3), // 1-5 scale - Командная сплочённость
  lifeBalance: integer("life_balance").notNull().default(3), // 1-5 scale - Баланс жизни
  psychologicalSafety: integer("psychological_safety").notNull().default(3), // 1-5 scale - Психологическая безопасность
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("anon_department_idx").on(table.departmentId),
  index("anon_week_idx").on(table.weekYear),
  index("anon_id_idx").on(table.anonymousId),
]);

// User notification preferences
export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  emailReminders: boolean("email_reminders").default(true),
  pushNotifications: boolean("push_notifications").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("prefs_user_idx").on(table.userId),
]);

// Targeted tips - советы привязанные к конкретным метрикам
export const targetedTips = pgTable("targeted_tips", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  metric: varchar("metric", { length: 20 }).notNull(), // "clarity", "recognition", "meaning", "control", "energy"
  content: text("content").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("targeted_tips_metric_idx").on(table.metric),
  index("targeted_tips_active_idx").on(table.isActive),
]);

// General tips - универсальные советы для общего благополучия
export const generalTips = pgTable("general_tips", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  content: text("content").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("general_tips_active_idx").on(table.isActive),
]);

// История показанных пользователю советов (для избегания повторов)
export const userTipsHistory = pgTable("user_tips_history", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  tipId: uuid("tip_id").notNull(), // ID из targeted_tips или general_tips
  tipType: varchar("tip_type", { length: 10 }).notNull(), // "targeted" или "general"
  metric: varchar("metric", { length: 20 }), // для targeted tips - метрика, для general - null
  weekYear: varchar("week_year", { length: 10 }).notNull(), // Format: 2024-W01
  shownAt: timestamp("shown_at").defaultNow(),
}, (table) => [
  index("user_tips_history_user_idx").on(table.userId),
  index("user_tips_history_tip_idx").on(table.tipId),
  index("user_tips_history_week_idx").on(table.weekYear),
  index("user_tips_history_date_range_idx").on(table.userId, table.shownAt), // для anti-repetition queries
]);

// Feedback categories and statuses
export const FEEDBACK_CATEGORIES = {
  WORK_ENVIRONMENT: "work_environment",
  COMMUNICATION: "communication",
  DEVELOPMENT: "development",
  RECOGNITION: "recognition",
  EMOTIONAL_STATE: "emotional_state",
} as const;

export const FEEDBACK_CATEGORY_LABELS = {
  [FEEDBACK_CATEGORIES.WORK_ENVIRONMENT]: "Рабочая среда и условия",
  [FEEDBACK_CATEGORIES.COMMUNICATION]: "Коммуникация и культура",
  [FEEDBACK_CATEGORIES.DEVELOPMENT]: "Развитие и рост",
  [FEEDBACK_CATEGORIES.RECOGNITION]: "Вознаграждение и признание",
  [FEEDBACK_CATEGORIES.EMOTIONAL_STATE]: "Эмоциональное состояние и вовлечённость",
} as const;

export const FEEDBACK_STATUSES = {
  NEW: "new",
  IN_PROGRESS: "in_progress",
  RESOLVED: "resolved",
  HIDDEN: "hidden",
} as const;

export type FeedbackCategory = typeof FEEDBACK_CATEGORIES[keyof typeof FEEDBACK_CATEGORIES];
export type FeedbackStatus = typeof FEEDBACK_STATUSES[keyof typeof FEEDBACK_STATUSES];

// Help request trigger reasons and statuses
export const HELP_TRIGGER_REASONS = {
  THREE_CONSECUTIVE: "3_consecutive",
  TWO_PLUS_TREND: "2_plus_trend",
} as const;

export const HELP_TRIGGER_LABELS = {
  [HELP_TRIGGER_REASONS.THREE_CONSECUTIVE]: "3 недели подряд с низкими показателями",
  [HELP_TRIGGER_REASONS.TWO_PLUS_TREND]: "2+ недели с низкими показателями и падение тренда",
} as const;

export const HELP_REQUEST_STATUSES = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  IN_PROGRESS: "in_progress",
  CLOSED: "closed",
  REVOKED: "revoked",
} as const;

export const HELP_REQUEST_STATUS_LABELS = {
  [HELP_REQUEST_STATUSES.PENDING]: "Ожидает ответа",
  [HELP_REQUEST_STATUSES.ACCEPTED]: "Принят",
  [HELP_REQUEST_STATUSES.IN_PROGRESS]: "В работе",
  [HELP_REQUEST_STATUSES.CLOSED]: "Закрыт",
  [HELP_REQUEST_STATUSES.REVOKED]: "Отозван",
} as const;

export type HelpTriggerReason = typeof HELP_TRIGGER_REASONS[keyof typeof HELP_TRIGGER_REASONS];
export type HelpRequestStatus = typeof HELP_REQUEST_STATUSES[keyof typeof HELP_REQUEST_STATUSES];

// Anonymous feedback messages from employees
export const feedbacks = pgTable("feedbacks", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: uuid("company_id").notNull().references(() => companies.id),
  departmentId: uuid("department_id").notNull().references(() => departments.id),
  category: varchar("category", { length: 50 }).notNull(), // one of FEEDBACK_CATEGORIES
  text: text("text").notNull(), // up to 300 chars (validated in app)
  hasSolution: boolean("has_solution").default(false),
  status: varchar("status", { length: 20 }).notNull().default("new"), // one of FEEDBACK_STATUSES
  likes: integer("likes").default(0).notNull(),
  hearts: integer("hearts").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("feedback_company_idx").on(table.companyId),
  index("feedback_department_idx").on(table.departmentId),
  index("feedback_category_idx").on(table.category),
  index("feedback_status_idx").on(table.status),
  index("feedback_created_idx").on(table.createdAt),
]);

// Help requests from employees to HR
export const helpRequests = pgTable("help_requests", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id),
  email: varchar("email", { length: 255 }).notNull(), // denormalized for quick access
  departmentId: uuid("department_id").notNull().references(() => departments.id),
  triggerReason: varchar("trigger_reason", { length: 20 }).notNull(), // one of HELP_TRIGGER_REASONS
  status: varchar("status", { length: 20 }).notNull().default("pending"), // one of HELP_REQUEST_STATUSES
  notes: text("notes"), // HR internal notes
  createdAt: timestamp("created_at").defaultNow(),
  revokedAt: timestamp("revoked_at"),
  closedAt: timestamp("closed_at"),
}, (table) => [
  index("help_req_user_idx").on(table.userId),
  index("help_req_department_idx").on(table.departmentId),
  index("help_req_status_idx").on(table.status),
  index("help_req_created_idx").on(table.createdAt),
]);

// Platform settings (super admin)
export const platformSettings = pgTable("platform_settings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key", { length: 100 }).notNull().unique(), // e.g., "privacy.min_employees"
  value: jsonb("value").notNull(), // flexible value storage
  type: varchar("type", { length: 20 }).notNull(), // "privacy", "feature", "limit"
  description: text("description"), // human-readable description for UI
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("platform_settings_key_idx").on(table.key),
  index("platform_settings_type_idx").on(table.type),
]);

// Relations
export const companiesRelations = relations(companies, ({ many }) => ({
  departments: many(departments),
  users: many(users),
  feedbacks: many(feedbacks),
}));

export const departmentsRelations = relations(departments, ({ one, many }) => ({
  company: one(companies, {
    fields: [departments.companyId],
    references: [companies.id],
  }),
  users: many(users),
  anonymousFeedback: many(anonymousFeedback),
  feedbacks: many(feedbacks),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, {
    fields: [users.companyId],
    references: [companies.id],
  }),
  department: one(departments, {
    fields: [users.departmentId],
    references: [departments.id],
  }),
  checkinResponses: many(checkinResponses),
  preferences: one(userPreferences),
  passwordResetTokens: many(passwordResetTokens),
  tipsHistory: many(userTipsHistory),
}));

export const checkinResponsesRelations = relations(checkinResponses, ({ one }) => ({
  user: one(users, {
    fields: [checkinResponses.userId],
    references: [users.id],
  }),
}));

export const anonymousFeedbackRelations = relations(anonymousFeedback, ({ one }) => ({
  department: one(departments, {
    fields: [anonymousFeedback.departmentId],
    references: [departments.id],
  }),
}));

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id],
  }),
}));

export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, {
    fields: [passwordResetTokens.userId],
    references: [users.id],
  }),
}));

export const telegramLinkCodesRelations = relations(telegramLinkCodes, ({ one }) => ({
  user: one(users, {
    fields: [telegramLinkCodes.userId],
    references: [users.id],
  }),
}));

export const userTipsHistoryRelations = relations(userTipsHistory, ({ one }) => ({
  user: one(users, {
    fields: [userTipsHistory.userId],
    references: [users.id],
  }),
}));

export const feedbacksRelations = relations(feedbacks, ({ one }) => ({
  company: one(companies, {
    fields: [feedbacks.companyId],
    references: [companies.id],
  }),
  department: one(departments, {
    fields: [feedbacks.departmentId],
    references: [departments.id],
  }),
}));

export const helpRequestsRelations = relations(helpRequests, ({ one }) => ({
  user: one(users, {
    fields: [helpRequests.userId],
    references: [users.id],
  }),
  department: one(departments, {
    fields: [helpRequests.departmentId],
    references: [departments.id],
  }),
}));

// Schemas for validation
export const insertCompanySchema = createInsertSchema(companies).pick({
  name: true,
});

export const insertDepartmentSchema = createInsertSchema(departments).pick({
  name: true,
  companyId: true,
  inviteCode: true,
  checkinDay: true,
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  passwordHash: true,
  firstName: true,
  lastName: true,
  role: true,
  companyId: true,
  departmentId: true,
  telegramId: true,
});

export const insertCheckinResponseSchema = createInsertSchema(checkinResponses).pick({
  userId: true,
  weekYear: true,
  clarity: true,
  recognition: true,
  meaning: true,
  control: true,
  energy: true,
  teamCohesion: true,
  lifeBalance: true,
  psychologicalSafety: true,
});

export const insertAnonymousFeedbackSchema = createInsertSchema(anonymousFeedback).pick({
  anonymousId: true,
  departmentId: true,
  weekYear: true,
  clarity: true,
  recognition: true,
  meaning: true,
  control: true,
  energy: true,
  teamCohesion: true,
  lifeBalance: true,
  psychologicalSafety: true,
});

export const insertTargetedTipSchema = createInsertSchema(targetedTips).pick({
  metric: true,
  content: true,
  isActive: true,
});

export const insertGeneralTipSchema = createInsertSchema(generalTips).pick({
  content: true,
  isActive: true,
});

export const insertUserTipsHistorySchema = createInsertSchema(userTipsHistory).pick({
  userId: true,
  tipId: true,
  tipType: true,
  metric: true,
  weekYear: true,
});

export const insertFeedbackSchema = createInsertSchema(feedbacks)
  .pick({
    companyId: true,
    departmentId: true,
    category: true,
    text: true,
    hasSolution: true,
  })
  .extend({
    text: z.string().min(1, "Текст обязателен").max(300, "Максимум 300 символов"),
    category: z.enum([
      FEEDBACK_CATEGORIES.WORK_ENVIRONMENT,
      FEEDBACK_CATEGORIES.COMMUNICATION,
      FEEDBACK_CATEGORIES.DEVELOPMENT,
      FEEDBACK_CATEGORIES.RECOGNITION,
      FEEDBACK_CATEGORIES.EMOTIONAL_STATE,
    ], { message: "Неверная категория" }),
  });

export const insertHelpRequestSchema = createInsertSchema(helpRequests).pick({
  userId: true,
  email: true,
  departmentId: true,
  triggerReason: true,
});

export const insertPlatformSettingSchema = createInsertSchema(platformSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTelegramLinkCodeSchema = createInsertSchema(telegramLinkCodes).pick({
  code: true,
  userId: true,
  expiresAt: true,
});

export const loginSchema = z.object({
  email: z.string().email("Неверный формат email"),
  password: z.string().min(1, "Пароль обязателен"),
});

export const hrRegistrationSchema = z.object({
  companyName: z.string().min(1, "Название компании обязательно"),
  email: z.string().email("Неверный формат email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
});

export const employeeRegistrationSchema = z.object({
  inviteCode: z.string().regex(/^[A-Z0-9]{3}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Неверный формат инвайт-кода"),
  email: z.string().email("Неверный формат email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
});

export const telegramRegistrationSchema = z.object({
  telegramId: z.string().min(1, "Telegram ID обязателен"),
  inviteCode: z.string().regex(/^[A-Z0-9]{3}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Неверный формат инвайт-кода"),
  email: z.string().email("Неверный формат email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
  firstName: z.string().min(1, "Имя обязательно"),
  lastName: z.string().min(1, "Фамилия обязательна"),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().email("Неверный формат email"),
});

export const passwordResetSchema = z.object({
  token: z.string().min(1, "Токен обязателен"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
  confirmPassword: z.string().min(8, "Подтверждение пароля обязательно"),
}).refine(data => data.password === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

// Types
export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

// Extended user type with company and department details
export type UserWithDetails = Omit<User, 'passwordHash'> & {
  company?: { name: string } | null;
  department?: { name: string } | null;
};

// Session user type - only includes safe fields that are stored in session
export type SessionUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  companyId: string | null;
  departmentId: string | null;
  onboardingCompleted: boolean | null;
  isActive: boolean | null;
};

export type CheckinResponse = typeof checkinResponses.$inferSelect;
export type InsertCheckinResponse = z.infer<typeof insertCheckinResponseSchema>;

export type AnonymousFeedback = typeof anonymousFeedback.$inferSelect;
export type InsertAnonymousFeedback = z.infer<typeof insertAnonymousFeedbackSchema>;

export type UserPreferences = typeof userPreferences.$inferSelect;

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

export type TelegramLinkCode = typeof telegramLinkCodes.$inferSelect;
export type InsertTelegramLinkCode = z.infer<typeof insertTelegramLinkCodeSchema>;

// Tips types
export type TargetedTip = typeof targetedTips.$inferSelect;
export type InsertTargetedTip = z.infer<typeof insertTargetedTipSchema>;

export type GeneralTip = typeof generalTips.$inferSelect;
export type InsertGeneralTip = z.infer<typeof insertGeneralTipSchema>;

export type UserTipsHistory = typeof userTipsHistory.$inferSelect;
export type InsertUserTipsHistory = z.infer<typeof insertUserTipsHistorySchema>;

// Weekly tips response type for API
export type WeeklyTips = {
  targetedTip?: string; // optional - только если есть "pain point"
  generalTip: string; // всегда есть
  metric?: string | null; // метрика для которой дан совет, или null если все хорошо
  weekYear: string;
};

// Metric types for tips algorithm
export type Metric = "clarity" | "recognition" | "meaning" | "control" | "energy" | "teamCohesion" | "lifeBalance" | "psychologicalSafety";

// Feedback types
export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;

// Help request types
export type HelpRequest = typeof helpRequests.$inferSelect;
export type InsertHelpRequest = z.infer<typeof insertHelpRequestSchema>;

// Extended help request with user details for HR view
export type HelpRequestWithUser = HelpRequest & {
  user?: {
    firstName: string | null;
    lastName: string | null;
  };
  department?: {
    name: string;
  };
};

// Platform settings types
export type PlatformSetting = typeof platformSettings.$inferSelect;
export type InsertPlatformSetting = z.infer<typeof insertPlatformSettingSchema>;

export type LoginData = z.infer<typeof loginSchema>;
export type HRRegistrationData = z.infer<typeof hrRegistrationSchema>;
export type EmployeeRegistrationData = z.infer<typeof employeeRegistrationSchema>;
export type TelegramRegistrationData = z.infer<typeof telegramRegistrationSchema>;
export type PasswordResetRequestData = z.infer<typeof passwordResetRequestSchema>;
export type PasswordResetData = z.infer<typeof passwordResetSchema>;

// Check-in streak badges
export const STREAK_BADGES = {
  BRONZE: { weeks: 4, name: "Бронза", emoji: "🥉" },
  SILVER: { weeks: 12, name: "Серебро", emoji: "🥈" },
  GOLD: { weeks: 26, name: "Золото", emoji: "🥇" },
  DIAMOND: { weeks: 52, name: "Бриллиант", emoji: "💎" },
} as const;

export type StreakBadge = keyof typeof STREAK_BADGES;

// Streak statistics
export type CheckinStreakStats = {
  currentStreak: number; // weeks in current streak
  longestStreak: number; // all-time longest streak
  totalCheckins: number; // total number of check-ins
  currentBadge: StreakBadge | null; // highest badge achieved
  nextBadge: StreakBadge | null; // next badge to achieve
  weeksToNextBadge: number; // weeks until next badge
  recentWeeks: { weekYear: string; hasCheckin: boolean }[]; // last 12 weeks
};

// Platform settings update schema
export const platformSettingUpdateSchema = z.object({
  key: z.string().min(1, "Setting key is required"),
  value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
});

export type PlatformSettingUpdate = z.infer<typeof platformSettingUpdateSchema>;
