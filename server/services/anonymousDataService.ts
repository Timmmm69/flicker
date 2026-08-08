import { randomUUID } from "crypto";
import { storage } from "../storage";
import type { InsertAnonymousFeedback, InsertCheckinResponse } from "@shared/schema";

class AnonymousDataService {
  /**
   * Process checkin data: store personal data linked to user, 
   * and store anonymous data separately
   */
  async processCheckinData(
    userId: string,
    departmentId: string,
    weekYear: string,
    responses: {
      clarity: number;
      recognition: number;
      meaning: number;
      control: number;
      energy: number;
      teamCohesion: number;
      lifeBalance: number;
      psychologicalSafety: number;
    }
  ): Promise<void> {
    // Store personal data for individual tracking
    const personalData: InsertCheckinResponse = {
      userId,
      weekYear,
      ...responses,
    };
    
    await storage.createCheckinResponse(personalData);

    // Store anonymous data for aggregated analytics
    const anonymousData: InsertAnonymousFeedback = {
      anonymousId: randomUUID(), // Completely random ID not linked to user
      departmentId,
      weekYear,
      ...responses,
    };
    
    await storage.createAnonymousFeedback(anonymousData);

    // Update user's last checkin timestamp
    await storage.updateUser(userId, {
      lastCheckinAt: new Date(),
    });
  }

  /**
   * Normalize a 1-5 scale value to 0-100 scale
   */
  private normalizeMetric(value: number): number {
    // Convert 1-5 scale to 0-100: (value - 1) / 4 * 100
    return ((value - 1) / 4) * 100;
  }

  /**
   * Normalize energy from -100/+100 to 0-100 scale
   */
  private normalizeEnergy(energy: number): number {
    return (energy + 100) / 2;
  }

  /**
   * Calculate FBI (Fatigue/Burnout Index) using the new formula
   * 
   * Formula components:
   * - Demands = 100 - Q1_norm (inverted clarity - low clarity = high demands)
   * - Resources = avg(recognition, meaning, control, teamCohesion, psychologicalSafety)
   * - Recovery = normalized energy
   * - Balance_factor = 1 - (1 - Balance_norm/100) × 0.3
   * - FBI = (Demands / (Resources × Recovery)) × Balance_factor × 100
   * 
   * Interpretation:
   * - FBI > 70: Critical burnout
   * - FBI 50-70: High burnout
   * - FBI 30-50: Medium burnout
   * - FBI 10-30: Low burnout
   * - FBI < 10: Healthy
   */
  calculateFBI(stats: {
    avgClarity: string;
    avgRecognition: string;
    avgMeaning: string;
    avgControl: string;
    avgEnergy: string;
    avgTeamCohesion: string;
    avgLifeBalance: string;
    avgPsychologicalSafety: string;
  }): number {
    // Step 1: Normalize all metrics to 0-100 scale
    const clarityNorm = this.normalizeMetric(parseFloat(stats.avgClarity));
    const recognitionNorm = this.normalizeMetric(parseFloat(stats.avgRecognition));
    const meaningNorm = this.normalizeMetric(parseFloat(stats.avgMeaning));
    const controlNorm = this.normalizeMetric(parseFloat(stats.avgControl));
    const energyNorm = this.normalizeEnergy(parseFloat(stats.avgEnergy));
    const teamCohesionNorm = this.normalizeMetric(parseFloat(stats.avgTeamCohesion || '3'));
    const lifeBalanceNorm = this.normalizeMetric(parseFloat(stats.avgLifeBalance || '3'));
    const psychologicalSafetyNorm = this.normalizeMetric(parseFloat(stats.avgPsychologicalSafety || '3'));

    // Step 2: Calculate Demands (inverted clarity - low clarity = high demands)
    const demands = 100 - clarityNorm;

    // Step 3: Calculate Resources (avg of recognition, meaning, control, teamCohesion, psychologicalSafety)
    const resources = (recognitionNorm + meaningNorm + controlNorm + teamCohesionNorm + psychologicalSafetyNorm) / 5;

    // Step 4: Calculate Recovery (normalized energy)
    const recovery = energyNorm;

    // Step 5: Calculate Balance factor
    const balanceFactor = 1 - (1 - lifeBalanceNorm / 100) * 0.3;

    // Step 6: Calculate FBI with protection against division by zero
    // Add minimum thresholds to prevent extreme values
    const safeResources = Math.max(resources, 10); // Minimum 10 to avoid extreme FBI
    const safeRecovery = Math.max(recovery, 10); // Minimum 10 to avoid extreme FBI

    // FBI formula: (Demands / (Resources × Recovery)) × Balance_factor × scaling
    // We multiply by 1000 to get reasonable FBI values in the 0-100 range
    const fbi = (demands / (safeResources * safeRecovery / 100)) * balanceFactor;

    // Clamp FBI to 0-100 range
    return Math.round(Math.max(0, Math.min(100, fbi)));
  }

