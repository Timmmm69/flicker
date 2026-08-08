import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Flame, Trophy, Calendar, TrendingUp } from "lucide-react";
import { STREAK_BADGES, type CheckinStreakStats, type StreakBadge } from "@shared/schema";

export function StreakDisplay() {
  const { data: streakStats, isLoading } = useQuery<CheckinStreakStats>({
    queryKey: ["/api/employee/check-in-streak"],
  });

  if (isLoading) {
    return (
      <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4"></div>
          <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </Card>
    );
  }

  if (!streakStats) return null;

  const { currentStreak, longestStreak, totalCheckins, currentBadge, nextBadge, weeksToNextBadge, recentWeeks } = streakStats;

  // Get badge info
  const badgeInfo = currentBadge ? STREAK_BADGES[currentBadge as StreakBadge] : null;
  const nextBadgeInfo = nextBadge ? STREAK_BADGES[nextBadge as StreakBadge] : null;

  return (
    <Card className="p-4 bg-gradient-to-br from-white to-purple-50 dark:from-gray-800 dark:to-purple-900/20 border-purple-200 dark:border-purple-800">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 bg-gradient-to-br from-orange-400 to-red-500 rounded-lg">
          <Flame className="h-4 w-4 text-white" data-testid="icon-streak" />
        </div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          Ваша серия чекинов
        </h3>
      </div>

      {/* Main Streak Display */}
      <div className="mb-4">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-bold bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent" data-testid="text-current-streak">
            {currentStreak}
          </span>
          <span className="text-lg text-gray-600 dark:text-gray-300">
            {currentStreak === 1 ? 'неделя' : currentStreak < 5 ? 'недели' : 'недель'} подряд
          </span>
        </div>

        {/* Current Badge */}
        {badgeInfo && (
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-xl" data-testid={`badge-${currentBadge?.toLowerCase()}`}>{badgeInfo.emoji}</span>
            <span className="text-base font-medium text-gray-700 dark:text-gray-200">
              {badgeInfo.name}
            </span>
          </div>
        )}

        {/* Progress to Next Badge */}
        {nextBadgeInfo && (
          <div className="mt-3" data-testid="next-badge-progress">
            <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-1.5">
              <span>До {nextBadgeInfo.name} {nextBadgeInfo.emoji}</span>
              <span className="font-medium">
                Ещё {weeksToNextBadge} {weeksToNextBadge === 1 ? 'неделя' : weeksToNextBadge < 5 ? 'недели' : 'недель'}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
              <div
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${(currentStreak / (nextBadgeInfo.weeks)) * 100}%` }}
                data-testid="progress-bar"
              ></div>
            </div>
          </div>
        )}

        {/* No Next Badge */}
        {!nextBadge && currentBadge === "DIAMOND" && (
          <div className="flex items-center gap-2 p-2 bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 rounded-lg mt-3">
            <Trophy className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            <span className="text-xs font-medium text-purple-900 dark:text-purple-100">
              Максимальный уровень достигнут! 🎉
            </span>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white/50 dark:bg-gray-900/50 p-2.5 rounded-lg">
          <div className="flex items-center gap-1.5 mb-0.5">
            <TrendingUp className="h-3.5 w-3.5 text-blue-500" />
            <span className="text-xs text-gray-600 dark:text-gray-400">Рекорд</span>
          </div>
          <span className="text-xl font-bold text-gray-900 dark:text-white" data-testid="text-longest-streak">
            {longestStreak}
          </span>
        </div>
        <div className="bg-white/50 dark:bg-gray-900/50 p-2.5 rounded-lg">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Calendar className="h-3.5 w-3.5 text-green-500" />
            <span className="text-xs text-gray-600 dark:text-gray-400">Всего</span>
          </div>
          <span className="text-xl font-bold text-gray-900 dark:text-white" data-testid="text-total-checkins">
            {totalCheckins}
          </span>
        </div>
      </div>

      {/* Recent Weeks Calendar */}
      <div>
        <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
          Последние 12 недель
        </h4>
        <div className="grid grid-cols-12 gap-1">
          {recentWeeks.map((week: { weekYear: string; hasCheckin: boolean }, index: number) => (
            <div
              key={`${week.weekYear}-${index}`}
              className={`
                h-6 rounded transition-all duration-200
                ${week.hasCheckin
                  ? 'bg-gradient-to-br from-green-400 to-emerald-500 shadow-sm'
                  : 'bg-gray-200 dark:bg-gray-700'
                }
              `}
              title={`${week.weekYear}: ${week.hasCheckin ? '✅ Выполнено' : '❌ Пропущено'}`}
              data-testid={`week-${week.weekYear}`}
            >
              {week.hasCheckin && (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-white text-[10px]">✓</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Motivational Message */}
      {currentStreak === 0 && (
        <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-xs text-blue-900 dark:text-blue-100">
            💪 Начните свою серию сегодня! Каждый чекин приближает вас к новым достижениям.
          </p>
        </div>
      )}

      {currentStreak > 0 && currentStreak < 4 && (
        <div className="mt-3 p-2 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
          <p className="text-xs text-purple-900 dark:text-purple-100">
            🔥 Продолжайте в том же духе! Ещё {4 - currentStreak} {4 - currentStreak === 1 ? 'неделя' : 'недели'} до бронзового бейджа!
          </p>
        </div>
      )}
    </Card>
  );
}
