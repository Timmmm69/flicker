import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { emailService } from "./services/emailService";
import { inviteCodeService } from "./services/inviteCodeService";
import { anonymousDataService } from "./services/anonymousDataService";
import { cacheService } from "./services/cacheService";
import bcrypt from "bcrypt";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import {
  loginSchema,
  hrRegistrationSchema,
  employeeRegistrationSchema,
  telegramRegistrationSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  insertFeedbackSchema,
  insertHelpRequestSchema,
  platformSettingUpdateSchema,
  insertTargetedTipSchema,
  insertGeneralTipSchema,
  FEEDBACK_STATUSES,
  HELP_REQUEST_STATUSES,
  type User,
  type SessionUser,
  type FeedbackStatus,
  type HelpRequestStatus,
} from "@shared/schema";
import { checkHelpRequestTrigger } from "./helpRequestTrigger";
import { z } from "zod";
import crypto from "crypto";

// Helper function to generate telegram link code
function generateTelegramLinkCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude ambiguous characters
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

declare module "express-session" {
  interface SessionData {
    userId?: string;
    user?: SessionUser;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  // Require SESSION_SECRET in production
  if (process.env.NODE_ENV === "production") {
    if (!process.env.SESSION_SECRET) {
      throw new Error("SESSION_SECRET environment variable is required in production");
    }
  }

  // Set trust proxy - Replit is always behind reverse proxy
  app.set('trust proxy', 1);

  // Session store configuration
  let store;
  
  // TODO: Fix PostgreSQL session store for production
  // Neon uses WebSocket connection which pg doesn't support
  // For now using MemoryStore (sessions reset on restart)
  if (process.env.NODE_ENV === "production") {
    console.warn("⚠️  Using MemoryStore for sessions (sessions reset on restart)");
    // const PgStore = ConnectPgSimple(session);
    // store = new PgStore({
    //   conString: process.env.DATABASE_URL,
    //   tableName: 'session',
    //   createTableIfMissing: true,
    // });
  }

  // Replit always uses HTTPS, even in development
  // Detect if running on Replit by checking REPLIT_DOMAINS
  const isReplit = !!process.env.REPLIT_DOMAINS;
  const isProduction = process.env.NODE_ENV === "production";

