import {
  companies,
  departments,
  users,
  checkinResponses,
  anonymousFeedback,
  userPreferences,
  passwordResetTokens,
  telegramLinkCodes,
  targetedTips,
  generalTips,
  userTipsHistory,
  feedbacks,
  helpRequests,
  platformSettings,
  type User,
  type Company,
  type Department,
  type CheckinResponse,
  type AnonymousFeedback,
  type UserPreferences,
  type PasswordResetToken,
  type TelegramLinkCode,
  type InsertTelegramLinkCode,
  type TargetedTip,
  type GeneralTip,
  type UserTipsHistory,
  type Feedback,
  type WeeklyTips,
  type Metric,
  type InsertUser,
  type InsertCompany,
  type InsertDepartment,
  type InsertCheckinResponse,
  type InsertAnonymousFeedback,
  type InsertTargetedTip,
  type InsertGeneralTip,
  type InsertUserTipsHistory,
  type InsertFeedback,
  type FeedbackStatus,
  type HelpRequest,
  type InsertHelpRequest,
  type HelpRequestWithUser,
  type HelpRequestStatus,
  type PlatformSetting,
  type InsertPlatformSetting,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, count, avg, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserWithDetails(id: string): Promise<any>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;

  // Company operations
  createCompany(company: InsertCompany): Promise<Company>;
  getCompanyById(id: string): Promise<Company | undefined>;

  // Department operations
  createDepartment(department: InsertDepartment): Promise<Department>;
  getDepartmentById(id: string): Promise<Department | undefined>;
  getDepartmentByInviteCode(inviteCode: string): Promise<Department | undefined>;
  getDepartmentsByCompanyId(companyId: string): Promise<Department[]>;
  updateDepartment(id: string, updates: Partial<Department>): Promise<Department | undefined>;

  // Checkin operations
  createCheckinResponse(response: InsertCheckinResponse): Promise<CheckinResponse>;
  getUserCheckinResponses(userId: string): Promise<CheckinResponse[]>;
  getLatestCheckinByUser(userId: string): Promise<CheckinResponse | undefined>;
  hasUserCheckedInThisWeek(userId: string, weekYear: string): Promise<boolean>;

  // Anonymous feedback operations
  createAnonymousFeedback(feedback: InsertAnonymousFeedback): Promise<AnonymousFeedback>;
  getDepartmentFeedback(departmentId: string, limit?: number): Promise<AnonymousFeedback[]>;
  getDepartmentStats(departmentId: string, periodDays?: number): Promise<any>;
  getDepartmentResponseDistribution(departmentId: string, periodDays?: number): Promise<any>;
  hasEnoughAnonymousData(departmentId: string): Promise<boolean>;
  getDepartmentWeeklyTrends(departmentId: string, periodDays?: number): Promise<{
    hasEnoughData: boolean;
    lifetimeResponses: number;
    trends: any[];
    periodDays?: number;
  }>;

  // Password reset operations
  createPasswordResetToken(userId: string): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markTokenAsUsed(tokenId: string): Promise<void>;

  // User preferences
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  createOrUpdateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences>;

  // Analytics
  getCompanyEmployeeCount(companyId: string): Promise<number>;
  getDepartmentEmployeeCount(departmentId: string): Promise<number>;
  getBulkDepartmentEmployeeCounts(departmentIds: string[]): Promise<{[departmentId: string]: number}>;
  getCompanyParticipationRate(companyId: string, weekYear: string): Promise<number>;

  // Tips operations
  createTargetedTip(tip: InsertTargetedTip): Promise<TargetedTip>;
  createGeneralTip(tip: InsertGeneralTip): Promise<GeneralTip>;
  getRandomTargetedTip(metric: Metric, excludeIds: string[]): Promise<TargetedTip | undefined>;
  getRandomGeneralTip(excludeIds: string[]): Promise<GeneralTip | undefined>;
  getTwoRandomGeneralTips(excludeIds: string[]): Promise<GeneralTip[]>;
  getUserRecentTips(userId: string, since: Date): Promise<UserTipsHistory[]>;
  saveUserTipsHistory(histories: InsertUserTipsHistory[]): Promise<UserTipsHistory[]>;
  getWeeklyTipsForUser(userId: string, weekYear: string): Promise<WeeklyTips | undefined>;

  // Feedback operations
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  getFeedbacksByDepartment(departmentId: string, filters?: {
    category?: string;
    status?: FeedbackStatus;
    limit?: number;
    offset?: number;
  }): Promise<Feedback[]>;
  getFeedbacksByCompany(companyId: string, filters?: {
    departmentId?: string;
    category?: string;
    status?: FeedbackStatus;
    limit?: number;
    offset?: number;
  }): Promise<Feedback[]>;
  updateFeedbackStatus(id: string, status: FeedbackStatus, companyId: string): Promise<Feedback | undefined>;
  incrementFeedbackReaction(id: string, reactionType: 'likes' | 'hearts', departmentId: string): Promise<Feedback | undefined>;
  getFeedbackStats(departmentId: string): Promise<{
    total: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
  }>;

  // Check-in streak operations
  getUserCheckinStreak(userId: string): Promise<import("@shared/schema").CheckinStreakStats>;

  // Help request operations
  createHelpRequest(request: InsertHelpRequest): Promise<HelpRequest>;
  getHelpRequestById(id: string): Promise<HelpRequest | undefined>;
  getUserActiveHelpRequest(userId: string): Promise<HelpRequest | undefined>;
  getUserRecentHelpRequests(userId: string, days: number): Promise<HelpRequest[]>;
  revokeHelpRequest(id: string, userId: string): Promise<HelpRequest | undefined>;
  updateHelpRequest(id: string, updates: Partial<HelpRequest>): Promise<HelpRequest | undefined>;
  getCompanyHelpRequests(companyId: string, filters?: {
    status?: HelpRequestStatus;
    departmentId?: string;
  }): Promise<HelpRequestWithUser[]>;

  // Telegram link operations
  createTelegramLinkCode(linkCode: InsertTelegramLinkCode): Promise<TelegramLinkCode>;
  getTelegramLinkCodeByCode(code: string): Promise<TelegramLinkCode | undefined>;
  getActiveTelegramLinkCodeByUserId(userId: string): Promise<TelegramLinkCode | undefined>;
  markTelegramLinkCodeAsUsed(id: string): Promise<void>;
  linkTelegramToUser(userId: string, telegramId: string): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  unlinkTelegramFromUser(userId: string): Promise<User | undefined>;

  // Platform operations (super admin)
  getPlatformStats(): Promise<{
    totalCompanies: number;
    totalUsers: number;
    totalDepartments: number;
    totalCheckins: number;
    totalHelpRequests: number;
    totalFeedbacks: number;
  }>;
  getAllCompaniesWithStats(): Promise<Array<Company & {
    userCount: number;
    departmentCount: number;
    checkinCount: number;
    lastActivity?: Date;
  }>>;
  getCompanyFullDetails(companyId: string): Promise<{
    company: Company;
    departments: Array<Department & { userCount: number }>;
    totalUsers: number;
    totalCheckins: number;
    totalHelpRequests: number;
    totalFeedbacks: number;
  } | undefined>;
  getAllTips(): Promise<Array<TargetedTip | GeneralTip>>;
  updateTip(id: string, content: string, type: 'targeted' | 'general'): Promise<TargetedTip | GeneralTip | undefined>;
  toggleTipActive(id: string, type: 'targeted' | 'general'): Promise<TargetedTip | GeneralTip | undefined>;
  deleteTip(id: string, type: 'targeted' | 'general'): Promise<boolean>;
  
  // Platform settings operations
  getAllSettings(): Promise<PlatformSetting[]>;
  getSettingByKey(key: string): Promise<PlatformSetting | undefined>;
  upsertSetting(key: string, value: any, type: string, description?: string): Promise<PlatformSetting>;
  initializeDefaultSettings(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(sql`LOWER(${users.email}) = LOWER(${email})`)
      .limit(1);
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [createdUser] = await db
      .insert(users)
      .values(user)
      .returning();
    return createdUser;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async getUserWithDetails(id: string): Promise<any> {
    const [result] = await db
      .select({
        // User fields
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        companyId: users.companyId,
        departmentId: users.departmentId,
        onboardingCompleted: users.onboardingCompleted,
        isActive: users.isActive,
        lastCheckinAt: users.lastCheckinAt,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        // Company fields
        companyName: companies.name,
        // Department fields
        departmentName: departments.name,
      })
      .from(users)
      .leftJoin(companies, eq(users.companyId, companies.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, id))
      .limit(1);
    
    if (!result) return undefined;
    
    return {
      id: result.id,
      email: result.email,
      firstName: result.firstName,
      lastName: result.lastName,
      role: result.role,
      companyId: result.companyId,
      departmentId: result.departmentId,
      onboardingCompleted: result.onboardingCompleted,
      isActive: result.isActive,
      lastCheckinAt: result.lastCheckinAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      company: result.companyName ? { name: result.companyName } : null,
      department: result.departmentName ? { name: result.departmentName } : null,
    };
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    const [createdCompany] = await db
      .insert(companies)
      .values(company)
      .returning();
    return createdCompany;
  }

  async getCompanyById(id: string): Promise<Company | undefined> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, id))
      .limit(1);
    return company;
  }

  async createDepartment(department: InsertDepartment): Promise<Department> {
    const [createdDepartment] = await db
      .insert(departments)
      .values(department)
      .returning();
    return createdDepartment;
  }

  async getDepartmentById(id: string): Promise<Department | undefined> {
    const [department] = await db
      .select()
      .from(departments)
      .where(eq(departments.id, id))
      .limit(1);
    return department;
  }

  async getDepartmentByInviteCode(inviteCode: string): Promise<Department | undefined> {
    const [department] = await db
      .select()
      .from(departments)
      .where(and(
        eq(departments.inviteCode, inviteCode),
        eq(departments.isActive, true)
      ))
      .limit(1);
    return department;
  }

  async getDepartmentsByCompanyId(companyId: string): Promise<Department[]> {
    return await db
      .select()
      .from(departments)
      .where(and(
        eq(departments.companyId, companyId),
        eq(departments.isActive, true)
      ))
      .orderBy(departments.name);
  }

  async updateDepartment(id: string, updates: Partial<Department>): Promise<Department | undefined> {
    const [updatedDepartment] = await db
      .update(departments)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(departments.id, id))
      .returning();
    return updatedDepartment;
  }

  async createCheckinResponse(response: InsertCheckinResponse): Promise<CheckinResponse> {
    const [createdResponse] = await db
      .insert(checkinResponses)
      .values(response)
      .returning();
    return createdResponse;
  }

  async getUserCheckinResponses(userId: string): Promise<CheckinResponse[]> {
    return await db
      .select()
      .from(checkinResponses)
      .where(eq(checkinResponses.userId, userId))
      .orderBy(desc(checkinResponses.createdAt));
  }

  async getLatestCheckinByUser(userId: string): Promise<CheckinResponse | undefined> {
    const [response] = await db
      .select()
      .from(checkinResponses)
      .where(eq(checkinResponses.userId, userId))
      .orderBy(desc(checkinResponses.createdAt))
      .limit(1);
    return response;
  }

  async hasUserCheckedInThisWeek(userId: string, weekYear: string): Promise<boolean> {
    const [result] = await db
      .select({ count: count() })
      .from(checkinResponses)
      .where(and(
        eq(checkinResponses.userId, userId),
        eq(checkinResponses.weekYear, weekYear)
      ));
    return result.count > 0;
  }

  async getUserCheckinStreak(userId: string): Promise<import("@shared/schema").CheckinStreakStats> {
    const { STREAK_BADGES } = await import("@shared/schema");
    
    // Get all check-ins for user, ordered by week
    const checkins = await db
      .select()
      .from(checkinResponses)
      .where(eq(checkinResponses.userId, userId))
      .orderBy(desc(checkinResponses.weekYear));

    const totalCheckins = checkins.length;
    
    if (totalCheckins === 0) {
      return {
        currentStreak: 0,
        longestStreak: 0,
        totalCheckins: 0,
        currentBadge: null,
        nextBadge: "BRONZE",
        weeksToNextBadge: 4,
        recentWeeks: this.getRecentWeeks(12, []),
      };
    }

    // Calculate current streak
    const currentStreak = this.calculateCurrentStreak(checkins);
    
    // Calculate longest streak ever
    const longestStreak = this.calculateLongestStreak(checkins);
    
    // Determine badges
    const currentBadge = this.getCurrentBadge(currentStreak);
    const nextBadge = this.getNextBadge(currentStreak);
    const weeksToNextBadge = nextBadge 
      ? STREAK_BADGES[nextBadge].weeks - currentStreak
      : 0;

    // Get recent 12 weeks status
    const recentWeeks = this.getRecentWeeks(12, checkins);

    return {
      currentStreak,
      longestStreak,
      totalCheckins,
      currentBadge,
      nextBadge,
      weeksToNextBadge,
      recentWeeks,
    };
  }

  private calculateCurrentStreak(checkins: CheckinResponse[]): number {
    if (checkins.length === 0) return 0;

    // Start from the most recent check-in, not the current week
    // This allows streak to persist between check-ins
    let streak = 1; // First check-in counts
    let expectedPreviousWeek = this.getPreviousWeekYear(checkins[0].weekYear);

    for (let i = 1; i < checkins.length; i++) {
      if (checkins[i].weekYear === expectedPreviousWeek) {
        streak++;
        expectedPreviousWeek = this.getPreviousWeekYear(expectedPreviousWeek);
      } else {
        // Gap found - streak broken
        break;
      }
    }

    return streak;
  }

  private calculateLongestStreak(checkins: CheckinResponse[]): number {
    if (checkins.length === 0) return 0;

    let longestStreak = 0;
    let currentStreak = 1;
    let previousWeek = checkins[0].weekYear;

    for (let i = 1; i < checkins.length; i++) {
      const expectedPrevious = this.getPreviousWeekYear(previousWeek);
      
      if (checkins[i].weekYear === expectedPrevious) {
        currentStreak++;
      } else {
        longestStreak = Math.max(longestStreak, currentStreak);
        currentStreak = 1;
      }
      
      previousWeek = checkins[i].weekYear;
    }

    return Math.max(longestStreak, currentStreak);
  }

  private getCurrentBadge(streak: number): import("@shared/schema").StreakBadge | null {
    if (streak >= 52) return "DIAMOND";
    if (streak >= 26) return "GOLD";
    if (streak >= 12) return "SILVER";
    if (streak >= 4) return "BRONZE";
    return null;
  }

  private getNextBadge(streak: number): import("@shared/schema").StreakBadge | null {
    if (streak >= 52) return null;
    if (streak >= 26) return "DIAMOND";
    if (streak >= 12) return "GOLD";
    if (streak >= 4) return "SILVER";
    return "BRONZE";
  }

  private getRecentWeeks(count: number, checkins: CheckinResponse[]): { weekYear: string; hasCheckin: boolean }[] {
    const weeks: { weekYear: string; hasCheckin: boolean }[] = [];
    const checkinWeeks = new Set(checkins.map(c => c.weekYear));
    let currentWeek = this.getCurrentWeekYear();

    for (let i = 0; i < count; i++) {
      weeks.push({
        weekYear: currentWeek,
        hasCheckin: checkinWeeks.has(currentWeek),
      });
      currentWeek = this.getPreviousWeekYear(currentWeek);
    }

    return weeks;
  }

  private getCurrentWeekYear(): string {
    const now = new Date();
    return this.getWeekYear(now);
  }

  private getWeekYear(date: Date): string {
    const year = date.getFullYear();
    const startOfYear = new Date(year, 0, 1);
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    return `${year}-W${String(weekNumber).padStart(2, '0')}`;
  }

  private getPreviousWeekYear(weekYear: string): string {
    const [year, week] = weekYear.split('-W').map(Number);
    
    if (week === 1) {
      // Go to last week of previous year (approximately week 52)
      return `${year - 1}-W52`;
    }
    
    return `${year}-W${String(week - 1).padStart(2, '0')}`;
  }

  private isWeekBefore(weekYear1: string, weekYear2: string): boolean {
    const [year1, week1] = weekYear1.split('-W').map(Number);
    const [year2, week2] = weekYear2.split('-W').map(Number);
    
    if (year1 < year2) return true;
    if (year1 > year2) return false;
    return week1 < week2;
  }

  async createAnonymousFeedback(feedback: InsertAnonymousFeedback): Promise<AnonymousFeedback> {
    const [createdFeedback] = await db
      .insert(anonymousFeedback)
      .values(feedback)
      .returning();
    return createdFeedback;
  }

  async getDepartmentFeedback(departmentId: string, limit = 100): Promise<AnonymousFeedback[]> {
    return await db
      .select()
      .from(anonymousFeedback)
      .where(eq(anonymousFeedback.departmentId, departmentId))
      .orderBy(desc(anonymousFeedback.createdAt))
      .limit(limit);
  }

  async getDepartmentStats(departmentId: string, periodDays?: number): Promise<any> {
    // First check if department has enough data for anonymity (5+ responses ever)
    const hasEnoughData = await this.hasEnoughAnonymousData(departmentId);
    if (!hasEnoughData) {
      // Return empty stats if not enough data for anonymity
      return {
        count: 0,
        avgClarity: null,
        avgRecognition: null,
        avgMeaning: null,
        avgControl: null,
        avgEnergy: null,
        avgTeamCohesion: null,
        avgLifeBalance: null,
        avgPsychologicalSafety: null,
      };
    }
    
    let whereConditions = eq(anonymousFeedback.departmentId, departmentId);
    
    if (periodDays) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - periodDays);
      whereConditions = and(
        eq(anonymousFeedback.departmentId, departmentId),
        sql`${anonymousFeedback.createdAt} >= ${cutoffDate.toISOString()}`
      )!;
    }
    
    const [stats] = await db
      .select({
        count: count(),
        avgClarity: avg(anonymousFeedback.clarity),
        avgRecognition: avg(anonymousFeedback.recognition),
        avgMeaning: avg(anonymousFeedback.meaning),
        avgControl: avg(anonymousFeedback.control),
        avgEnergy: avg(anonymousFeedback.energy),
        avgTeamCohesion: avg(anonymousFeedback.teamCohesion),
        avgLifeBalance: avg(anonymousFeedback.lifeBalance),
        avgPsychologicalSafety: avg(anonymousFeedback.psychologicalSafety),
      })
      .from(anonymousFeedback)
      .where(whereConditions);
    
    // Check if the period-specific data also meets the minimum threshold
    // This is important for anonymity - we need at least 5 responses in the period
    const countNum = Number(stats.count) || 0;
    if (countNum < 5) {
      return {
        count: 0,
        avgClarity: null,
        avgRecognition: null,
        avgMeaning: null,
        avgControl: null,
        avgEnergy: null,
        avgTeamCohesion: null,
        avgLifeBalance: null,
        avgPsychologicalSafety: null,
      };
    }
    
    return stats;
  }

  async getDepartmentResponseDistribution(departmentId: string, periodDays?: number): Promise<any> {
    // First check if department has enough data for anonymity (5+ responses ever)
    const hasEnoughData = await this.hasEnoughAnonymousData(departmentId);
    if (!hasEnoughData) {
      // Return empty distribution if not enough data for anonymity
      return {
        clarity: {},
        recognition: {},
        meaning: {},
        control: {},
        energy: {},
        teamCohesion: {},
        lifeBalance: {},
        psychologicalSafety: {},
        totalResponses: 0,
      };
    }
    
    // Build WHERE conditions with optional period filter
    let whereConditions = eq(anonymousFeedback.departmentId, departmentId);
    
    if (periodDays) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - periodDays);
      whereConditions = and(
        eq(anonymousFeedback.departmentId, departmentId),
        sql`${anonymousFeedback.createdAt} >= ${cutoffDate.toISOString()}`
      )!;
    }
    
    // Get total count first to calculate percentages
    const [totalCount] = await db
      .select({ count: count() })
      .from(anonymousFeedback)
      .where(whereConditions);

    // Check if the period-specific data meets the minimum threshold for anonymity
    const countNum = Number(totalCount.count) || 0;
    if (countNum < 5) {
      return {
        clarity: {},
        recognition: {},
        meaning: {},
        control: {},
        energy: {},
        teamCohesion: {},
        lifeBalance: {},
        psychologicalSafety: {},
        totalResponses: 0,
      };
    }

    // Get distribution for each factor (1-5 scale factors)
    const clarityDist = await db
      .select({ value: anonymousFeedback.clarity, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.clarity);

    const recognitionDist = await db
      .select({ value: anonymousFeedback.recognition, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.recognition);

    const meaningDist = await db
      .select({ value: anonymousFeedback.meaning, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.meaning);

    const controlDist = await db
      .select({ value: anonymousFeedback.control, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.control);

    // Energy has different scale (-100 to +100), group by ranges for visualization
    const energyDist = await db
      .select({ value: anonymousFeedback.energy, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.energy);

    // New metrics distributions
    const teamCohesionDist = await db
      .select({ value: anonymousFeedback.teamCohesion, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.teamCohesion);

    const lifeBalanceDist = await db
      .select({ value: anonymousFeedback.lifeBalance, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.lifeBalance);

    const psychologicalSafetyDist = await db
      .select({ value: anonymousFeedback.psychologicalSafety, count: count() })
      .from(anonymousFeedback)
      .where(whereConditions)
      .groupBy(anonymousFeedback.psychologicalSafety);

    // Convert arrays to distribution objects with percentages
    const createDistribution = (distArray: any[]) => {
      const dist: any = {};
      for (let i = 1; i <= 5; i++) {
        const found = distArray.find(d => d.value === i);
        const count = found ? found.count : 0;
        dist[i] = {
          count,
          percentage: Math.round((count / totalCount.count) * 100),
        };
      }
      return dist;
    };

    // For energy, create meaningful ranges
    const createEnergyDistribution = (distArray: any[]) => {
      const ranges = [
        { label: "Сильно истощает (-100 до -50)", min: -100, max: -50 },
        { label: "Умеренно истощает (-49 до -10)", min: -49, max: -10 },
        { label: "Нейтрально (-9 до +9)", min: -9, max: 9 },
        { label: "Умеренно заряжает (+10 до +49)", min: 10, max: 49 },
        { label: "Сильно заряжает (+50 до +100)", min: 50, max: 100 },
      ];

      const dist: any = {};
      ranges.forEach((range, index) => {
        const count = distArray
          .filter(d => d.value >= range.min && d.value <= range.max)
          .reduce((sum, d) => sum + d.count, 0);
        
        dist[index + 1] = {
          label: range.label,
          count,
          percentage: Math.round((count / totalCount.count) * 100),
        };
      });

      return dist;
    };

    return {
      clarity: createDistribution(clarityDist),
      recognition: createDistribution(recognitionDist),
      meaning: createDistribution(meaningDist),
      control: createDistribution(controlDist),
      energy: createEnergyDistribution(energyDist),
      teamCohesion: createDistribution(teamCohesionDist),
      lifeBalance: createDistribution(lifeBalanceDist),
      psychologicalSafety: createDistribution(psychologicalSafetyDist),
      totalResponses: totalCount.count,
    };
  }

  async hasEnoughAnonymousData(departmentId: string): Promise<boolean> {
    // Check if department has at least 5 anonymous feedback entries (ever)
    // This is the minimum threshold for anonymity protection
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(anonymousFeedback)
      .where(eq(anonymousFeedback.departmentId, departmentId));
    
    return (result?.count || 0) >= 5;
  }

  async getDepartmentWeeklyTrends(departmentId: string, periodDays?: number): Promise<{
    hasEnoughData: boolean;
    lifetimeResponses: number;
    trends: any[];
    periodDays?: number;
  }> {
    // Get total lifetime responses for this department
    const [lifetimeCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(anonymousFeedback)
      .where(eq(anonymousFeedback.departmentId, departmentId));
    
    const lifetimeResponses = lifetimeCount?.count || 0;
    const hasEnoughData = lifetimeResponses >= 5;
    
    // If not enough data for anonymity, return metadata with empty trends
    if (!hasEnoughData) {
      return {
        hasEnoughData: false,
        lifetimeResponses,
        trends: [],
        periodDays,
      };
    }
    
    // Build WHERE conditions with optional period filter
    let whereConditions = eq(anonymousFeedback.departmentId, departmentId);
    
    if (periodDays) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - periodDays);
      whereConditions = and(
        eq(anonymousFeedback.departmentId, departmentId),
        sql`${anonymousFeedback.createdAt} >= ${cutoffDate.toISOString()}`
      )!;
    }
    
    // Get all feedback for this department in the period
    const feedbackData = await db
      .select({
        weekYear: anonymousFeedback.weekYear,
        clarity: anonymousFeedback.clarity,
        recognition: anonymousFeedback.recognition,
        meaning: anonymousFeedback.meaning,
        control: anonymousFeedback.control,
        energy: anonymousFeedback.energy,
        teamCohesion: anonymousFeedback.teamCohesion,
        lifeBalance: anonymousFeedback.lifeBalance,
        psychologicalSafety: anonymousFeedback.psychologicalSafety,
      })
      .from(anonymousFeedback)
      .where(whereConditions)
      .orderBy(anonymousFeedback.weekYear);

    // Group by weekYear and calculate averages
    const weeklyDataMap = new Map<string, {
      weekYear: string;
      count: number;
      claritySum: number;
      recognitionSum: number;
      meaningSum: number;
      controlSum: number;
      energySum: number;
      teamCohesionSum: number;
      lifeBalanceSum: number;
      psychologicalSafetySum: number;
    }>();

    feedbackData.forEach(feedback => {
      const existing = weeklyDataMap.get(feedback.weekYear);
      if (existing) {
        existing.count++;
        existing.claritySum += feedback.clarity;
        existing.recognitionSum += feedback.recognition;
        existing.meaningSum += feedback.meaning;
        existing.controlSum += feedback.control;
        existing.energySum += feedback.energy;
        existing.teamCohesionSum += feedback.teamCohesion;
        existing.lifeBalanceSum += feedback.lifeBalance;
        existing.psychologicalSafetySum += feedback.psychologicalSafety;
      } else {
        weeklyDataMap.set(feedback.weekYear, {
          weekYear: feedback.weekYear,
          count: 1,
          claritySum: feedback.clarity,
          recognitionSum: feedback.recognition,
          meaningSum: feedback.meaning,
          controlSum: feedback.control,
          energySum: feedback.energy,
          teamCohesionSum: feedback.teamCohesion,
          lifeBalanceSum: feedback.lifeBalance,
          psychologicalSafetySum: feedback.psychologicalSafety,
        });
      }
    });

    // Convert to array with averages
    const weeklyTrends = Array.from(weeklyDataMap.values()).map(week => ({
      weekYear: week.weekYear,
      count: week.count,
      avgClarity: Number((week.claritySum / week.count).toFixed(2)),
      avgRecognition: Number((week.recognitionSum / week.count).toFixed(2)),
      avgMeaning: Number((week.meaningSum / week.count).toFixed(2)),
      avgControl: Number((week.controlSum / week.count).toFixed(2)),
      avgEnergy: Number((week.energySum / week.count).toFixed(0)),
      avgTeamCohesion: Number((week.teamCohesionSum / week.count).toFixed(2)),
      avgLifeBalance: Number((week.lifeBalanceSum / week.count).toFixed(2)),
      avgPsychologicalSafety: Number((week.psychologicalSafetySum / week.count).toFixed(2)),
    }));

    return {
      hasEnoughData: true,
      lifetimeResponses,
      trends: weeklyTrends,
      periodDays,
    };
  }

  async createPasswordResetToken(userId: string): Promise<PasswordResetToken> {
    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    const [createdToken] = await db
      .insert(passwordResetTokens)
      .values({
        token,
        userId,
        expiresAt,
      })
      .returning();
    return createdToken;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(and(
        eq(passwordResetTokens.token, token),
        eq(passwordResetTokens.used, false)
      ))
      .limit(1);
    return resetToken;
  }

  async markTokenAsUsed(tokenId: string): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ used: true })
      .where(eq(passwordResetTokens.id, tokenId));
  }

  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [preferences] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);
    return preferences;
  }

  async createOrUpdateUserPreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    const existing = await this.getUserPreferences(userId);
    
    if (existing) {
      const [updated] = await db
        .update(userPreferences)
        .set({ ...preferences, updatedAt: new Date() })
        .where(eq(userPreferences.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userPreferences)
        .values({ userId, ...preferences })
        .returning();
      return created;
    }
  }

  async getCompanyEmployeeCount(companyId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(users)
      .where(and(
        eq(users.companyId, companyId),
        eq(users.isActive, true)
      ));
    return result.count;
  }

  async getDepartmentEmployeeCount(departmentId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(users)
      .where(and(
        eq(users.departmentId, departmentId),
        eq(users.isActive, true)
      ));
    return result.count;
  }

  async getCompanyParticipationRate(companyId: string, weekYear: string): Promise<number> {
    // Get total active employees
    const [totalEmployees] = await db
      .select({ count: count() })
      .from(users)
      .where(and(
        eq(users.companyId, companyId),
        eq(users.isActive, true),
        eq(users.role, "user")
      ));

    if (totalEmployees.count === 0) return 0;

    // Get employees who checked in this week
    const [participatedEmployees] = await db
      .select({ count: count() })
      .from(checkinResponses)
      .innerJoin(users, eq(users.id, checkinResponses.userId))
      .where(and(
        eq(users.companyId, companyId),
        eq(checkinResponses.weekYear, weekYear)
      ));

    return Math.round((participatedEmployees.count / totalEmployees.count) * 100);
  }

  async getBulkDepartmentEmployeeCounts(departmentIds: string[]): Promise<{[departmentId: string]: number}> {
    if (departmentIds.length === 0) return {};
    
    const results = await db
      .select({
        departmentId: users.departmentId,
        count: count()
      })
      .from(users)
      .where(and(
        inArray(users.departmentId, departmentIds),
        eq(users.isActive, true)
      ))
      .groupBy(users.departmentId);
    
    const counts: {[departmentId: string]: number} = {};
    for (const departmentId of departmentIds) {
      counts[departmentId] = 0;
    }
    
    for (const result of results) {
      if (result.departmentId) {
        counts[result.departmentId] = result.count;
      }
    }
    
    return counts;
  }

  // Tips operations
  async createTargetedTip(tip: InsertTargetedTip): Promise<TargetedTip> {
    const [created] = await db
      .insert(targetedTips)
      .values(tip)
      .returning();
    return created;
  }

  async createGeneralTip(tip: InsertGeneralTip): Promise<GeneralTip> {
    const [created] = await db
      .insert(generalTips)
      .values(tip)
      .returning();
    return created;
  }

  async getRandomTargetedTip(metric: Metric, excludeIds: string[]): Promise<TargetedTip | undefined> {
    const conditions = [
      eq(targetedTips.metric, metric),
      eq(targetedTips.isActive, true)
    ];

    if (excludeIds.length > 0) {
      conditions.push(sql`${targetedTips.id} NOT IN (${sql.join(excludeIds.map(id => sql`${id}`), sql`, `)})`);
    }

    const tips = await db
      .select()
      .from(targetedTips)
      .where(and(...conditions));
    
    if (tips.length === 0) return undefined;
    
    // Random selection
    const randomIndex = Math.floor(Math.random() * tips.length);
    return tips[randomIndex];
  }

  async getRandomGeneralTip(excludeIds: string[]): Promise<GeneralTip | undefined> {
    const conditions = [eq(generalTips.isActive, true)];

    if (excludeIds.length > 0) {
      conditions.push(sql`${generalTips.id} NOT IN (${sql.join(excludeIds.map(id => sql`${id}`), sql`, `)})`);
    }

    const tips = await db
      .select()
      .from(generalTips)
      .where(and(...conditions));
    
    if (tips.length === 0) return undefined;
    
    // Random selection
    const randomIndex = Math.floor(Math.random() * tips.length);
    return tips[randomIndex];
  }

  async getTwoRandomGeneralTips(excludeIds: string[]): Promise<GeneralTip[]> {
    const conditions = [eq(generalTips.isActive, true)];

    if (excludeIds.length > 0) {
      conditions.push(sql`${generalTips.id} NOT IN (${sql.join(excludeIds.map(id => sql`${id}`), sql`, `)})`);
    }

    const tips = await db
      .select()
      .from(generalTips)
      .where(and(...conditions));
    
    if (tips.length < 2) return tips; // Return what we have
    
    // Random selection of 2 different tips
    const shuffled = tips.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 2);
  }

  async getUserRecentTips(userId: string, since: Date): Promise<UserTipsHistory[]> {
    return await db
      .select()
      .from(userTipsHistory)
      .where(and(
        eq(userTipsHistory.userId, userId),
        sql`${userTipsHistory.shownAt} >= ${since.toISOString()}`
      ))
      .orderBy(desc(userTipsHistory.shownAt));
  }

  async saveUserTipsHistory(histories: InsertUserTipsHistory[]): Promise<UserTipsHistory[]> {
    return await db
      .insert(userTipsHistory)
      .values(histories)
      .returning();
  }

  async getWeeklyTipsForUser(userId: string, weekYear: string): Promise<WeeklyTips | undefined> {
    // Get the latest check-in for this user
    const latestResponse = await this.getLatestCheckinByUser(userId);
    if (!latestResponse) return undefined;

    // Only use 1-5 scale metrics for pain point detection (not energy)
    const metrics = {
      clarity: latestResponse.clarity,
      recognition: latestResponse.recognition,
      meaning: latestResponse.meaning,
      control: latestResponse.control,
      teamCohesion: latestResponse.teamCohesion,
      lifeBalance: latestResponse.lifeBalance,
      psychologicalSafety: latestResponse.psychologicalSafety,
    };

    const minValue = Math.min(...Object.values(metrics));
    
    // If all values are good (above 3.5), use only general tip
    const isAllGood = minValue > 3.5;
    
    // Get tips history to avoid repeats (last 90 days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const recentTips = await this.getUserRecentTips(userId, ninetyDaysAgo);
    const excludeIds = recentTips.map(t => t.tipId);

    if (isAllGood) {
      // All metrics are good - give only one general tip
      const generalTipResult = await this.getRandomGeneralTip(excludeIds);
      if (!generalTipResult) return undefined;

      // Save to history
      await this.saveUserTipsHistory([
        { userId, tipId: generalTipResult.id, tipType: "general", weekYear, metric: null }
      ]);

      return {
        generalTip: generalTipResult.content,
        metric: null,
        weekYear
        // no targetedTip field since it's optional
      };
    } else {
      // Find pain point metrics
      const painPointMetrics = Object.entries(metrics)
        .filter(([_, value]) => value === minValue)
        .map(([key, _]) => key as Metric);
      
      // Random selection if multiple pain points
      const selectedMetric = painPointMetrics[Math.floor(Math.random() * painPointMetrics.length)];

      // Get targeted tip for the pain point
      const targetedTipResult = await this.getRandomTargetedTip(selectedMetric, excludeIds);
      if (!targetedTipResult) return undefined;

      // Get general tip
      const generalTipResult = await this.getRandomGeneralTip([...excludeIds, targetedTipResult.id]);
      if (!generalTipResult) return undefined;

      // Save to history
      await this.saveUserTipsHistory([
        { userId, tipId: targetedTipResult.id, tipType: "targeted", weekYear, metric: selectedMetric },
        { userId, tipId: generalTipResult.id, tipType: "general", weekYear, metric: null }
      ]);

      return {
        targetedTip: targetedTipResult.content,
        generalTip: generalTipResult.content,
        metric: selectedMetric,
        weekYear
      };
    }
  }

  // Feedback operations
  async createFeedback(feedback: InsertFeedback): Promise<Feedback> {
    const [created] = await db
      .insert(feedbacks)
      .values(feedback)
      .returning();
    return created;
  }

  async getFeedbacksByDepartment(
    departmentId: string,
    filters: {
      category?: string;
      status?: FeedbackStatus;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<Feedback[]> {
    const { category, status, limit = 50, offset = 0 } = filters;
    
    let query = db
      .select()
      .from(feedbacks)
      .where(eq(feedbacks.departmentId, departmentId))
      .$dynamic();

    if (category) {
      query = query.where(eq(feedbacks.category, category));
    }
    if (status) {
      query = query.where(eq(feedbacks.status, status));
    }

    const results = await query
      .orderBy(desc(feedbacks.createdAt))
      .limit(limit)
      .offset(offset);

    return results;
  }

  async getFeedbacksByCompany(
    companyId: string,
    filters: {
      departmentId?: string;
      category?: string;
      status?: FeedbackStatus;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<Feedback[]> {
    const { departmentId, category, status, limit = 50, offset = 0 } = filters;
    
    const conditions = [eq(feedbacks.companyId, companyId)];
    
    if (departmentId) {
      conditions.push(eq(feedbacks.departmentId, departmentId));
    }
    if (category) {
      conditions.push(eq(feedbacks.category, category));
    }
    if (status) {
      conditions.push(eq(feedbacks.status, status));
    }

    const results = await db
      .select()
      .from(feedbacks)
      .where(and(...conditions))
      .orderBy(desc(feedbacks.createdAt))
      .limit(limit)
      .offset(offset);

    return results;
  }

  async updateFeedbackStatus(
    id: string, 
    status: FeedbackStatus, 
    companyId: string
  ): Promise<Feedback | undefined> {
    const [updated] = await db
      .update(feedbacks)
      .set({ status })
      .where(and(
        eq(feedbacks.id, id),
        eq(feedbacks.companyId, companyId)
      ))
      .returning();
    return updated;
  }

  async incrementFeedbackReaction(
    id: string,
    reactionType: 'likes' | 'hearts',
    departmentId: string
  ): Promise<Feedback | undefined> {
    const [updated] = await db
      .update(feedbacks)
      .set({
        [reactionType]: sql`${feedbacks[reactionType]} + 1`
      })
      .where(and(
        eq(feedbacks.id, id),
        eq(feedbacks.departmentId, departmentId)
      ))
      .returning();
    return updated;
  }

  async getFeedbackStats(departmentId: string): Promise<{
    total: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
  }> {
    const allFeedbacks = await db
      .select()
      .from(feedbacks)
      .where(eq(feedbacks.departmentId, departmentId));

    const byCategory: Record<string, number> = {};
    const byStatus: Record<string, number> = {};

    allFeedbacks.forEach(feedback => {
      byCategory[feedback.category] = (byCategory[feedback.category] || 0) + 1;
      byStatus[feedback.status] = (byStatus[feedback.status] || 0) + 1;
    });

    return {
      total: allFeedbacks.length,
      byCategory,
      byStatus,
    };
  }

  // Help request operations
  async createHelpRequest(request: InsertHelpRequest): Promise<HelpRequest> {
    const [created] = await db
      .insert(helpRequests)
      .values(request)
      .returning();
    return created;
  }

  async getHelpRequestById(id: string): Promise<HelpRequest | undefined> {
    const [request] = await db
      .select()
      .from(helpRequests)
      .where(eq(helpRequests.id, id))
      .limit(1);
    return request;
  }

  async getUserActiveHelpRequest(userId: string): Promise<HelpRequest | undefined> {
    const [request] = await db
      .select()
      .from(helpRequests)
      .where(and(
        eq(helpRequests.userId, userId),
        inArray(helpRequests.status, ['pending', 'accepted', 'in_progress'])
      ))
      .orderBy(desc(helpRequests.createdAt))
      .limit(1);
    return request;
  }

  async getUserRecentHelpRequests(userId: string, days: number): Promise<HelpRequest[]> {
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - days);
    
    const requests = await db
      .select()
      .from(helpRequests)
      .where(and(
        eq(helpRequests.userId, userId),
        sql`${helpRequests.createdAt} >= ${daysAgo.toISOString()}`
      ))
      .orderBy(desc(helpRequests.createdAt));
    return requests;
  }

  async revokeHelpRequest(id: string, userId: string): Promise<HelpRequest | undefined> {
    const [revoked] = await db
      .update(helpRequests)
      .set({
        status: 'revoked',
        revokedAt: new Date(),
      })
      .where(and(
        eq(helpRequests.id, id),
        eq(helpRequests.userId, userId)
      ))
      .returning();
    return revoked;
  }

  async updateHelpRequest(id: string, updates: Partial<HelpRequest>): Promise<HelpRequest | undefined> {
    const [updated] = await db
      .update(helpRequests)
      .set(updates)
      .where(eq(helpRequests.id, id))
      .returning();
    return updated;
  }

  async getCompanyHelpRequests(
    companyId: string,
    filters?: {
      status?: HelpRequestStatus;
      departmentId?: string;
    }
  ): Promise<HelpRequestWithUser[]> {
    const conditions = [eq(users.companyId, companyId)];
    
    if (filters?.status) {
      conditions.push(eq(helpRequests.status, filters.status));
    }
    if (filters?.departmentId) {
      conditions.push(eq(helpRequests.departmentId, filters.departmentId));
    }

    const requests = await db
      .select({
        id: helpRequests.id,
        userId: helpRequests.userId,
        email: helpRequests.email,
        departmentId: helpRequests.departmentId,
        triggerReason: helpRequests.triggerReason,
        status: helpRequests.status,
        notes: helpRequests.notes,
        createdAt: helpRequests.createdAt,
        revokedAt: helpRequests.revokedAt,
        closedAt: helpRequests.closedAt,
        user: {
          firstName: users.firstName,
          lastName: users.lastName,
        },
        department: {
          name: departments.name,
        },
      })
      .from(helpRequests)
      .leftJoin(users, eq(helpRequests.userId, users.id))
      .leftJoin(departments, eq(helpRequests.departmentId, departments.id))
      .where(and(...conditions))
      .orderBy(desc(helpRequests.createdAt));

    return requests as unknown as HelpRequestWithUser[];
  }

  // Telegram link operations
  async createTelegramLinkCode(linkCode: InsertTelegramLinkCode): Promise<TelegramLinkCode> {
    const [code] = await db
      .insert(telegramLinkCodes)
      .values(linkCode)
      .returning();
    return code;
  }

  async getTelegramLinkCodeByCode(code: string): Promise<TelegramLinkCode | undefined> {
    const [linkCode] = await db
      .select()
      .from(telegramLinkCodes)
      .where(eq(telegramLinkCodes.code, code))
      .limit(1);
    return linkCode;
  }

  async getActiveTelegramLinkCodeByUserId(userId: string): Promise<TelegramLinkCode | undefined> {
    const [linkCode] = await db
      .select()
      .from(telegramLinkCodes)
      .where(and(
        eq(telegramLinkCodes.userId, userId),
        eq(telegramLinkCodes.used, false)
      ))
      .orderBy(desc(telegramLinkCodes.createdAt))
      .limit(1);
    return linkCode;
  }

  async markTelegramLinkCodeAsUsed(id: string): Promise<void> {
    await db
      .update(telegramLinkCodes)
      .set({ used: true })
      .where(eq(telegramLinkCodes.id, id));
  }

  async linkTelegramToUser(userId: string, telegramId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ 
        telegramId,
        telegramSettings: {
          language: "ru",
          notificationsEnabled: true,
          notificationTime: "10:00"
        }
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.telegramId, telegramId))
      .limit(1);
    return user;
  }

  async unlinkTelegramFromUser(userId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ 
        telegramId: null,
        telegramSettings: null
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Platform operations (super admin)
  async getPlatformStats(): Promise<{
    totalCompanies: number;
    totalUsers: number;
    totalDepartments: number;
    totalCheckins: number;
    totalHelpRequests: number;
    totalFeedbacks: number;
  }> {
    const [companiesCount] = await db.select({ count: count() }).from(companies);
    const [usersCount] = await db.select({ count: count() }).from(users);
    const [departmentsCount] = await db.select({ count: count() }).from(departments);
    const [checkinsCount] = await db.select({ count: count() }).from(checkinResponses);
    const [helpRequestsCount] = await db.select({ count: count() }).from(helpRequests);
    const [feedbacksCount] = await db.select({ count: count() }).from(feedbacks);

    return {
      totalCompanies: companiesCount.count,
      totalUsers: usersCount.count,
      totalDepartments: departmentsCount.count,
      totalCheckins: checkinsCount.count,
      totalHelpRequests: helpRequestsCount.count,
      totalFeedbacks: feedbacksCount.count,
    };
  }

  async getAllCompaniesWithStats(): Promise<Array<Company & {
    userCount: number;
    departmentCount: number;
    checkinCount: number;
    lastActivity?: Date;
  }>> {
    const allCompanies = await db.select().from(companies).orderBy(desc(companies.createdAt));
    
    const companiesWithStats = await Promise.all(
      allCompanies.map(async (company) => {
        const [userCount] = await db
          .select({ count: count() })
          .from(users)
          .where(eq(users.companyId, company.id));
        
        const [deptCount] = await db
          .select({ count: count() })
          .from(departments)
          .where(eq(departments.companyId, company.id));
        
        const [checkinCount] = await db
          .select({ count: count() })
          .from(checkinResponses)
          .innerJoin(users, eq(checkinResponses.userId, users.id))
          .where(eq(users.companyId, company.id));
        
        const [lastCheckin] = await db
          .select({ lastCheckinAt: users.lastCheckinAt })
          .from(users)
          .where(and(
            eq(users.companyId, company.id),
            sql`${users.lastCheckinAt} IS NOT NULL`
          ))
          .orderBy(desc(users.lastCheckinAt))
          .limit(1);
        
        return {
          ...company,
          userCount: userCount.count,
          departmentCount: deptCount.count,
          checkinCount: checkinCount.count,
          lastActivity: lastCheckin?.lastCheckinAt || undefined,
        };
      })
    );
    
    return companiesWithStats;
  }

  async getCompanyFullDetails(companyId: string): Promise<{
    company: Company;
    departments: Array<Department & { userCount: number }>;
    totalUsers: number;
    totalCheckins: number;
    totalHelpRequests: number;
    totalFeedbacks: number;
  } | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, companyId)).limit(1);
    if (!company) return undefined;

    const depts = await db.select().from(departments).where(eq(departments.companyId, companyId));
    
    const departmentsWithStats = await Promise.all(
      depts.map(async (dept) => {
        const [userCount] = await db
          .select({ count: count() })
          .from(users)
          .where(eq(users.departmentId, dept.id));
        return {
          ...dept,
          userCount: userCount.count,
        };
      })
    );

    const [totalUsers] = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.companyId, companyId));

    const [totalCheckins] = await db
      .select({ count: count() })
      .from(checkinResponses)
      .innerJoin(users, eq(checkinResponses.userId, users.id))
      .where(eq(users.companyId, companyId));

    const [totalHelpRequests] = await db
      .select({ count: count() })
      .from(helpRequests)
      .innerJoin(users, eq(helpRequests.userId, users.id))
      .where(eq(users.companyId, companyId));

    const [totalFeedbacks] = await db
      .select({ count: count() })
      .from(feedbacks)
      .innerJoin(departments, eq(feedbacks.departmentId, departments.id))
      .where(eq(departments.companyId, companyId));

    return {
      company,
      departments: departmentsWithStats,
      totalUsers: totalUsers.count,
      totalCheckins: totalCheckins.count,
      totalHelpRequests: totalHelpRequests.count,
      totalFeedbacks: totalFeedbacks.count,
    };
  }

  async getAllTips(): Promise<Array<TargetedTip | GeneralTip>> {
    const targeted = await db.select().from(targetedTips).orderBy(targetedTips.metric, targetedTips.id);
    const general = await db.select().from(generalTips).orderBy(generalTips.id);
    
    return [
      ...targeted.map(t => ({ ...t, type: 'targeted' as const })),
      ...general.map(g => ({ ...g, type: 'general' as const })),
    ];
  }

  async updateTip(id: string, content: string, type: 'targeted' | 'general'): Promise<TargetedTip | GeneralTip | undefined> {
    if (type === 'targeted') {
      const [tip] = await db
        .update(targetedTips)
        .set({ content })
        .where(eq(targetedTips.id, id))
        .returning();
      return tip;
    } else {
      const [tip] = await db
        .update(generalTips)
        .set({ content })
        .where(eq(generalTips.id, id))
        .returning();
      return tip;
    }
  }

  async toggleTipActive(id: string, type: 'targeted' | 'general'): Promise<TargetedTip | GeneralTip | undefined> {
    if (type === 'targeted') {
      const [current] = await db.select().from(targetedTips).where(eq(targetedTips.id, id)).limit(1);
      if (!current) return undefined;
      
      const [tip] = await db
        .update(targetedTips)
        .set({ isActive: !current.isActive })
        .where(eq(targetedTips.id, id))
        .returning();
      return tip;
    } else {
      const [current] = await db.select().from(generalTips).where(eq(generalTips.id, id)).limit(1);
      if (!current) return undefined;
      
      const [tip] = await db
        .update(generalTips)
        .set({ isActive: !current.isActive })
        .where(eq(generalTips.id, id))
        .returning();
      return tip;
    }
  }

  async deleteTip(id: string, type: 'targeted' | 'general'): Promise<boolean> {
    if (type === 'targeted') {
      const result = await db
        .delete(targetedTips)
        .where(eq(targetedTips.id, id))
        .returning();
      return result.length > 0;
    } else {
      const result = await db
        .delete(generalTips)
        .where(eq(generalTips.id, id))
        .returning();
      return result.length > 0;
    }
  }

  // Platform settings operations
  async getAllSettings(): Promise<PlatformSetting[]> {
    return db.select().from(platformSettings).orderBy(platformSettings.type, platformSettings.key);
  }

  async getSettingByKey(key: string): Promise<PlatformSetting | undefined> {
    const [setting] = await db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.key, key))
      .limit(1);
    return setting;
  }

  async upsertSetting(key: string, value: any, type: string, description?: string): Promise<PlatformSetting> {
    const existing = await this.getSettingByKey(key);
    
    if (existing) {
      const [updated] = await db
        .update(platformSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(platformSettings.key, key))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(platformSettings)
        .values({ key, value, type, description })
        .returning();
      return created;
    }
  }

  async initializeDefaultSettings(): Promise<void> {
    const defaultSettings = [
      // Privacy settings
      {
        key: "privacy.min_employees_analytics",
        value: 5,
        type: "privacy",
        description: "Minimum employees required to show department analytics",
      },
      {
        key: "privacy.min_feedback_sample",
        value: 3,
        type: "privacy",
        description: "Minimum feedback items required for aggregated display",
      },
      {
        key: "privacy.data_retention_days",
        value: 365,
        type: "privacy",
        description: "Number of days to retain check-in data",
      },
      
      // Feature flags
      {
        key: "features.telegram_bot",
        value: true,
        type: "feature",
        description: "Enable/disable Telegram bot integration",
      },
      {
        key: "features.anonymous_feedback",
        value: true,
        type: "feature",
        description: "Enable/disable anonymous feedback system",
      },
      {
        key: "features.help_requests",
        value: true,
        type: "feature",
        description: "Enable/disable help request system",
      },
      {
        key: "features.streak_gamification",
        value: true,
        type: "feature",
        description: "Enable/disable check-in streak badges",
      },
      {
        key: "features.email_notifications",
        value: false,
        type: "feature",
        description: "Enable/disable email notifications",
      },
      
      // Limits and quotas
      {
        key: "limits.max_departments_per_company",
        value: 50,
        type: "limit",
        description: "Maximum departments allowed per company",
      },
      {
        key: "limits.max_users_per_company",
        value: 1000,
        type: "limit",
        description: "Maximum users allowed per company",
      },
      {
        key: "limits.help_request_cooldown_days",
        value: 7,
        type: "limit",
        description: "Cooldown period between help requests (days)",
      },
      {
        key: "limits.max_feedback_length",
        value: 300,
        type: "limit",
        description: "Maximum character length for feedback messages",
      },
      {
        key: "limits.checkin_min_interval_days",
        value: 7,
        type: "limit",
        description: "Minimum days between check-ins",
      },
    ];

    for (const setting of defaultSettings) {
      const existing = await this.getSettingByKey(setting.key);
      if (!existing) {
        await db.insert(platformSettings).values(setting);
      }
    }
  }

}

export const storage = new DatabaseStorage();