  /**
   * Get department health index based on anonymous feedback
   * Only returns data if department has 5+ responses to protect anonymity
   * 
   * Returns FBI (Fatigue/Burnout Index) - higher values indicate higher burnout risk
   */
  async getDepartmentHealthIndex(departmentId: string): Promise<number | null> {
    const employeeCount = await storage.getDepartmentEmployeeCount(departmentId);
    
    if (employeeCount < 5) {
      return null; // Don't show stats for small departments
    }

    const stats = await storage.getDepartmentStats(departmentId);
    
    if (!stats || stats.count === 0) {
      return null;
    }

    return this.calculateFBI(stats);
  }

  /**
   * Get current week identifier in YYYY-Wxx format
   */
  getCurrentWeekYear(): string {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const days = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    
    return `${now.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`;
  }

  /**
   * Get week identifier for a specific date
   */
  getWeekYear(date: Date): string {
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    
    return `${date.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`;
  }

  /**
   * Check if check-in is available for department on given date
   * Allows check-ins on the configured day ±1 day
   */
  isDepartmentCheckinAvailable(departmentCheckinDay: number, targetDate: Date = new Date()): boolean {
    // Validate and sanitize checkin day (default to Friday if invalid)
    const validCheckinDay = (departmentCheckinDay >= 1 && departmentCheckinDay <= 7) ? departmentCheckinDay : 5;
    
    // Convert Sunday from 0 to 7 for consistent numbering (1=Mon, ..., 7=Sun)
    let dayOfWeek = targetDate.getDay();
    if (dayOfWeek === 0) dayOfWeek = 7;

    // Check if within ±1 day window
    const diff = Math.abs(dayOfWeek - validCheckinDay);
    
    // Handle week boundary cases (Sunday <-> Monday)
    return diff <= 1 || diff >= 6;
  }

  /**
   * Get next available check-in date for department
   */
  getNextCheckinDate(departmentCheckinDay: number, fromDate: Date = new Date()): Date {
    // Validate and sanitize checkin day (default to Friday if invalid)
    const validCheckinDay = (departmentCheckinDay >= 1 && departmentCheckinDay <= 7) ? departmentCheckinDay : 5;
    
    // Find the next configured day
    for (let i = 0; i < 7; i++) {
      const testDate = new Date(fromDate);
      testDate.setDate(fromDate.getDate() + i);
      
      if (this.isDepartmentCheckinAvailable(validCheckinDay, testDate)) {
        return testDate;
      }
    }
    
    // Fallback to the exact configured day next week
    const nextDate = new Date(fromDate);
    nextDate.setDate(fromDate.getDate() + (7 - fromDate.getDay() + validCheckinDay) % 7);
    return nextDate;
  }