  const cookieSettings = (isReplit || isProduction) ? {
    // Replit/Production: HTTPS + iframe-compatible (required for Replit webview)
    secure: true,
    httpOnly: true,
    sameSite: "none" as const, // Required for iframe (third-party cookies)
    maxAge: 7 * 24 * 60 * 60 * 1000,
  } : {
    // Pure local development (localhost HTTP only)
    secure: false,
    httpOnly: true,
    sameSite: "lax" as const,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  app.use(session({
    store, // undefined = MemoryStore (not recommended for production)
    secret: process.env.SESSION_SECRET || "flicker-dev-secret-change-in-production",
    resave: false,
    saveUninitialized: false, // Correct: don't save empty sessions
    proxy: true, // Required for secure cookies behind reverse proxy
    name: 'flicker.sid', // Explicit cookie name
    cookie: cookieSettings,
  }));

  // Global request logger (DEBUG)
  app.use((req: any, res: any, next: any) => {
    if (req.path.startsWith('/api/')) {
      console.log(`📨 ${req.method} ${req.path}`, {
        sessionID: req.sessionID,
        hasUserId: !!req.session?.userId,
        hasCookie: !!req.headers.cookie,
        cookiePreview: req.headers.cookie?.substring(0, 50),
      });
    }
    next();
  });

  // Middleware to check authentication
  const requireAuth = (req: any, res: any, next: any) => {
    console.log("🔐 requireAuth - session:", {
      sessionID: req.sessionID,
      userId: req.session.userId,
      cookie: req.headers.cookie,
    });
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Middleware to check admin role
  const requireAdmin = async (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const user = await storage.getUserById(req.session.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }
    
    // Only assign safe SessionUser fields (without passwordHash)
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      companyId: user.companyId,
      departmentId: user.departmentId,
      onboardingCompleted: user.onboardingCompleted,
      isActive: user.isActive,
    };
    next();
  };

  // Middleware to check super admin role
  const requireSuperAdmin = async (req: any, res: any, next: any) => {
    console.log("🔐 requireSuperAdmin - session:", {
      sessionID: req.sessionID,
      userId: req.session.userId,
      cookie: req.headers.cookie,
    });
    
    if (!req.session.userId) {
      console.log("❌ requireSuperAdmin - No userId in session");
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const user = await storage.getUserById(req.session.userId);
    if (!user || user.role !== "super_admin") {
      console.log("❌ requireSuperAdmin - User not super_admin:", { role: user?.role });
      return res.status(403).json({ message: "Forbidden: Super admin access required" });
    }
    
    console.log("✅ requireSuperAdmin - Access granted");

    
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      companyId: user.companyId,
      departmentId: user.departmentId,
      onboardingCompleted: user.onboardingCompleted,
      isActive: user.isActive,
    };
    next();
  };

  // Auth routes
  app.get("/api/auth/user", requireAuth, async (req, res) => {
    try {
      const userWithDetails = await storage.getUserWithDetails(req.session.userId!);
      if (!userWithDetails) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Return safe user data without password hash
      const safeUser = {
        id: userWithDetails.id,
        email: userWithDetails.email,
        firstName: userWithDetails.firstName,
        lastName: userWithDetails.lastName,
        role: userWithDetails.role,
        companyId: userWithDetails.companyId,
        departmentId: userWithDetails.departmentId,
        onboardingCompleted: userWithDetails.onboardingCompleted,
        isActive: userWithDetails.isActive,
        lastCheckinAt: userWithDetails.lastCheckinAt,
        company: userWithDetails.company,
        department: userWithDetails.department,
      };
      
      res.json(safeUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Неверный email или пароль" });
      }
      
      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Неверный email или пароль" });
      }
      
      if (!user.isActive) {
        return res.status(401).json({ message: "Аккаунт деактивирован" });
      }
      
      req.session.userId = user.id;
      req.session.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
        departmentId: user.departmentId,
        onboardingCompleted: user.onboardingCompleted,
        isActive: user.isActive,
      };
      
      // Include company information in response (skip for super_admin)
      const company = user.companyId ? await storage.getCompanyById(user.companyId) : null;
      
      // EXPLICIT save to force cookie to be set
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
        departmentId: user.departmentId,
        onboardingCompleted: user.onboardingCompleted,
        isActive: user.isActive,
        company: company ? { name: company.name } : null,
        redirectTo: user.role === "super_admin" ? "/platform/dashboard" :
                   user.role === "admin" ? "/hr/dashboard" : 
                   !user.onboardingCompleted ? "/onboarding" : "/dashboard"
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Ошибка входа" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Ошибка выхода" });
      }
      res.clearCookie("connect.sid");
      res.json({ message: "Logged out successfully" });
    });
  });

  // Registration routes
  app.post("/api/auth/register/hr", async (req, res) => {
    try {
      const { companyName, email, password } = hrRegistrationSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email уже зарегистрирован" });
      }
      
      // Create company
      const company = await storage.createCompany({ name: companyName });
      
      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);
      
      // Create admin user
      const user = await storage.createUser({
        email,
        passwordHash,
        role: "admin",
        companyId: company.id,
        departmentId: null,
      });
      
      // Send welcome email
      try {
        await emailService.sendWelcomeEmail(email, companyName);
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
        // Don't fail the registration if email fails
      }
      
      req.session.userId = user.id;
      req.session.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
        departmentId: user.departmentId,
        onboardingCompleted: user.onboardingCompleted,
        isActive: user.isActive,
      };
      
      // EXPLICIT save to force cookie to be set
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      res.status(201).json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
        departmentId: user.departmentId,
        onboardingCompleted: user.onboardingCompleted,
        isActive: user.isActive,
        company: { name: company.name },
        redirectTo: "/hr/dashboard"
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("HR registration error:", error);
      res.status(500).json({ message: "Ошибка регистрации" });
    }
  });

  app.post("/api/auth/register/employee", async (req, res) => {
    try {
      const { inviteCode, email, password } = employeeRegistrationSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email уже зарегистрирован" });
      }
      
      // Validate invite code
      const department = await storage.getDepartmentByInviteCode(inviteCode);
      if (!department) {
        return res.status(400).json({ message: "Инвайт-код не найден. Пожалуйста, проверьте его или обратитесь к вашему HR" });
      }
      
      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);
      
      // Create employee user
      const user = await storage.createUser({
        email,
        passwordHash,
        role: "user",
        companyId: department.companyId,
        departmentId: department.id,
      });
      
      req.session.userId = user.id;
      req.session.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
        departmentId: user.departmentId,
        onboardingCompleted: user.onboardingCompleted,
        isActive: user.isActive,
      };
      
      const company = await storage.getCompanyById(department.companyId);
      
      // EXPLICIT save to force cookie to be set
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      res.status(201).json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        companyId: user.companyId,
        departmentId: user.departmentId,
        onboardingCompleted: user.onboardingCompleted,
        isActive: user.isActive,
        company: company ? { name: company.name } : null,
        department: { name: department.name },
        redirectTo: "/onboarding"
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Employee registration error:", error);
      res.status(500).json({ message: "Ошибка регистрации" });
    }
  });

  // Password reset routes
  app.post("/api/auth/password-reset/request", async (req, res) => {
    try {
      const { email } = passwordResetRequestSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (user) {
        const resetToken = await storage.createPasswordResetToken(user.id);
        
        try {
          await emailService.sendPasswordResetEmail(email, resetToken.token);
        } catch (emailError) {
          console.error("Failed to send password reset email:", emailError);
          // Don't reveal if email exists or not
        }
      }
      
      // Always return success message for security
      res.json({ message: "Если такой аккаунт существует, мы отправили инструкцию на указанный email" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Password reset request error:", error);
      res.status(500).json({ message: "Ошибка запроса сброса пароля" });
    }
  });

  app.post("/api/auth/password-reset/confirm", async (req, res) => {
    try {
      const { token, password, confirmPassword } = passwordResetSchema.parse(req.body);
      
      const resetToken = await storage.getPasswordResetToken(token);
      if (!resetToken || resetToken.expiresAt < new Date()) {
        return res.status(400).json({ message: "Ссылка для сброса пароля недействительна или устарела. Пожалуйста, запросите новую" });
      }
      
      const passwordHash = await bcrypt.hash(password, 10);
      
      await storage.updateUser(resetToken.userId, { passwordHash });
      await storage.markTokenAsUsed(resetToken.id);
      
      // Auto-login user
      const user = await storage.getUserById(resetToken.userId);
      if (user) {
        req.session.userId = user.id;
        req.session.user = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          companyId: user.companyId,
          departmentId: user.departmentId,
          onboardingCompleted: user.onboardingCompleted,
          isActive: user.isActive,
        };
      }
      
      res.json({ 
        message: "Пароль успешно обновлен",
        redirectTo: user?.role === "admin" ? "/hr/dashboard" : "/dashboard"
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Password reset confirm error:", error);
      res.status(500).json({ message: "Ошибка сброса пароля" });
    }
  });

  // Employee routes
  app.post("/api/employee/complete-onboarding", requireAuth, async (req, res) => {
    try {
      await storage.updateUser(req.session.userId!, { onboardingCompleted: true });
      res.json({ message: "Onboarding completed" });
    } catch (error) {
      console.error("Onboarding completion error:", error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  app.post("/api/employee/checkin", requireAuth, async (req, res) => {
    try {
      const { clarity, recognition, meaning, control, energy, teamCohesion, lifeBalance, psychologicalSafety } = req.body;
      
      const user = await storage.getUserById(req.session.userId!);
      if (!user || !user.departmentId) {
        return res.status(400).json({ message: "User not found or not assigned to department" });
      }
      
      const currentWeek = anonymousDataService.getCurrentWeekYear();
      
      // Check if user already checked in this week
      const hasCheckedIn = await storage.hasUserCheckedInThisWeek(user.id, currentWeek);
      if (hasCheckedIn) {
        return res.status(400).json({ message: "Вы уже прошли чекин на этой неделе" });
      }

      // Get department info for checkin day validation
      const department = await storage.getDepartmentById(user.departmentId);
      if (!department) {
        return res.status(400).json({ message: "Department not found" });
      }

      // Check if checkin is available today for this department
      const availability = anonymousDataService.getCheckinAvailabilityMessage(department.checkinDay);
      if (!availability.available) {
        return res.status(400).json({ 
          message: availability.message,
          nextAvailable: availability.nextDate?.toISOString()
        });
      }
      
      // Validate input ranges - 7 metrics on 1-5 scale
      if (![clarity, recognition, meaning, control, teamCohesion, lifeBalance, psychologicalSafety].every(val => val >= 1 && val <= 5)) {
        return res.status(400).json({ message: "Значения должны быть от 1 до 5" });
      }
      
      if (energy < -100 || energy > 100) {
        return res.status(400).json({ message: "Энергия должна быть от -100 до 100" });
      }
      
      await anonymousDataService.processCheckinData(
        user.id,
        user.departmentId,
        currentWeek,
        { clarity, recognition, meaning, control, energy, teamCohesion, lifeBalance, psychologicalSafety }
      );
      
      // Invalidate caches after checkin
      if (user.companyId) {
        cacheService.invalidateCompanyCache(user.companyId);
      }
      cacheService.invalidateDepartmentCache(user.departmentId);
      
      res.json({ message: "Checkin submitted successfully" });
    } catch (error) {
      console.error("Checkin submission error:", error);
      res.status(500).json({ message: "Failed to submit checkin" });
    }
  });

  app.get("/api/employee/checkin-status", requireAuth, async (req, res) => {
    try {
      const currentWeek = anonymousDataService.getCurrentWeekYear();
      const hasCheckedIn = await storage.hasUserCheckedInThisWeek(req.session.userId!, currentWeek);
      
      // Get user and department info for availability check
      const user = await storage.getUserById(req.session.userId!);
      let availability = { available: true, message: "Чекин доступен" };
      
      if (user?.departmentId) {
        const department = await storage.getDepartmentById(user.departmentId);
        if (department) {
          availability = anonymousDataService.getCheckinAvailabilityMessage(department.checkinDay);
        }
      }
      
      res.json({ 
        hasCheckedInThisWeek: hasCheckedIn,
        currentWeek,
        availability: {
          canCheckin: availability.available && !hasCheckedIn,
          message: hasCheckedIn ? "Вы уже прошли чекин на этой неделе" : availability.message,
        }
      });
    } catch (error) {
      console.error("Checkin status error:", error);
      res.status(500).json({ message: "Failed to get checkin status" });
    }
  });

  app.get("/api/employee/check-in-streak", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const streakStats = await storage.getUserCheckinStreak(userId);
      res.json(streakStats);
    } catch (error) {
      console.error("Streak calculation error:", error);
      res.status(500).json({ message: "Failed to get streak statistics" });
    }
  });

  // Calculate wellbeing index using the user's formula
  function calculateWellbeingIndex(response: any): number | null {
    const scores: number[] = [];
    
    // Q1-Q4 (1-5 scale): S_i = (Q_i - 1) / 4 * 100
    const scaleQuestions = [response.clarity, response.recognition, response.meaning, response.control];
    scaleQuestions.forEach(q => {
      if (q != null && q >= 1 && q <= 5) {
        scores.push((q - 1) / 4 * 100);
      }
    });
    
    // Q5 (-100 to +100): S_5 = (Q5 + 100) / 2
    if (response.energy != null && response.energy >= -100 && response.energy <= 100) {
      scores.push((response.energy + 100) / 2);
    }
    
    // W = (S_1 + S_2 + S_3 + S_4 + S_5) / n, rounded to integer
    if (scores.length === 0) return null;
    return Math.round(scores.reduce((a, b) => a + b) / scores.length);
  }

  app.get("/api/employee/energy-chart", requireAuth, async (req, res) => {
    try {
      const responses = await storage.getUserCheckinResponses(req.session.userId!);
      
      // Group by weekYear to ensure one data point per week (handles edge cases)
      const weekMap = new Map<string, typeof responses[0]>();
      for (const response of responses) {
        // Keep the most recent response for each week (in case of duplicates)
        const existing = weekMap.get(response.weekYear);
        if (!existing || (response.createdAt && existing.createdAt && 
            new Date(response.createdAt) > new Date(existing.createdAt))) {
          weekMap.set(response.weekYear, response);
        }
      }
      
      // Convert to chart data with stable week start dates
      const chartData = Array.from(weekMap.values()).map(response => ({
        week: response.weekYear,
        energy: calculateWellbeingIndex(response),
        date: anonymousDataService.getStartOfWeekDate(response.weekYear).toISOString(),
        rawData: {
          clarity: response.clarity,
          recognition: response.recognition,
          meaning: response.meaning,
          control: response.control,
          originalEnergy: response.energy
        }
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); // Sort by date (oldest first)
      
      res.json(chartData);
    } catch (error) {
      console.error("Energy chart error:", error);
      res.status(500).json({ message: "Failed to get energy chart data" });
    }
  });

  app.get("/api/employee/weekly-tips", requireAuth, async (req, res) => {
    try {
      const currentWeek = anonymousDataService.getCurrentWeekYear();
      const weeklyTips = await storage.getWeeklyTipsForUser(req.session.userId!, currentWeek);
      
      if (!weeklyTips) {
        return res.status(404).json({ message: "No tips available - complete check-in first" });
      }
      
      res.json(weeklyTips);
    } catch (error) {
      console.error("Weekly tips error:", error);
      res.status(500).json({ message: "Failed to get weekly tips" });
    }
  });

  // HR routes  
  app.get("/api/hr/dashboard", requireAdmin, async (req, res) => {
    try {
      const companyId = req.user!.companyId;
      const currentWeek = anonymousDataService.getCurrentWeekYear();
      
      // Use cache for expensive operations
      const dashboardData = await cacheService.cacheDashboardData(
        `dashboard-${companyId}-${currentWeek}`,
        async () => {
          // Get departments first
          const departments = await storage.getDepartmentsByCompanyId(companyId);
          const departmentIds = departments.map(d => d.id);
          
          // Get basic stats with error protection
          let totalEmployees = 0;
          let participationRate = 0;
          let employeeCounts: Record<string, number> = {};
          let healthIndices: Record<string, number | null> = {};
          let riskFactors: Record<string, any[]> = {};
          
          try {
            totalEmployees = await storage.getCompanyEmployeeCount(companyId);
          } catch (err) {
            console.error("Failed to get company employee count:", err);
          }
          
          try {
            participationRate = await storage.getCompanyParticipationRate(companyId, currentWeek);
          } catch (err) {
            console.error("Failed to get participation rate:", err);
          }
          
          try {
            employeeCounts = await storage.getBulkDepartmentEmployeeCounts(departmentIds);
          } catch (err) {
            console.error("Failed to get employee counts:", err);
          }
          
          try {
            healthIndices = await anonymousDataService.getBulkDepartmentHealthIndices(departmentIds);
          } catch (err) {
            console.error("Failed to get health indices:", err);
          }
          
          try {
            riskFactors = await anonymousDataService.getBulkDepartmentRiskFactors(departmentIds);
          } catch (err) {
            console.error("Failed to get risk factors:", err);
          }
          
          // Combine data
          const departmentStats = departments.map(dept => ({
            ...dept,
            employeeCount: employeeCounts[dept.id] || 0,
            healthIndex: healthIndices[dept.id] ?? null,
            riskFactors: (riskFactors[dept.id] || []).slice(0, 3), // Top 3 risk factors
          }));
          
          // Sort departments by health index (lowest first - highest risk)
          departmentStats.sort((a, b) => {
            if (a.healthIndex === null) return 1;
            if (b.healthIndex === null) return -1;
            return a.healthIndex - b.healthIndex;
          });
          
          return {
            totalEmployees,
            participationRate,
            departments: departmentStats,
            departmentCount: departments.length,
          };
        },
        60 * 1000 // 60 second cache
      );
      
      res.json(dashboardData);
    } catch (error) {
      console.error("HR dashboard error:", error);
      res.status(500).json({ message: "Failed to load dashboard data" });
    }
  });

  app.get("/api/hr/departments", requireAdmin, async (req, res) => {
    try {
      const departments = await storage.getDepartmentsByCompanyId(req.user!.companyId);
      const departmentIds = departments.map(d => d.id);
      
      // Get employee counts - this should be safe
      let employeeCounts: Record<string, number> = {};
      let healthIndices: Record<string, number | null> = {};
      
      try {
        employeeCounts = await storage.getBulkDepartmentEmployeeCounts(departmentIds);
      } catch (err) {
        console.error("Failed to get employee counts:", err);
      }
      
      try {
        healthIndices = await anonymousDataService.getBulkDepartmentHealthIndices(departmentIds);
      } catch (err) {
        console.error("Failed to get health indices:", err);
      }
      
      const departmentStats = departments.map(dept => ({
        ...dept,
        employeeCount: employeeCounts[dept.id] || 0,
        healthIndex: healthIndices[dept.id] ?? null,
      }));
      
      res.json(departmentStats);
    } catch (error) {
      console.error("Departments fetch error:", error);
      res.status(500).json({ message: "Failed to fetch departments" });
    }
  });

  app.post("/api/hr/departments", requireAdmin, async (req, res) => {
    try {
      const { name } = req.body;
      
      if (!name || name.trim().length === 0) {
        return res.status(400).json({ message: "Название отдела обязательно" });
      }
      
      // Generate unique invite code
      const existingDepartments = await storage.getDepartmentsByCompanyId(req.user!.companyId);
      const existingCodes = existingDepartments.map(dept => dept.inviteCode);
      const inviteCode = inviteCodeService.generateUniqueInviteCode(existingCodes);
      
      const department = await storage.createDepartment({
        name: name.trim(),
        companyId: req.user!.companyId,
        inviteCode,
      });
      
      // Invalidate caches after department creation
      cacheService.invalidateCompanyCache(req.user!.companyId);
      
      res.status(201).json(department);
    } catch (error) {
      console.error("Department creation error:", error);
      res.status(500).json({ message: "Failed to create department" });
    }
  });

  app.patch("/api/hr/departments/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { checkinDay } = req.body;
      
      // Verify department exists and belongs to company
      const existingDepartments = await storage.getDepartmentsByCompanyId(req.user!.companyId);
      const department = existingDepartments.find(d => d.id === id);
      
      if (!department) {
        return res.status(404).json({ message: "Department not found" });
      }
      
      // Validate checkin day
      if (checkinDay !== undefined) {
        if (!Number.isInteger(checkinDay) || checkinDay < 1 || checkinDay > 7) {
          return res.status(400).json({ message: "День чекина должен быть от 1 (понедельник) до 7 (воскресенье)" });
        }
      }
      
      const updatedDepartment = await storage.updateDepartment(id, { checkinDay });
      
      // Invalidate caches after department update
      cacheService.invalidateCompanyCache(req.user!.companyId);
      cacheService.invalidateDepartmentCache(id);
      
      res.json(updatedDepartment);
    } catch (error) {
      console.error("Department update error:", error);
      res.status(500).json({ message: "Failed to update department" });
    }
  });

  app.get("/api/hr/department/:id/analytics", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Verify department exists and belongs to company
      const department = await storage.getDepartmentsByCompanyId(req.user!.companyId)
        .then(depts => depts.find(d => d.id === id));
      if (!department) {
        return res.status(404).json({ message: "Department not found" });
      }
      
      const employeeCount = await storage.getDepartmentEmployeeCount(id);
      const healthIndex = await anonymousDataService.getDepartmentHealthIndex(id);
      const riskFactors = await anonymousDataService.getDepartmentRiskFactors(id);
      const feedback = await storage.getDepartmentFeedback(id, 50);
      
      res.json({
        employeeCount,
        healthIndex,
        riskFactors,
        feedback: employeeCount >= 5 ? feedback : [], // Only show if 5+ employees
      });
    } catch (error) {
      console.error("Department analytics error:", error);
      res.status(500).json({ message: "Failed to load department analytics" });
    }
  });

  // Get weekly trends for a department (for Risk Analysis charts)
  // IMPORTANT: This must be BEFORE the general /risk-analysis/:departmentId? route
  // to avoid "/trends" being matched as a departmentId parameter
  app.get("/api/hr/risk-analysis/trends", requireAdmin, async (req, res) => {
    try {
      const departmentId = req.query.departmentId as string;
      const periodDays = req.query.periodDays as string;
      const companyId = req.user!.companyId;
      
      if (!departmentId || departmentId === "undefined") {
        return res.status(400).json({ message: "Department ID is required" });
      }
      
      // Verify department belongs to company
      const allDepartments = await storage.getDepartmentsByCompanyId(companyId);
      
      if (departmentId !== "all") {
        const department = allDepartments.find(d => d.id === departmentId);
        if (!department) {
          return res.status(404).json({ message: "Department not found" });
        }
      }
      
      // Get weekly trends with metadata
      if (departmentId === "all") {
        // Aggregate trends from all departments
        const allTrendsResponses = await Promise.all(
          allDepartments.map(dept => 
            storage.getDepartmentWeeklyTrends(dept.id, periodDays ? parseInt(periodDays) : undefined)
          )
        );
        
        // Calculate aggregated metadata
        const totalLifetimeResponses = allTrendsResponses.reduce(
          (sum, response) => sum + response.lifetimeResponses, 
          0
        );
        const departmentsWithEnoughData = allTrendsResponses.filter(r => r.hasEnoughData).length;
        
        // Merge and average all department trends by week
        // Only include trends from departments with enough data for anonymity
        const weeklyDataMap = new Map<string, {
          weekYear: string;
          totalCount: number;
          claritySum: number;
          recognitionSum: number;
          meaningSum: number;
          controlSum: number;
          teamCohesionSum: number;
          lifeBalanceSum: number;
          psychologicalSafetySum: number;
          energySum: number;
          deptCount: number;
        }>();
        
        allTrendsResponses.forEach(response => {
          // Only process departments with enough data
          if (response.hasEnoughData) {
            response.trends.forEach(weekData => {
              const existing = weeklyDataMap.get(weekData.weekYear);
              if (existing) {
                existing.totalCount += weekData.count;
                existing.claritySum += weekData.avgClarity * weekData.count;
                existing.recognitionSum += weekData.avgRecognition * weekData.count;
                existing.meaningSum += weekData.avgMeaning * weekData.count;
                existing.controlSum += weekData.avgControl * weekData.count;
                existing.teamCohesionSum += weekData.avgTeamCohesion * weekData.count;
                existing.lifeBalanceSum += weekData.avgLifeBalance * weekData.count;
                existing.psychologicalSafetySum += weekData.avgPsychologicalSafety * weekData.count;
                existing.energySum += weekData.avgEnergy * weekData.count;
                existing.deptCount++;
              } else {
                weeklyDataMap.set(weekData.weekYear, {
                  weekYear: weekData.weekYear,
                  totalCount: weekData.count,
                  claritySum: weekData.avgClarity * weekData.count,
                  recognitionSum: weekData.avgRecognition * weekData.count,
                  meaningSum: weekData.avgMeaning * weekData.count,
                  controlSum: weekData.avgControl * weekData.count,
                  teamCohesionSum: weekData.avgTeamCohesion * weekData.count,
                  lifeBalanceSum: weekData.avgLifeBalance * weekData.count,
                  psychologicalSafetySum: weekData.avgPsychologicalSafety * weekData.count,
                  energySum: weekData.avgEnergy * weekData.count,
                  deptCount: 1,
                });
              }
            });
          }
        });
        
        const weeklyTrends = Array.from(weeklyDataMap.values()).map(week => ({
          weekYear: week.weekYear,
          count: week.totalCount,
          avgClarity: Number((week.claritySum / week.totalCount).toFixed(2)),
          avgRecognition: Number((week.recognitionSum / week.totalCount).toFixed(2)),
          avgMeaning: Number((week.meaningSum / week.totalCount).toFixed(2)),
          avgControl: Number((week.controlSum / week.totalCount).toFixed(2)),
          avgTeamCohesion: Number((week.teamCohesionSum / week.totalCount).toFixed(2)),
          avgLifeBalance: Number((week.lifeBalanceSum / week.totalCount).toFixed(2)),
          avgPsychologicalSafety: Number((week.psychologicalSafetySum / week.totalCount).toFixed(2)),
          avgEnergy: Number((week.energySum / week.totalCount).toFixed(0)),
        }));
        
        // Convert weekYear to stable date and format for charts
        const trendsWithDates = weeklyTrends.map(week => ({
          ...week,
          date: anonymousDataService.getStartOfWeekDate(week.weekYear).toISOString().split('T')[0],
        }));
        
        // Sort by date (oldest first)
        trendsWithDates.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        // Return aggregated data with metadata
        res.json({
          hasEnoughData: departmentsWithEnoughData > 0,
          lifetimeResponses: totalLifetimeResponses,
          trends: trendsWithDates,
          periodDays: periodDays ? parseInt(periodDays) : undefined,
        });
      } else {
        // Single department
        const trendsResponse = await storage.getDepartmentWeeklyTrends(
          departmentId, 
          periodDays ? parseInt(periodDays) : undefined
        );
        
        // Convert weekYear to stable date and format for charts
        const trendsWithDates = trendsResponse.trends.map(week => ({
          ...week,
          date: anonymousDataService.getStartOfWeekDate(week.weekYear).toISOString().split('T')[0],
        }));
        
        // Sort by date (oldest first)
        trendsWithDates.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        // Return with metadata
        res.json({
          hasEnoughData: trendsResponse.hasEnoughData,
          lifetimeResponses: trendsResponse.lifetimeResponses,
          trends: trendsWithDates,
          periodDays: trendsResponse.periodDays,
        });
      }
    } catch (error) {
      console.error("Risk analysis trends error:", error);
      res.status(500).json({ message: "Failed to load trend data" });
    }
  });

  app.get("/api/hr/risk-analysis/:departmentId?/:periodDays?", requireAdmin, async (req, res) => {
    try {
      // Support both path params AND query params for frontend compatibility
      const departmentId = req.params.departmentId || req.query.departmentId as string;
      const periodDays = req.params.periodDays || req.query.periodDays as string;
      const companyId = req.user!.companyId;
      
      // Get all departments for this company
      const allDepartments = await storage.getDepartmentsByCompanyId(companyId);
      
      // Determine which departments to analyze
      let targetDepartments: any[] = [];
      if (departmentId && departmentId !== "all") {
        // Single department
        const department = allDepartments.find(d => d.id === departmentId);
        if (!department) {
          return res.status(404).json({ message: "Department not found" });
        }
        targetDepartments = [department];
      } else {
        // All departments
        targetDepartments = allDepartments;
      }

      // Get detailed analysis for each department
      const analysisData = await Promise.all(
        targetDepartments.map(async (dept) => {
          const employeeCount = await storage.getDepartmentEmployeeCount(dept.id);
          
          // Only provide detailed data if department has 5+ employees (privacy threshold)
          if (employeeCount < 5) {
            return {
              departmentId: dept.id,
              departmentName: dept.name,
              employeeCount,
              hasEnoughData: false,
              message: "Недостаточно данных для анализа (минимум 5 сотрудников)",
            };
          }

          const periodDaysNumber = periodDays ? parseInt(periodDays) : undefined;
          
          const [stats, distribution, riskFactors] = await Promise.all([
            storage.getDepartmentStats(dept.id, periodDaysNumber),
            storage.getDepartmentResponseDistribution(dept.id, periodDaysNumber),
            anonymousDataService.getDepartmentRiskFactors(dept.id),
          ]);

          return {
            departmentId: dept.id,
            departmentName: dept.name,
            employeeCount,
            hasEnoughData: true,
            stats,
            distribution,
            riskFactors,
          };
        })
      );

      // Filter out departments without enough data if analyzing all departments
      const validAnalysis = analysisData.filter(analysis => analysis.hasEnoughData);
      const insufficientDataDepts = analysisData.filter(analysis => !analysis.hasEnoughData);

      res.json({
        periodDays: periodDays ? parseInt(periodDays) : 30,
        totalDepartments: targetDepartments.length,
        analyzedDepartments: validAnalysis.length,
        insufficientDataDepartments: insufficientDataDepts.length,
        data: validAnalysis,
        insufficientDataInfo: insufficientDataDepts.map(d => ({
          departmentId: d.departmentId,
          departmentName: d.departmentName,
          employeeCount: d.employeeCount,
          message: d.message,
        })),
      });
    } catch (error) {
      console.error("Risk analysis error:", error);
      res.status(500).json({ message: "Failed to load risk analysis data" });
    }
  });

  // Feedback routes for employees
  app.post("/api/feedbacks", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserById(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (!user.departmentId) {
        return res.status(400).json({ message: "User must belong to a department" });
      }

      const validatedData = insertFeedbackSchema.parse({
        ...req.body,
        companyId: user.companyId,
        departmentId: user.departmentId,
      });

      const feedback = await storage.createFeedback(validatedData);
      res.status(201).json(feedback);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Create feedback error:", error);
      res.status(500).json({ message: "Failed to create feedback" });
    }
  });

  app.get("/api/feedbacks", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUserById(req.session.userId!);
      if (!user || !user.departmentId) {
        return res.status(400).json({ message: "User must belong to a department" });
      }

      const { category, status } = req.query;
      
      const feedbacks = await storage.getFeedbacksByDepartment(user.departmentId, {
        category: category as string | undefined,
        status: status as FeedbackStatus | undefined,
        limit: 100,
      });

      res.json(feedbacks);
    } catch (error) {
      console.error("Get feedbacks error:", error);
      res.status(500).json({ message: "Failed to load feedbacks" });
    }
  });

  app.post("/api/feedbacks/:id/react", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { type } = req.body;

      if (type !== 'likes' && type !== 'hearts') {
        return res.status(400).json({ message: "Invalid reaction type" });
      }

      const user = await storage.getUserById(req.session.userId!);
      if (!user || !user.departmentId) {
        return res.status(400).json({ message: "User must belong to a department" });
      }

      const updated = await storage.incrementFeedbackReaction(id, type, user.departmentId);
      if (!updated) {
        return res.status(404).json({ message: "Feedback not found or access denied" });
      }

      res.json(updated);
    } catch (error) {
      console.error("React to feedback error:", error);
      res.status(500).json({ message: "Failed to react to feedback" });
    }
  });

  // HR admin feedback routes
  app.get("/api/hr/feedbacks", requireAdmin, async (req, res) => {
    try {
      const { departmentId, category, status } = req.query;

      const feedbacks = await storage.getFeedbacksByCompany(req.user!.companyId, {
        departmentId: departmentId as string | undefined,
        category: category as string | undefined,
        status: status as FeedbackStatus | undefined,
        limit: 200,
      });

      res.json(feedbacks);
    } catch (error) {
      console.error("Get HR feedbacks error:", error);
      res.status(500).json({ message: "Failed to load feedbacks" });
    }
  });

  app.patch("/api/hr/feedbacks/:id/status", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!Object.values(FEEDBACK_STATUSES).includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const updated = await storage.updateFeedbackStatus(id, status, req.user!.companyId);
      if (!updated) {
        return res.status(404).json({ message: "Feedback not found or access denied" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Update feedback status error:", error);
      res.status(500).json({ message: "Failed to update feedback status" });
    }
  });

  app.get("/api/hr/feedbacks/stats/:departmentId", requireAdmin, async (req, res) => {
    try {
      const { departmentId } = req.params;
      
      const stats = await storage.getFeedbackStats(departmentId);
      res.json(stats);
    } catch (error) {
      console.error("Get feedback stats error:", error);
      res.status(500).json({ message: "Failed to load feedback stats" });
    }
  });

  // Help request routes
  // Check if help button should be shown
  app.get("/api/help-requests/check-trigger", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      
      // Get last 4 check-ins
      const checkins = await storage.getUserCheckinResponses(userId);
      const last4Checkins = checkins.slice(0, 4);
      
      // Check trigger algorithm
      const triggerResult = checkHelpRequestTrigger(last4Checkins);
      
      if (!triggerResult.shouldShow) {
        return res.json({ shouldShow: false });
      }
      
      // Check if user already has active request
      const activeRequest = await storage.getUserActiveHelpRequest(userId);
      if (activeRequest) {
        return res.json({ 
          shouldShow: false,
          hasActiveRequest: true,
          activeRequestId: activeRequest.id
        });
      }
      
      // Check if user sent request in last 7 days
      const recentRequests = await storage.getUserRecentHelpRequests(userId, 7);
      if (recentRequests.length > 0) {
        return res.json({ 
          shouldShow: false,
          recentlyRequested: true
        });
      }
      
      res.json({ 
        shouldShow: true,
        reason: triggerResult.reason
      });
    } catch (error) {
      console.error("Check help trigger error:", error);
      res.status(500).json({ message: "Failed to check help trigger" });
    }
  });

  // Create help request
  app.post("/api/help-requests", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const user = await storage.getUserById(userId);
      
      if (!user || !user.departmentId) {
        return res.status(400).json({ message: "User department not found" });
      }
      
      // Validate request body with Zod
      const validationResult = insertHelpRequestSchema
        .pick({ triggerReason: true })
        .safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Invalid request data", 
          errors: validationResult.error.errors 
        });
      }
      
      const { triggerReason } = validationResult.data;
      
      // Check if user already has active request
      const activeRequest = await storage.getUserActiveHelpRequest(userId);
      if (activeRequest) {
        return res.status(400).json({ message: "You already have an active help request" });
      }
      
      // Check 7-day limit
      const recentRequests = await storage.getUserRecentHelpRequests(userId, 7);
      if (recentRequests.length > 0) {
        return res.status(400).json({ message: "You can only send one help request per week" });
      }
      
      const helpRequest = await storage.createHelpRequest({
        userId,
        email: user.email,
        departmentId: user.departmentId,
        triggerReason,
      });
      
      res.status(201).json(helpRequest);
    } catch (error) {
      console.error("Create help request error:", error);
      res.status(500).json({ message: "Failed to create help request" });
    }
  });

  // Revoke help request
  app.post("/api/help-requests/:id/revoke", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.session.userId!;
      
      const request = await storage.getHelpRequestById(id);
      if (!request) {
        return res.status(404).json({ message: "Request not found" });
      }
      
      if (request.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      if (request.status !== 'pending') {
        return res.status(400).json({ message: "Can only revoke pending requests" });
      }
      
      // Check if within 5 minutes
      const createdAt = new Date(request.createdAt!);
      const now = new Date();
      const minutesElapsed = (now.getTime() - createdAt.getTime()) / (1000 * 60);
      
      if (minutesElapsed > 5) {
        return res.status(400).json({ message: "Can only revoke within 5 minutes of creation" });
      }
      
      const revoked = await storage.revokeHelpRequest(id, userId);
      res.json(revoked);
    } catch (error) {
      console.error("Revoke help request error:", error);
      res.status(500).json({ message: "Failed to revoke help request" });
    }
  });

  // Get all help requests for HR
  app.get("/api/hr/help-requests", requireAdmin, async (req, res) => {
    try {
      const { status, departmentId } = req.query;
      
      const requests = await storage.getCompanyHelpRequests(req.user!.companyId, {
        status: status as HelpRequestStatus | undefined,
        departmentId: departmentId as string | undefined,
      });
      
      res.json(requests);
    } catch (error) {
      console.error("Get help requests error:", error);
      res.status(500).json({ message: "Failed to load help requests" });
    }
  });

  // Update help request (HR only)
  app.patch("/api/hr/help-requests/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      
      const updates: Partial<any> = {};
      
      if (status) {
        if (!Object.values(HELP_REQUEST_STATUSES).includes(status)) {
          return res.status(400).json({ message: "Invalid status" });
        }
        updates.status = status;
        
        if (status === 'closed') {
          updates.closedAt = new Date();
        }
      }
      
      if (notes !== undefined) {
        updates.notes = notes;
      }
      
      const updated = await storage.updateHelpRequest(id, updates);
      if (!updated) {
        return res.status(404).json({ message: "Request not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Update help request error:", error);
      res.status(500).json({ message: "Failed to update help request" });
    }
  });

  // ===== Telegram Integration Endpoints =====
  
  // Generate link code for Telegram
  app.post("/api/telegram/link", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      
      // Check if user already has Telegram linked
      const user = await storage.getUserById(userId);
      if (user?.telegramId) {
        return res.status(400).json({ message: "Telegram already linked to this account" });
      }
      
      // Generate code with collision handling
      let linkCode;
      let attempts = 0;
      const maxAttempts = 5;
      
      while (attempts < maxAttempts) {
        try {
          const code = generateTelegramLinkCode();
          const expiresAt = new Date();
          expiresAt.setMinutes(expiresAt.getMinutes() + 15); // Code expires in 15 minutes
          
          linkCode = await storage.createTelegramLinkCode({
            code,
            userId,
            expiresAt,
          });
          break; // Success, exit loop
        } catch (error: any) {
          // Check if it's a unique constraint violation
          if (error.code === '23505' && attempts < maxAttempts - 1) {
            attempts++;
            continue; // Retry with new code
          }
          throw error; // Re-throw if not a collision or max attempts reached
        }
      }
      
      if (!linkCode) {
        return res.status(500).json({ message: "Failed to generate unique code" });
      }
      
      res.json({ 
        code: linkCode.code,
        expiresAt: linkCode.expiresAt
      });
    } catch (error) {
      console.error("Generate telegram link code error:", error);
      res.status(500).json({ message: "Failed to generate link code" });
    }
  });

  // Verify code and link Telegram (called by bot)
  app.post("/api/telegram/verify", async (req, res) => {
    try {
      const { code, telegramId } = req.body;
      
      if (!code || !telegramId) {
        return res.status(400).json({ message: "Code and telegramId are required" });
      }
      
      // Get link code
      const linkCode = await storage.getTelegramLinkCodeByCode(code);
      
      if (!linkCode) {
        return res.status(404).json({ message: "Invalid code" });
      }
      
      if (linkCode.used) {
        return res.status(400).json({ message: "Code already used" });
      }
      
      // Check expiration
      if (new Date() > new Date(linkCode.expiresAt)) {
        return res.status(400).json({ message: "Code expired" });
      }
      
      // Verify the user still exists and is active
      const codeOwner = await storage.getUserById(linkCode.userId);
      if (!codeOwner || !codeOwner.isActive) {
        return res.status(400).json({ message: "Invalid or inactive user" });
      }
      
      // Check if telegram ID already linked to another user
      const existingUser = await storage.getUserByTelegramId(telegramId);
      if (existingUser) {
        return res.status(400).json({ message: "This Telegram account is already linked to another user" });
      }
      
      // Link telegram to user
      const user = await storage.linkTelegramToUser(linkCode.userId, telegramId);
      
      // Only mark code as used if link was successful
      if (!user) {
        return res.status(500).json({ message: "Failed to link Telegram account" });
      }
      
      await storage.markTelegramLinkCodeAsUsed(linkCode.id);
      
      res.json({ 
        message: "Telegram linked successfully",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        }
      });
    } catch (error) {
      console.error("Verify telegram link error:", error);
      res.status(500).json({ message: "Failed to verify link" });
    }
  });

  // Unlink Telegram (from web app)
  app.post("/api/telegram/unlink", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      
      const user = await storage.unlinkTelegramFromUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({ message: "Telegram unlinked successfully" });
    } catch (error) {
      console.error("Unlink telegram error:", error);
      res.status(500).json({ message: "Failed to unlink Telegram" });
    }
  });
  
  // Unlink Telegram (from bot)
  app.post("/api/telegram/unlink-bot", async (req, res) => {
    try {
      const { telegramId } = req.body;
      
      if (!telegramId) {
        return res.status(400).json({ message: "Telegram ID is required" });
      }
      
      // Find user by telegram ID
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Unlink telegram
      await storage.unlinkTelegramFromUser(user.id);
      
      res.json({ message: "Telegram unlinked successfully" });
    } catch (error) {
      console.error("Unlink telegram from bot error:", error);
      res.status(500).json({ message: "Failed to unlink Telegram" });
    }
  });

  // Get Telegram link status
  app.get("/api/telegram/status", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const user = await storage.getUserById(userId);
      
      res.json({ 
        linked: !!user?.telegramId,
        telegramId: user?.telegramId || null,
        settings: user?.telegramSettings || null,
      });
    } catch (error) {
      console.error("Get telegram status error:", error);
      res.status(500).json({ message: "Failed to get status" });
    }
  });

  // Get active link code (if exists and not expired)
  app.get("/api/telegram/link-code", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      
      // Get most recent non-used code for this user
      const linkCode = await storage.getActiveTelegramLinkCodeByUserId(userId);
      
      if (!linkCode) {
        return res.status(404).json({ message: "No active code found" });
      }
      
      // Check if expired
      if (new Date() > new Date(linkCode.expiresAt)) {
        return res.status(404).json({ message: "Code expired" });
      }
      
      res.json({
        code: linkCode.code,
        expiresAt: linkCode.expiresAt,
      });
    } catch (error) {
      console.error("Get link code error:", error);
      res.status(500).json({ message: "Failed to get link code" });
    }
  });

  // Link Telegram account using email/password (from bot)
  app.post("/api/telegram/link-by-credentials", async (req, res) => {
    try {
      const { email, password, telegramId } = req.body;
      
      console.log("🔐 [TELEGRAM AUTH] Request received:", { email, telegramId, hasPassword: !!password });
      
      // Validate input
      if (!email || !password || !telegramId) {
        console.log("❌ [TELEGRAM AUTH] Missing required fields");
        return res.status(400).json({ message: "Email, password and Telegram ID are required" });
      }
      
      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        console.log("❌ [TELEGRAM AUTH] User not found for email:", email);
        return res.status(401).json({ message: "Неверный email или пароль" });
      }
      
      console.log("✅ [TELEGRAM AUTH] User found:", { userId: user.id, email: user.email });
      
      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        console.log("❌ [TELEGRAM AUTH] Invalid password for user:", user.email);
        return res.status(401).json({ message: "Неверный email или пароль" });
      }
      
      console.log("✅ [TELEGRAM AUTH] Password verified successfully");
      
      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({ message: "Аккаунт деактивирован" });
      }
      
      // Check if this Telegram ID is already linked to another user
      const existingTelegramUser = await storage.getUserByTelegramId(telegramId);
      if (existingTelegramUser && existingTelegramUser.id !== user.id) {
        return res.status(400).json({ 
          message: "Этот Telegram аккаунт уже привязан к другому пользователю" 
        });
      }
      
      // Check if user already has a different Telegram ID linked
      if (user.telegramId && user.telegramId !== telegramId) {
        return res.status(400).json({ 
          message: "К вашему аккаунту уже привязан другой Telegram. Сначала отвяжите его в настройках." 
        });
      }
      
      // If already linked to this telegram - just return success
      if (user.telegramId === telegramId) {
        return res.json({
          message: "Аккаунт уже привязан",
          user: {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
          }
        });
      }
      
      // Link Telegram to user
      await storage.linkTelegramToUser(user.id, telegramId);
      
      res.json({
        message: "Telegram успешно привязан",
        user: {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        }
      });
    } catch (error) {
      console.error("Link telegram by credentials error:", error);
      res.status(500).json({ message: "Не удалось привязать аккаунт" });
    }
  });

  // Submit checkin from Telegram bot
  app.post("/api/telegram/checkin", async (req, res) => {
    try {
      const { telegramId, clarity, recognition, meaning, control, energy, teamCohesion, lifeBalance, psychologicalSafety } = req.body;
      
      if (!telegramId) {
        return res.status(400).json({ message: "Telegram ID is required" });
      }
      
      // Find user by telegram ID
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user || !user.isActive) {
        return res.status(404).json({ message: "User not found or inactive" });
      }
      
      if (!user.departmentId) {
        return res.status(400).json({ message: "User not assigned to department" });
      }
      
      const currentWeek = anonymousDataService.getCurrentWeekYear();
      
      // Check if user already checked in this week
      const hasCheckedIn = await storage.hasUserCheckedInThisWeek(user.id, currentWeek);
      if (hasCheckedIn) {
        return res.status(400).json({ message: "Вы уже прошли чекин на этой неделе" });
      }

      // Get department info for checkin day validation
      const department = await storage.getDepartmentById(user.departmentId);
      if (!department) {
        return res.status(400).json({ message: "Department not found" });
      }

      // Check if checkin is available today for this department
      const availability = anonymousDataService.getCheckinAvailabilityMessage(department.checkinDay);
      if (!availability.available) {
        return res.status(400).json({ 
          message: availability.message,
          nextAvailable: availability.nextDate?.toISOString()
        });
      }
      
      // Validate input ranges - 7 metrics on 1-5 scale
      if (![clarity, recognition, meaning, control, teamCohesion, lifeBalance, psychologicalSafety].every(val => val >= 1 && val <= 5)) {
        return res.status(400).json({ message: "Значения должны быть от 1 до 5" });
      }
      
      if (energy < -100 || energy > 100) {
        return res.status(400).json({ message: "Энергия должна быть от -100 до 100" });
      }
      
      await anonymousDataService.processCheckinData(
        user.id,
        user.departmentId,
        currentWeek,
        { clarity, recognition, meaning, control, energy, teamCohesion, lifeBalance, psychologicalSafety }
      );
      
      // Invalidate caches after checkin
      if (user.companyId) {
        cacheService.invalidateCompanyCache(user.companyId);
      }
      cacheService.invalidateDepartmentCache(user.departmentId);
      
      res.json({ 
        message: "Checkin submitted successfully",
        user: {
          firstName: user.firstName,
          lastName: user.lastName,
        }
      });
    } catch (error) {
      console.error("Telegram checkin submission error:", error);
      res.status(500).json({ message: "Failed to submit checkin" });
    }
  });

  // Check if Telegram account is linked
  app.get("/api/telegram/check-link", async (req, res) => {
    try {
      const { telegramId } = req.query;
      
      if (!telegramId || typeof telegramId !== 'string') {
        return res.status(400).json({ message: "Telegram ID is required" });
      }
      
      // Find user by telegram ID
      const user = await storage.getUserByTelegramId(telegramId);
      
      if (!user || !user.isActive) {
        return res.json({ linked: false });
      }
      
      res.json({ 
        linked: true,
        user: {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        }
      });
    } catch (error) {
      console.error("Check telegram link error:", error);
      res.status(500).json({ message: "Failed to check link status" });
    }
  });

  // Get user stats for Telegram bot
  app.get("/api/telegram/stats", async (req, res) => {
    try {
      const { telegramId } = req.query;
      
      if (!telegramId || typeof telegramId !== 'string') {
        return res.status(400).json({ message: "Telegram ID is required" });
      }
      
      // Find user by telegram ID
      const user = await storage.getUserByTelegramId(telegramId);
      
      if (!user || !user.isActive) {
        return res.status(404).json({ message: "User not found or inactive" });
      }
      
      // Get user's checkin streak (same as /api/employee/check-in-streak)
      const streakStats = await storage.getUserCheckinStreak(user.id);
      
      // Return stats matching the format expected by the bot
      res.json({
        totalCheckins: streakStats.totalCheckins,
        currentStreak: streakStats.currentStreak,
        longestStreak: streakStats.longestStreak,
        badge: streakStats.currentBadge,
        nextBadge: streakStats.nextBadge,
        weeksToNextBadge: streakStats.weeksToNextBadge,
      });
    } catch (error) {
      console.error("Get telegram stats error:", error);
      res.status(500).json({ message: "Failed to get stats" });
    }
  });

  // Check checkin status for Telegram bot
  app.get("/api/telegram/checkin-status", async (req, res) => {
    try {
      const { telegramId } = req.query;
      
      if (!telegramId || typeof telegramId !== 'string') {
        return res.status(400).json({ message: "Telegram ID is required" });
      }
      
      // Find user by telegram ID
      const user = await storage.getUserByTelegramId(telegramId);
      
      if (!user || !user.isActive) {
        return res.status(404).json({ message: "User not found or inactive" });
      }
      
      const currentWeek = anonymousDataService.getCurrentWeekYear();
      const hasCheckedIn = await storage.hasUserCheckedInThisWeek(user.id, currentWeek);
      
      // Get department info for availability check
      let availability = { available: true, message: "Чекин доступен" };
      
      if (user.departmentId) {
        const department = await storage.getDepartmentById(user.departmentId);
        if (department) {
          availability = anonymousDataService.getCheckinAvailabilityMessage(department.checkinDay);
        }
      }
      
      res.json({ 
        hasCheckedInThisWeek: hasCheckedIn,
        currentWeek,
        availability: {
          canCheckin: availability.available && !hasCheckedIn,
          message: hasCheckedIn ? "Вы уже прошли чекин на этой неделе" : availability.message,
        }
      });
    } catch (error) {
      console.error("Telegram checkin status error:", error);
      res.status(500).json({ message: "Failed to get checkin status" });
    }
  });

  // Register new user through Telegram bot
  app.post("/api/telegram/register", async (req, res) => {
    try {
      const { telegramId, inviteCode, email, password, firstName, lastName } = telegramRegistrationSchema.parse(req.body);
      
      // Check if email already exists
      const existingUserByEmail = await storage.getUserByEmail(email);
      if (existingUserByEmail) {
        return res.status(400).json({ message: "Email уже зарегистрирован" });
      }
      
      // Check if telegram ID is already linked to another account
      const existingUserByTelegram = await storage.getUserByTelegramId(telegramId);
      if (existingUserByTelegram) {
        return res.status(400).json({ message: "Этот Telegram аккаунт уже привязан к другому пользователю" });
      }
      
      // Validate invite code
      const department = await storage.getDepartmentByInviteCode(inviteCode);
      if (!department) {
        return res.status(400).json({ message: "Инвайт-код не найден. Пожалуйста, проверьте его или обратитесь к вашему HR" });
      }
      
      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);
      
      // Create employee user with telegram ID
      const user = await storage.createUser({
        email,
        passwordHash,
        firstName,
        lastName,
        role: "user",
        companyId: department.companyId,
        departmentId: department.id,
        telegramId,
      });
      
      res.status(201).json({
        success: true,
        message: "Регистрация успешна!",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Telegram registration error:", error);
      res.status(500).json({ message: "Ошибка регистрации" });
    }
  });

  // ==================== PLATFORM (SUPER ADMIN) ROUTES ====================
  
  // Platform dashboard - overview stats
  app.get("/api/platform/dashboard", requireSuperAdmin, async (req, res) => {
    try {
      const stats = await storage.getPlatformStats();
      const companies = await storage.getAllCompaniesWithStats();
      
      // Sort companies by user count (top 5)
      const topCompanies = companies
        .sort((a, b) => b.userCount - a.userCount)
        .slice(0, 5);
      
      res.json({
        stats,
        topCompanies,
      });
    } catch (error) {
      console.error("Platform dashboard error:", error);
      res.status(500).json({ message: "Failed to load platform dashboard" });
    }
  });

  // Get all companies with stats
  app.get("/api/platform/companies", requireSuperAdmin, async (req, res) => {
    try {
      const companies = await storage.getAllCompaniesWithStats();
      res.json(companies);
    } catch (error) {
      console.error("Get companies error:", error);
      res.status(500).json({ message: "Failed to load companies" });
    }
  });

  // Get specific company details
  app.get("/api/platform/companies/:id", requireSuperAdmin, async (req, res) => {
    try {
      const companyDetails = await storage.getCompanyFullDetails(req.params.id);
      if (!companyDetails) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(companyDetails);
    } catch (error) {
      console.error("Get company details error:", error);
      res.status(500).json({ message: "Failed to load company details" });
    }
  });

  // TEMPORARY PUBLIC ENDPOINTS FOR TIPS (NO AUTH)
  // Get all tips - PUBLIC ACCESS
  app.get("/api/public/tips", async (req, res) => {
    try {
      const tips = await storage.getAllTips();
      res.json(tips);
    } catch (error) {
      console.error("Get tips error:", error);
      res.status(500).json({ message: "Failed to load tips" });
    }
  });

  // Update tip content - PUBLIC ACCESS
  app.patch("/api/public/tips/:id", async (req, res) => {
    try {
      const { content, type } = req.body;
      
      if (!content || !type) {
        return res.status(400).json({ message: "Content and type are required" });
      }
      
      if (type !== 'targeted' && type !== 'general') {
        return res.status(400).json({ message: "Type must be 'targeted' or 'general'" });
      }
      
      const tip = await storage.updateTip(req.params.id, content, type);
      if (!tip) {
        return res.status(404).json({ message: "Tip not found" });
      }
      
      res.json(tip);
    } catch (error) {
      console.error("Update tip error:", error);
      res.status(500).json({ message: "Failed to update tip" });
    }
  });

  // Toggle tip active status - PUBLIC ACCESS
  app.patch("/api/public/tips/:id/toggle", async (req, res) => {
    try {
      const { type } = req.body;
      
      if (!type || (type !== 'targeted' && type !== 'general')) {
        return res.status(400).json({ message: "Valid type is required" });
      }
      
      const tip = await storage.toggleTipActive(req.params.id, type);
      if (!tip) {
        return res.status(404).json({ message: "Tip not found" });
      }
      
      res.json(tip);
    } catch (error) {
      console.error("Toggle tip error:", error);
      res.status(500).json({ message: "Failed to toggle tip" });
    }
  });

  // Create new tip - PUBLIC ACCESS
  app.post("/api/public/tips", async (req, res) => {
    try {
      const { type, ...tipData } = req.body;
      
      if (!type || (type !== 'targeted' && type !== 'general')) {
        return res.status(400).json({ message: "Valid type ('targeted' or 'general') is required" });
      }
      
      if (type === 'targeted') {
        const validatedTip = insertTargetedTipSchema.parse(tipData);
        const tip = await storage.createTargetedTip(validatedTip);
        res.status(201).json({ ...tip, type: 'targeted' });
      } else {
        const validatedTip = insertGeneralTipSchema.parse(tipData);
        const tip = await storage.createGeneralTip(validatedTip);
        res.status(201).json({ ...tip, type: 'general' });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid tip data",
          errors: error.errors 
        });
      }
      console.error("Create tip error:", error);
      res.status(500).json({ message: "Failed to create tip" });
    }
  });

  // Delete tip - PUBLIC ACCESS
  app.delete("/api/public/tips/:id", async (req, res) => {
    try {
      const { type } = req.body;
      
      if (!type || (type !== 'targeted' && type !== 'general')) {
        return res.status(400).json({ message: "Valid type is required" });
      }
      
      const deleted = await storage.deleteTip(req.params.id, type);
      if (!deleted) {
        return res.status(404).json({ message: "Tip not found" });
      }
      
      res.json({ message: "Tip deleted successfully" });
    } catch (error) {
      console.error("Delete tip error:", error);
      res.status(500).json({ message: "Failed to delete tip" });
    }
  });

  // Get all tips (targeted + general)
  app.get("/api/platform/tips", requireSuperAdmin, async (req, res) => {
    try {
      const tips = await storage.getAllTips();
      res.json(tips);
    } catch (error) {
      console.error("Get tips error:", error);
      res.status(500).json({ message: "Failed to load tips" });
    }
  });

  // Update tip content
  app.patch("/api/platform/tips/:id", requireSuperAdmin, async (req, res) => {
    try {
      const { content, type } = req.body;
      
      if (!content || !type) {
        return res.status(400).json({ message: "Content and type are required" });
      }
      
      if (type !== 'targeted' && type !== 'general') {
        return res.status(400).json({ message: "Type must be 'targeted' or 'general'" });
      }
      
      const tip = await storage.updateTip(req.params.id, content, type);
      if (!tip) {
        return res.status(404).json({ message: "Tip not found" });
      }
      
      res.json(tip);
    } catch (error) {
      console.error("Update tip error:", error);
      res.status(500).json({ message: "Failed to update tip" });
    }
  });

  // Toggle tip active status
  app.patch("/api/platform/tips/:id/toggle", requireSuperAdmin, async (req, res) => {
    try {
      const { type } = req.body;
      
      if (!type || (type !== 'targeted' && type !== 'general')) {
        return res.status(400).json({ message: "Valid type is required" });
      }
      
      const tip = await storage.toggleTipActive(req.params.id, type);
      if (!tip) {
        return res.status(404).json({ message: "Tip not found" });
      }
      
      res.json(tip);
    } catch (error) {
      console.error("Toggle tip error:", error);
      res.status(500).json({ message: "Failed to toggle tip" });
    }
  });

  // Create new tip
  app.post("/api/platform/tips", requireSuperAdmin, async (req, res) => {
    try {
      const { type, ...tipData } = req.body;
      
      if (!type || (type !== 'targeted' && type !== 'general')) {
        return res.status(400).json({ message: "Valid type ('targeted' or 'general') is required" });
      }
      
      if (type === 'targeted') {
        const validatedTip = insertTargetedTipSchema.parse(tipData);
        const tip = await storage.createTargetedTip(validatedTip);
        res.status(201).json({ ...tip, type: 'targeted' });
      } else {
        const validatedTip = insertGeneralTipSchema.parse(tipData);
        const tip = await storage.createGeneralTip(validatedTip);
        res.status(201).json({ ...tip, type: 'general' });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid tip data",
          errors: error.errors 
        });
      }
      console.error("Create tip error:", error);
      res.status(500).json({ message: "Failed to create tip" });
    }
  });

  // Delete tip
  app.delete("/api/platform/tips/:id", requireSuperAdmin, async (req, res) => {
    try {
      const { type } = req.body;
      
      if (!type || (type !== 'targeted' && type !== 'general')) {
        return res.status(400).json({ message: "Valid type is required" });
      }
      
      const deleted = await storage.deleteTip(req.params.id, type);
      if (!deleted) {
        return res.status(404).json({ message: "Tip not found" });
      }
      
      res.json({ message: "Tip deleted successfully" });
    } catch (error) {
      console.error("Delete tip error:", error);
      res.status(500).json({ message: "Failed to delete tip" });
    }
  });

  // Get all platform settings
  app.get("/api/platform/settings", requireSuperAdmin, async (req, res) => {
    try {
      const settings = await storage.getAllSettings();
      res.json(settings);
    } catch (error) {
      console.error("Get settings error:", error);
      res.status(500).json({ message: "Failed to load settings" });
    }
  });

  // Update platform settings (bulk update)
  app.put("/api/platform/settings", requireSuperAdmin, async (req, res) => {
    try {
      const updates = req.body;
      
      if (!Array.isArray(updates)) {
        return res.status(400).json({ message: "Updates must be an array" });
      }
      
      // Validate each update with Zod
      const validatedUpdates = [];
      for (const update of updates) {
        try {
          const validated = platformSettingUpdateSchema.parse(update);
          validatedUpdates.push(validated);
        } catch (error) {
          if (error instanceof z.ZodError) {
            return res.status(400).json({ 
              message: "Invalid update format",
              errors: error.errors 
            });
          }
          throw error;
        }
      }
      
      const results = [];
      for (const update of validatedUpdates) {
        const existing = await storage.getSettingByKey(update.key);
        if (existing) {
          const updated = await storage.upsertSetting(
            update.key,
            update.value,
            existing.type,
            existing.description ?? undefined
          );
          results.push(updated);
        }
      }
      
      res.json(results);
    } catch (error) {
      console.error("Update settings error:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  // Initialize default settings
  app.post("/api/platform/settings/initialize", requireSuperAdmin, async (req, res) => {
    try {
      await storage.initializeDefaultSettings();
      const settings = await storage.getAllSettings();
      res.json({ message: "Default settings initialized", settings });
    } catch (error) {
      console.error("Initialize settings error:", error);
      res.status(500).json({ message: "Failed to initialize settings" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
