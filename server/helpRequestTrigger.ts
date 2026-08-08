import { CheckinResponse, HELP_TRIGGER_REASONS, HelpTriggerReason } from "@shared/schema";

interface TriggerResult {
  shouldShow: boolean;
  reason?: HelpTriggerReason;
}

/**
 * Определяет нужно ли показывать кнопку "Попросить помощь" на основе последних чекинов
 * 
 * Правила:
 * 1. "Неделя-низкая" если: любой ответ ≤2 ИЛИ энергия ≤ -20
 * 2. Правило 1: 3 подряд низких недели → показать кнопку (3_consecutive)
 * 3. Правило 2: ≥2 низких недели + падение среднего ≥0.5 балла → показать кнопку (2_plus_trend)
 */
export function checkHelpRequestTrigger(
  checkins: CheckinResponse[], // последние 4 чекина, отсортированные от новых к старым
  totalWeeks: number = 4 // сколько недель должно быть для полного анализа
): TriggerResult {
  // Если нет чекинов или слишком мало данных
  if (checkins.length === 0) {
    return { shouldShow: false };
  }

  // Маркируем каждую неделю как "низкую" или нет
  const weekStatuses = checkins.map(checkin => {
    const hasLowScore = 
      checkin.clarity <= 2 || 
      checkin.recognition <= 2 || 
      checkin.meaning <= 2 || 
      checkin.control <= 2 ||
      checkin.teamCohesion <= 2 ||
      checkin.lifeBalance <= 2 ||
      checkin.psychologicalSafety <= 2;
    
    const hasLowEnergy = checkin.energy <= -20;
    
    // Calculate average of all 7 scale metrics (not including energy)
    const avgScore = (
      checkin.clarity + 
      checkin.recognition + 
      checkin.meaning + 
      checkin.control + 
      checkin.teamCohesion + 
      checkin.lifeBalance + 
      checkin.psychologicalSafety
    ) / 7;
    
    return {
      isLow: hasLowScore || hasLowEnergy,
      weekYear: checkin.weekYear,
      avgScore,
      energy: checkin.energy
    };
  });

  // Правило 1: Проверяем 3 подряд низких недели
  // Проверяем первые 3 недели (самые свежие)
  if (weekStatuses.length >= 3) {
    const lastThree = weekStatuses.slice(0, 3);
    if (lastThree.every(w => w.isLow)) {
      return { 
        shouldShow: true, 
        reason: HELP_TRIGGER_REASONS.THREE_CONSECUTIVE 
      };
    }
  }

  // Правило 2: ≥2 низких недели + падение среднего ≥0.5 балла
  if (weekStatuses.length >= 4) {
    const lowWeeksCount = weekStatuses.filter(w => w.isLow).length;
    
    if (lowWeeksCount >= 2) {
      // Вычисляем средний балл последних 2 недель vs предыдущих 2
      const recent2 = weekStatuses.slice(0, 2);
      const previous2 = weekStatuses.slice(2, 4);
      
      const recentAvg = recent2.reduce((sum, w) => sum + w.avgScore, 0) / recent2.length;
      const previousAvg = previous2.reduce((sum, w) => sum + w.avgScore, 0) / previous2.length;
      
      const drop = previousAvg - recentAvg;
      
      if (drop >= 0.5) {
        return { 
          shouldShow: true, 
          reason: HELP_TRIGGER_REASONS.TWO_PLUS_TREND 
        };
      }
    }
  }

  return { shouldShow: false };
}

/**
 * Вычисляет средний балл чекина (7 вопросов по шкале 1-5, не включая энергию)
 */
export function calculateCheckinAverage(checkin: CheckinResponse): number {
  return (
    checkin.clarity + 
    checkin.recognition + 
    checkin.meaning + 
    checkin.control + 
    checkin.teamCohesion + 
    checkin.lifeBalance + 
    checkin.psychologicalSafety
  ) / 7;
}