  /**
   * Get check-in availability status message
   */
  getCheckinAvailabilityMessage(departmentCheckinDay: number, targetDate: Date = new Date()): {
    available: boolean;
    message: string;
    nextDate?: Date;
  } {
    const isAvailable = this.isDepartmentCheckinAvailable(departmentCheckinDay, targetDate);
    
    if (isAvailable) {
      return {
        available: true,
        message: "Чекин доступен сегодня"
      };
    }

    const nextDate = this.getNextCheckinDate(departmentCheckinDay, targetDate);
    const dayName = this.getDayName(departmentCheckinDay);
    
    return {
      available: false,
      message: `Чекин доступен с ${this.getDayName(departmentCheckinDay - 1 || 7)} по ${this.getDayName(departmentCheckinDay + 1 > 7 ? 1 : departmentCheckinDay + 1)}`,
      nextDate
    };
  }

  /**
   * Convert weekYear (e.g., "2024-W01") to the start of week date (Monday at 00:00 UTC)
   * This ensures consistent date representation for chart display
   */
  getStartOfWeekDate(weekYear: string): Date {
    const [yearStr, weekStr] = weekYear.split('-W');
    const year = parseInt(yearStr, 10);
    const week = parseInt(weekStr, 10);
    
    // ISO 8601 week date calculation
    // Week 1 is the week with the first Thursday of the year
    const jan4 = new Date(Date.UTC(year, 0, 4)); // January 4th is always in week 1
    const jan4Day = jan4.getUTCDay() || 7; // Convert Sunday (0) to 7
    
    // Find Monday of week 1
    const week1Monday = new Date(jan4);
    week1Monday.setUTCDate(jan4.getUTCDate() - jan4Day + 1);
    
    // Calculate target week's Monday
    const targetMonday = new Date(week1Monday);
    targetMonday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
    
    return targetMonday;
  }

  /**
   * Get day name in Russian
   */
  private getDayName(dayNumber: number): string {
    const days = ['', 'понедельника', 'вторника', 'среды', 'четверга', 'пятницы', 'субботы', 'воскресенья'];
    return days[dayNumber] || 'неизвестного дня';
  }

  /**
   * Calculate risk factors for a department
   */
  async getDepartmentRiskFactors(departmentId: string): Promise<any[]> {
    const employeeCount = await storage.getDepartmentEmployeeCount(departmentId);
    
    if (employeeCount < 5) {
      return []; // Don't show data for small departments
    }

    const stats = await storage.getDepartmentStats(departmentId);
    
    if (!stats || stats.count === 0) {
      return [];
    }

    const factors = [
      {
        name: "Ясность",
        score: parseFloat(stats.avgClarity),
        risk: parseFloat(stats.avgClarity) < 3 ? "high" : parseFloat(stats.avgClarity) < 4 ? "medium" : "low"
      },
      {
        name: "Признание",
        score: parseFloat(stats.avgRecognition),
        risk: parseFloat(stats.avgRecognition) < 3 ? "high" : parseFloat(stats.avgRecognition) < 4 ? "medium" : "low"
      },
      {
        name: "Смысл",
        score: parseFloat(stats.avgMeaning),
        risk: parseFloat(stats.avgMeaning) < 3 ? "high" : parseFloat(stats.avgMeaning) < 4 ? "medium" : "low"
      },
      {
        name: "Контроль",
        score: parseFloat(stats.avgControl),
        risk: parseFloat(stats.avgControl) < 3 ? "high" : parseFloat(stats.avgControl) < 4 ? "medium" : "low"
      },
      {
        name: "Энергия",
        score: parseFloat(stats.avgEnergy),
        risk: parseFloat(stats.avgEnergy) < -20 ? "high" : parseFloat(stats.avgEnergy) < 20 ? "medium" : "low"
      }
    ];

    // Sort by risk (high risk first)
    return factors.sort((a, b) => {
      const riskOrder = { high: 0, medium: 1, low: 2 };
      return riskOrder[a.risk as keyof typeof riskOrder] - riskOrder[b.risk as keyof typeof riskOrder];
    });
  }

