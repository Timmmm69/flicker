import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Target, Heart, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import type { WeeklyTips as ApiWeeklyTips, Metric } from "@shared/schema";

// Иконки для разных метрик
const MetricIcons = {
  clarity: Lightbulb,
  recognition: Heart,
  meaning: Target,
  control: Sparkles,
  energy: RefreshCw,
} as const;

// Нежные цвета для разных метрик в пастельной гамме
const MetricColors = {
  clarity: "from-sky-300 to-blue-400 dark:from-sky-400/80 dark:to-blue-500/80",
  recognition: "from-emerald-300 to-green-400 dark:from-emerald-400/80 dark:to-green-500/80", 
  meaning: "from-violet-300 to-purple-400 dark:from-violet-400/80 dark:to-purple-500/80",
  control: "from-amber-300 to-orange-400 dark:from-amber-400/80 dark:to-orange-500/80",
  energy: "from-rose-300 to-pink-400 dark:from-rose-400/80 dark:to-pink-500/80",
} as const;

// Названия метрик на русском
const MetricLabels = {
  clarity: "Ясность",
  recognition: "Признание",
  meaning: "Смысл",
  control: "Контроль",
  energy: "Энергия",
} as const;

export function WeeklyTips() {
  const { data: tips, isLoading, error } = useQuery<ApiWeeklyTips>({
    queryKey: ["/api/employee/weekly-tips"],
  });

  if (isLoading) {
    return (
      <Card className="w-full" data-testid="weekly-tips-loading">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            <span>Персональные советы на неделю</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="animate-pulse">
              <div className="h-4 bg-gradient-to-r from-blue-100 to-purple-100 dark:from-slate-700 dark:to-slate-600 rounded-lg w-3/4 mb-3"></div>
              <div className="h-3 bg-gradient-to-r from-purple-50 to-pink-100 dark:from-slate-700 dark:to-slate-600 rounded-md w-full mb-2"></div>
              <div className="h-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-slate-700 dark:to-slate-600 rounded-md w-5/6"></div>
            </div>
            <div className="animate-pulse">
              <div className="h-4 bg-gradient-to-r from-pink-100 to-blue-100 dark:from-slate-700 dark:to-slate-600 rounded-lg w-2/3 mb-3"></div>
              <div className="h-3 bg-gradient-to-r from-blue-50 to-purple-100 dark:from-slate-700 dark:to-slate-600 rounded-md w-full mb-2"></div>
              <div className="h-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-slate-700 dark:to-slate-600 rounded-md w-4/5"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="w-full border-red-200 dark:border-red-800" data-testid="weekly-tips-error">
        <CardContent className="p-6">
          <div className="flex items-center space-x-3 text-red-600 dark:text-red-400">
            <AlertCircle className="h-5 w-5" />
            <div>
              <p className="font-medium">Не удалось загрузить советы</p>
              <p className="text-sm text-red-500 dark:text-red-300">
                Попробуйте обновить страницу
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!tips) {
    return null;
  }

  return (
    <div className="space-y-6" data-testid="weekly-tips-container">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-r from-primary to-secondary rounded-xl flex items-center justify-center">
          <Lightbulb className="h-5 w-5 text-white" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-foreground">
            Персональные советы на неделю
          </h3>
          <p className="text-sm text-muted-foreground">
            Специально подобранные рекомендации для улучшения вашего самочувствия
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {/* Целевой совет (если есть) */}
        {tips.targetedTip && tips.metric && (
          <Card 
            className={`relative overflow-hidden border-0 bg-gradient-to-br ${MetricColors[tips.metric as Metric]} text-white shadow-xl hover:shadow-2xl transition-all duration-300`}
            data-testid={`targeted-tip-${tips.metric}`}
          >
            {/* Нежные декоративные элементы */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full -translate-y-16 translate-x-16 blur-2xl"></div>
            <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/15 rounded-full translate-y-10 -translate-x-10 blur-xl"></div>
            <div className="absolute top-1/2 right-1/4 w-4 h-4 bg-white/30 rounded-full animate-pulse-slow"></div>
            
            <CardHeader className="relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {(() => {
                    const IconComponent = MetricIcons[tips.metric! as Metric];
                    return <IconComponent className="h-6 w-6" />;
                  })()}
                  <div>
                    <Badge 
                      variant="secondary" 
                      className="bg-white/25 text-white border-white/40 mb-2 backdrop-blur-sm"
                    >
                      Фокус на: {MetricLabels[tips.metric! as Metric]}
                    </Badge>
                    <CardTitle className="text-lg leading-relaxed">
                      Совет на основе ваших ответов
                    </CardTitle>
                  </div>
                </div>
                <Target className="h-8 w-8 text-white/60" />
              </div>
            </CardHeader>
            
            <CardContent className="relative">
              <div className="bg-white/20 backdrop-blur-md rounded-xl p-5 border border-white/30 shadow-inner">
                <p className="text-white leading-relaxed text-base font-medium drop-shadow-sm">
                  {tips.targetedTip}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Общий совет */}
        <Card 
          className="relative overflow-hidden bg-gradient-to-br from-slate-50/80 via-blue-50/40 to-purple-50/40 dark:from-slate-800/80 dark:via-slate-800/60 dark:to-slate-900/80 border border-slate-200/60 dark:border-slate-700/60 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm"
          data-testid="general-tip"
        >
          {/* Нежные декоративные элементы */}
          <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-br from-blue-100/30 to-purple-100/30 dark:from-blue-400/10 dark:to-purple-400/10 rounded-full -translate-y-14 translate-x-14 blur-xl"></div>
          <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-pink-100/20 to-blue-100/20 dark:from-pink-400/5 dark:to-blue-400/5 rounded-full translate-y-10 -translate-x-10 blur-lg"></div>
          <div className="absolute top-1/3 left-1/3 w-2 h-2 bg-blue-200/40 dark:bg-blue-400/20 rounded-full animate-pulse-slow"></div>

          <CardHeader className="relative">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100 dark:from-slate-600 dark:via-slate-650 dark:to-slate-700 rounded-xl flex items-center justify-center shadow-sm border border-white/50 dark:border-slate-500/50">
                <Sparkles className="h-5 w-5 text-blue-600/80 dark:text-slate-300" />
              </div>
              <div>
                <Badge 
                  variant="outline" 
                  className="mb-2 text-xs border-blue-200/60 dark:border-slate-600 bg-blue-50/30 dark:bg-slate-800/30 text-blue-700/80 dark:text-slate-300"
                >
                  Общее благополучие
                </Badge>
                <CardTitle className="text-lg text-foreground">
                  Совет для поддержки
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="relative">
            <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-xl p-5 border border-blue-100/60 dark:border-slate-700/60 shadow-md hover:shadow-lg transition-shadow duration-300">
              <p className="text-foreground leading-relaxed text-base">
                {tips.generalTip}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Информационная панель */}
      <Card className="bg-gradient-to-br from-blue-50/60 via-purple-50/40 to-pink-50/60 dark:from-blue-950/30 dark:via-purple-950/20 dark:to-indigo-950/30 border border-blue-100/60 dark:border-blue-800/40 backdrop-blur-sm shadow-md hover:shadow-lg transition-all duration-300">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3 text-blue-700/90 dark:text-blue-300/90">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/80 dark:to-purple-900/80 rounded-lg flex items-center justify-center shadow-sm border border-white/60 dark:border-blue-800/40">
              <Heart className="h-4 w-4" />
            </div>
            <div className="text-sm">
              <p className="font-medium">💡 Эти советы обновляются еженедельно</p>
              <p className="text-blue-600/80 dark:text-blue-400/90">
                Основаны на ваших ответах в чекине и подобраны индивидуально для вас
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}