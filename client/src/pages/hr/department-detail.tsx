import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, TrendingUp, Users, BarChart3, Shield } from "lucide-react";
import { useLocation, useParams } from "wouter";

export default function DepartmentDetail() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const departmentId = params.id;

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ["/api/hr/department", departmentId, "analytics"],
    enabled: !!departmentId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/3" />
            <div className="h-64 bg-muted rounded" />
            <div className="h-48 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="department-detail">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button
              onClick={() => setLocation("/hr/dashboard")}
              variant="ghost"
              className="flex items-center space-x-2 mb-4"
              data-testid="button-back-to-dashboard"
            >
              <ArrowLeft size={16} />
              <span>Назад к дашборду</span>
            </Button>
            <h1 className="text-2xl font-bold text-foreground">Аналитика отдела</h1>
            <p className="text-muted-foreground">Детальная статистика и тренды</p>
          </div>
        </div>

        {analyticsData && analyticsData.employeeCount >= 5 ? (
          <>
            {/* Department Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm">Сотрудников</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="dept-employee-count">
                        {analyticsData.employeeCount}
                      </p>
                    </div>
                    <Users className="text-primary" size={24} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm">Индекс здоровья</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="dept-health-index">
                        {analyticsData.healthIndex || "—"}
                      </p>
                    </div>
                    <BarChart3 className="text-secondary" size={24} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm">Всего ответов</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="total-responses">
                        {analyticsData.feedback?.length || 0}
                      </p>
                    </div>
                    <TrendingUp className="text-accent" size={24} />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Health Trend Chart */}
            <Card className="shadow-xl mb-8">
              <CardContent className="p-8">
                <h3 className="text-xl font-semibold text-foreground mb-6">
                  Динамика индекса здоровья
                </h3>
                <div className="h-64 bg-muted rounded-xl flex items-center justify-center">
                  <div className="text-center" data-testid="trend-chart-placeholder">
                    <TrendingUp className="text-muted-foreground mx-auto mb-4" size={48} />
                    <p className="text-muted-foreground">График динамики за последние 3-6 месяцев</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Risk Factors */}
            <Card className="shadow-lg">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-6">Факторы риска отдела</h3>
                <div className="space-y-4">
                  {analyticsData.riskFactors?.map((factor: any, index: number) => (
                    <div 
                      key={factor.name}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted"
                      data-testid={`risk-factor-${index}`}
                    >
                      <div>
                        <h4 className="font-medium text-foreground">{factor.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          Средняя оценка по отделу
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-foreground">
                          {factor.score ? factor.score.toFixed(1) : "—"}
                        </p>
                        <p className={`text-xs font-medium ${
                          factor.risk === "high" ? "text-red-600" :
                          factor.risk === "medium" ? "text-yellow-600" :
                          "text-green-600"
                        }`}>
                          {factor.risk === "high" ? "Высокий риск" :
                           factor.risk === "medium" ? "Средний риск" :
                           "Низкий риск"}
                        </p>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">Недостаточно данных для анализа факторов риска</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card className="shadow-lg">
            <CardContent className="p-8 text-center">
              <Shield className="text-muted-foreground mx-auto mb-4" size={64} />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Недостаточно данных для отображения
              </h3>
              <p className="text-muted-foreground mb-6">
                Статистика отображается только для отделов с 5 или более участниками для защиты анонимности.
              </p>
              <div className="text-sm text-muted-foreground">
                Текущее количество сотрудников: {analyticsData?.employeeCount || 0}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