  /**
   * Get health indices for multiple departments in parallel
   */
  async getBulkDepartmentHealthIndices(departmentIds: string[]): Promise<{[departmentId: string]: number | null}> {
    if (departmentIds.length === 0) return {};
    
    // Get employee counts for all departments at once
    const employeeCounts = await storage.getBulkDepartmentEmployeeCounts(departmentIds);
    
    // Process only departments with 5+ employees
    const validDepartmentIds = departmentIds.filter(id => employeeCounts[id] >= 5);
    
    // Get stats for all valid departments in parallel
    const results = await Promise.all(
      validDepartmentIds.map(async (departmentId) => {
        const stats = await storage.getDepartmentStats(departmentId);
        return { departmentId, stats };
      })
    );
    
    const indices: {[departmentId: string]: number | null} = {};
    
    // Initialize all departments with null
    for (const id of departmentIds) {
      indices[id] = null;
    }
    
    // Calculate FBI for departments with valid data
    for (const { departmentId, stats } of results) {
      if (stats && stats.count > 0) {
        indices[departmentId] = this.calculateFBI(stats);
      }
    }
    
    return indices;
  }

  /**
   * Get risk factors for multiple departments in parallel
   */
  async getBulkDepartmentRiskFactors(departmentIds: string[]): Promise<{[departmentId: string]: any[]}> {
    if (departmentIds.length === 0) return {};
    
    // Get employee counts for all departments at once
    const employeeCounts = await storage.getBulkDepartmentEmployeeCounts(departmentIds);
    
    // Process only departments with 5+ employees
    const validDepartmentIds = departmentIds.filter(id => employeeCounts[id] >= 5);
    
    // Get stats for all valid departments in parallel
    const results = await Promise.all(
      validDepartmentIds.map(async (departmentId) => {
        const stats = await storage.getDepartmentStats(departmentId);
        return { departmentId, stats };
      })
    );
    
    const factors: {[departmentId: string]: any[]} = {};
    
    // Initialize all departments with empty arrays
    for (const id of departmentIds) {
      factors[id] = [];
    }
    
    // Calculate risk factors for departments with valid data
    for (const { departmentId, stats } of results) {
      if (stats && stats.count > 0) {
        const departmentFactors = [
          {
            name: "Ясность",
            score: parseFloat(stats.avgClarity),
            risk: parseFloat(stats.avgClarity) < 3 ? "high" : parseFloat(stats.avgClarity) < 4 ? "medium" : "low"
          },
          {
            name: "Признание",
            score: parseFloat(stats.avgRecognition),
            risk: parseFloat(stats.avgRecognition) < 3 ? "high" : parseFloat(stats.avgRecognition) < 4 ? "medium" : "low"
          },
          {
            name: "Смысл",
            score: parseFloat(stats.avgMeaning),
            risk: parseFloat(stats.avgMeaning) < 3 ? "high" : parseFloat(stats.avgMeaning) < 4 ? "medium" : "low"
          },
          {
            name: "Контроль",
            score: parseFloat(stats.avgControl),
            risk: parseFloat(stats.avgControl) < 3 ? "high" : parseFloat(stats.avgControl) < 4 ? "medium" : "low"
          },
          {
            name: "Энергия",
            score: parseFloat(stats.avgEnergy),
            risk: parseFloat(stats.avgEnergy) < -20 ? "high" : parseFloat(stats.avgEnergy) < 20 ? "medium" : "low"
          }
        ];
        
        factors[departmentId] = departmentFactors.sort((a, b) => {
          const riskOrder = { high: 0, medium: 1, low: 2 };
          return riskOrder[a.risk as keyof typeof riskOrder] - riskOrder[b.risk as keyof typeof riskOrder];
        });
      }
    }
    
    return factors;
  }
}

export const anonymousDataService = new AnonymousDataService();
