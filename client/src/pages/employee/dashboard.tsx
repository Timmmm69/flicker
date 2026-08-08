import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Clock, Shield, TrendingUp, Calendar, Lock, CheckCircle, BarChart3, MessageSquare } from "lucide-react";
import { useLocation } from "wouter";
import { WeeklyTips } from "@/components/tips/weekly-tips";

interface CheckinStatus {
  hasCheckedInThisWeek?: boolean;
  currentWeek?: string;
  availability?: {
    canCheckin?: boolean;
    message?: string;
    nextAvailable?: string;
  };
}

export default function EmployeeDashboard() {
  const [, setLocation] = useLocation();

  const { data: checkinStatus = {} as CheckinStatus } = useQuery({
    queryKey: ["/api/employee/checkin-status"],
  });

  const { data: energyData } = useQuery({
    queryKey: ["/api/employee/energy-chart"],
  });

  const hasCheckedInThisWeek = (checkinStatus as CheckinStatus)?.hasCheckedInThisWeek;
  const availability = (checkinStatus as CheckinStatus)?.availability;
  const canCheckin = availability?.canCheckin;
  const availabilityMessage = availability?.message || "Проверяем доступность...";

  return (
    <div className="min-h-screen bg-background" data-testid="employee-dashboard">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="welcome-message">
            Привет! 👋
          </h2>
          <p className="text-muted-foreground">
            {hasCheckedInThisWeek 
              ? "Спасибо за ваш вклад! Вы уже прошли чекин на этой неделе."
              : availabilityMessage
            }
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Action Card */}
          <div className="lg:col-span-2">
            {!hasCheckedInThisWeek ? (
              <Card className="bg-gradient-to-r from-primary to-secondary text-white shadow-xl">
                <CardContent className="p-8">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-2xl font-bold mb-2">30-секундный чекин</h3>
                      <p className="text-white/80 text-lg">Поделитесь, как вы себя чувствуете на этой неделе</p>
                    </div>
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                      <Heart className="text-white" size={32} />
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Clock className="text-white/60" size={16} />
                        <span className="text-white/80">~30 сек</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Shield className="text-white/60" size={16} />
                        <span className="text-white/80">100% анонимно</span>
                      </div>
                    </div>
                    <Button
                      onClick={() => setLocation("/checkin")}
                      className="bg-white text-primary hover:bg-white/90 shadow-lg"
                      data-testid="button-start-checkin"
                    >
                      Пройти чекин
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white shadow-xl">
                <CardContent className="p-8">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-2xl font-bold mb-2">Спасибо за ваш вклад!</h3>
                      <p className="text-white/80 text-lg">Вы уже прошли чекин на этой неделе. Следующий будет доступен в пятницу.</p>
                    </div>
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                      <CheckCircle className="text-white" size={32} />
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="text-white/60" size={16} />
                        <span className="text-white/80">Следующий: пятница</span>
                      </div>
                    </div>
                    <Button
                      onClick={() => setLocation("/energy-chart")}
                      className="bg-white text-green-600 hover:bg-white/90 shadow-lg"
                      data-testid="button-view-dynamics"
                    >
                      Посмотреть свою динамику энергии
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          
          {/* Status Card */}
          <Card className="shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-foreground">Статус участия</h3>
                <BarChart3 className="text-muted-foreground" size={20} />
              </div>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Чекины в этом месяце</span>
                    <span className="font-medium text-foreground" data-testid="monthly-checkins">
                      {Array.isArray(energyData) ? energyData.length : 0}/4
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary rounded-full h-2 transition-all duration-500" 
                      style={{ width: `${Math.min(((Array.isArray(energyData) ? energyData.length : 0) / 4) * 100, 100)}%` }}
                    />
                  </div>
                </div>
                
                <div className="flex items-center justify-between py-3 border-t border-border">
                  <span className="text-sm text-muted-foreground">Следующий чекин</span>
                  <span className="text-sm font-medium text-foreground" data-testid="next-checkin">
                    Пятница
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Personal Energy Chart */}
        <div className="mt-8">
          <Card className="shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-semibold text-foreground">Ваша динамика энергии</h3>
                  <p className="text-muted-foreground">Только вы видите эти данные</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Lock className="text-muted-foreground" size={16} />
                  <span className="text-xs text-muted-foreground">Приватно</span>
                </div>
              </div>
              
              {/* Chart placeholder or data */}
              <div className="h-64 bg-muted rounded-xl flex items-center justify-center">
                {!energyData || !Array.isArray(energyData) || energyData.length === 0 ? (
                  <div className="text-center" data-testid="empty-chart">
                    <TrendingUp className="text-muted-foreground mx-auto mb-4" size={48} />
                    <p className="text-muted-foreground">График появится после первого чекина</p>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center" data-testid="energy-chart-preview">
                    <Button
                      variant="outline"
                      onClick={() => setLocation("/energy-chart")}
                      className="flex items-center space-x-2"
                    >
                      <TrendingUp size={16} />
                      <span>Посмотреть подробную динамику</span>
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Energy levels legend */}
              <div className="mt-6 flex items-center justify-center space-x-6">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-xs text-muted-foreground">Высокая</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-xs text-muted-foreground">Средняя</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                  <span className="text-xs text-muted-foreground">Низкая</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-xs text-muted-foreground">Критическая</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Community Feedback Section */}
        <div className="mt-8">
          <Card 
            className="shadow-lg cursor-pointer hover:shadow-xl transition-shadow bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800"
            onClick={() => setLocation("/feedbacks")}
            data-testid="feedbacks-card"
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <MessageSquare className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">Лента отзывов команды</h3>
                    <p className="text-sm text-muted-foreground">Делитесь идеями и поддерживайте коллег анонимно</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="border-purple-300 dark:border-purple-700 hover:bg-purple-100 dark:hover:bg-purple-900/30"
                  data-testid="button-view-feedbacks"
                >
                  Перейти
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity & Tips */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* Recent Activity */}
          <Card className="shadow-lg">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Последняя активность</h3>
              <div className="space-y-4">
                {energyData && Array.isArray(energyData) && energyData.length > 0 ? (
                  energyData.slice(0, 3).map((item: any, index: number) => (
                    <div key={index} className="flex items-center space-x-4 p-3 rounded-lg bg-muted">
                      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                        <CheckCircle className="text-white" size={16} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Чекин пройден</p>
                        <p className="text-xs text-muted-foreground">
                          {item.date ? new Date(item.date).toLocaleDateString('ru-RU') : item.week}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8" data-testid="no-activity">
                    <p className="text-muted-foreground">Активности пока нет</p>
                    <p className="text-sm text-muted-foreground mt-1">Пройдите первый чекин, чтобы увидеть историю</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Weekly Tips - показываем только после чекина */}
          {hasCheckedInThisWeek ? (
            <div className="flex flex-col">
              <WeeklyTips />
            </div>
          ) : (
            <Card className="shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Персональные советы</h3>
                  <span className="text-2xl">💡</span>
                </div>
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-2">Пройдите чекин, чтобы получить</p>
                  <p className="text-sm text-muted-foreground">персональные советы для улучшения самочувствия</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
