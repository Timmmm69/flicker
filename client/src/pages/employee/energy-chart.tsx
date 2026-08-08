import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EnergyChart } from "@/components/charts/energy-chart";
import { HelpRequestButton } from "@/components/help-request/help-request-button";
import { StreakDisplay } from "@/components/streak/streak-display";
import { ArrowLeft, Lock, TrendingUp } from "lucide-react";
import { useLocation } from "wouter";

// Interface for wellbeing chart data
interface WellbeingChartData {
  week: string;
  energy: number; // Now represents wellbeing index 0-100
  date: string;
  rawData?: {
    clarity: number;
    recognition: number;
    meaning: number;
    control: number;
    originalEnergy: number;
  };
}

export default function EnergyChartPage() {
  const [, setLocation] = useLocation();

  const { data: energyData, isLoading } = useQuery<WellbeingChartData[]>({
    queryKey: ["/api/employee/energy-chart"],
  });

  return (
    <div className="min-h-screen bg-background" data-testid="energy-chart-page">
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Этот график — зеркало твоего состояния. Он помогает замечать тренды и вовремя позаботиться о себе</h1>
            <div className="flex items-center space-x-2 mt-2">
              <Lock className="text-muted-foreground" size={16} />
              <p className="text-muted-foreground">Ваш личный индекс объединяет все аспекты благополучия в единую метрику</p>
            </div>
          </div>
          <Button
            onClick={() => setLocation("/dashboard")}
            variant="outline"
            className="flex items-center space-x-2"
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft size={16} />
            <span>Назад</span>
          </Button>
        </div>

        {/* Help Request Button */}
        <HelpRequestButton />

        {/* Streak Display */}
        <div className="mb-6">
          <StreakDisplay />
        </div>

        {/* Chart Card */}
        <Card className="shadow-xl">
          <CardContent className="p-8">
            {isLoading ? (
              <div className="h-96 bg-muted rounded-xl animate-pulse" data-testid="chart-loading" />
            ) : !energyData || energyData.length === 0 ? (
              <div className="h-96 bg-muted rounded-xl flex items-center justify-center" data-testid="chart-empty">
                <div className="text-center">
                  <TrendingUp className="text-muted-foreground mx-auto mb-4" size={64} />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Пока нет данных</h3>
                  <p className="text-muted-foreground">График появится после первого чекина</p>
                  <Button
                    onClick={() => setLocation("/checkin")}
                    className="mt-4"
                    data-testid="button-start-first-checkin"
                  >
                    Пройти первый чекин
                  </Button>
                </div>
              </div>
            ) : (
              <div data-testid="energy-chart-container">
                <EnergyChart data={energyData} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chart Legend and Insights */}
        {energyData && energyData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-foreground mb-4">Понимание вашего индекса</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                    <span className="text-sm text-foreground">80-100: Зона расцвета</span>
                    <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <span className="text-sm text-foreground">60-79: Зона роста</span>
                    <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                    <span className="text-sm text-foreground">40-59: Зона баланса</span>
                    <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-950 rounded-lg">
                    <span className="text-sm text-foreground">0-39: Зона восстановления</span>
                    <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-foreground mb-4">Ваша статистика</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Всего чекинов:</span>
                    <span className="font-medium" data-testid="total-checkins">{energyData?.length || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Средний индекс благополучия:</span>
                    <span className="font-medium" data-testid="average-energy">
                      {energyData && energyData.length > 0 
                        ? Math.round(energyData.filter(item => item.energy !== null).reduce((sum: number, item) => sum + (item.energy || 0), 0) / energyData.filter(item => item.energy !== null).length)
                        : 0
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Участие в этом месяце:</span>
                    <span className="font-medium text-green-600" data-testid="participation-rate">
                      {Math.min(energyData?.length || 0, 4)}/4
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-8 flex justify-center">
          <Button
            onClick={() => setLocation("/dashboard")}
            size="lg"
            data-testid="button-back-to-dashboard-main"
          >
            Отлично
          </Button>
        </div>
      </div>
    </div>
  );
}
