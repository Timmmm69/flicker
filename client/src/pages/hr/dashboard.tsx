import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HealthIndexChart } from "@/components/charts/health-index-chart";
import { 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  Building, 
  Copy,
  CheckCircle,
  Clock,
  Plus,
  ArrowUp,
  ArrowDown,
  Minus,
  Settings,
  BarChart3,
  MessageSquare,
  Heart
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function HRDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ["/api/hr/dashboard"],
  });

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      toast({
        title: "Скопировано!",
        description: "Инвайт-код скопирован в буфер обмена",
      });
    });
  };

  // FBI interpretation: higher values = higher burnout risk
  const getHealthColor = (fbi: number | null) => {
    if (fbi === null) return "bg-slate-400";
    if (fbi >= 70) return "bg-red-500"; // critical burnout
    if (fbi >= 50) return "bg-orange-500"; // high burnout
    if (fbi >= 30) return "bg-amber-400"; // medium burnout
    if (fbi >= 10) return "bg-lime-400"; // low burnout
    return "bg-emerald-500"; // healthy
  };

  const getHealthLabel = (fbi: number | null) => {
    if (fbi === null) return "Недостаточно данных";
    if (fbi >= 70) return "Критическое";
    if (fbi >= 50) return "Высокое";
    if (fbi >= 30) return "Среднее";
    if (fbi >= 10) return "Низкое";
    return "Здоровье";
  };

  const getTrendIcon = (dept: any) => {
    // This would be based on historical data comparison
    const trend = Math.random() > 0.5 ? "up" : Math.random() > 0.5 ? "down" : "stable";
    
    switch (trend) {
      case "up":
        return <ArrowUp className="text-emerald-500" size={14} />;
      case "down":
        return <ArrowDown className="text-red-400" size={14} />;
      default:
        return <Minus className="text-slate-400" size={14} />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-32 bg-white rounded-xl border border-slate-200" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="hr-dashboard">
      <Header />
      
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-12">
          <div className="space-y-2">
            <h1 className="text-3xl font-medium text-slate-900">Пульс компании</h1>
            <p className="text-slate-600 text-lg leading-relaxed max-w-2xl">
              Отслеживайте благополучие команды и выявляйте зоны для улучшений на основе данных
            </p>
          </div>
          <Button
            onClick={() => setLocation("/hr/employees")}
            className="bg-slate-900 hover:bg-slate-800 text-white border-0 shadow-sm px-6 py-2.5 text-sm font-medium"
            data-testid="button-manage-employees"
          >
            <Plus size={16} className="mr-2" />
            Управление командой
          </Button>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="bg-white border-slate-200 shadow-sm hover:shadow-md transition-all duration-200">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                    <Users className="text-blue-600" size={20} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 text-sm font-medium">Сотрудников</p>
                  <p className="text-2xl font-semibold text-slate-900" data-testid="total-employees">
                    {(dashboardData as any)?.totalEmployees || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white border-slate-200 shadow-sm hover:shadow-md transition-all duration-200">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                    <TrendingUp className="text-emerald-600" size={20} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 text-sm font-medium">Участие в чекинах</p>
                  <p className="text-2xl font-semibold text-slate-900" data-testid="participation-rate">
                    {(dashboardData as any)?.participationRate || 0}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white border-slate-200 shadow-sm hover:shadow-md transition-all duration-200">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
                    <Building className="text-amber-600" size={20} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 text-sm font-medium">Активных отделов</p>
                  <p className="text-2xl font-semibold text-slate-900" data-testid="departments-with-data">
                    {(dashboardData as any)?.departments?.filter((d: any) => d.healthIndex !== null).length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-slate-200 shadow-sm hover:shadow-md transition-all duration-200">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                    <Building className="text-purple-600" size={20} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500 text-sm font-medium">Всего отделов</p>
                  <p className="text-2xl font-semibold text-slate-900" data-testid="total-departments">
                    {(dashboardData as any)?.departmentCount || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Company Health Index */}
        <Card className="bg-white border-slate-200 shadow-sm mb-12">
          <CardContent className="p-8">
            <div className="text-center mb-10">
              <h2 className="text-xl font-semibold text-slate-900 mb-2">Индекс риска выгорания</h2>
              <p className="text-slate-600 text-base leading-relaxed">
                Агрегированная оценка состояния всех отделов компании
              </p>
            </div>
            
            <div className="flex items-center justify-center">
              <HealthIndexChart 
                value={(dashboardData as any)?.departments?.reduce((sum: number, dept: any) => 
                  sum + (dept.healthIndex || 0), 0) / 
                  ((dashboardData as any)?.departments?.filter((d: any) => d.healthIndex !== null).length || 1) || 0
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* Departments Overview */}
        <Card className="bg-white border-slate-200 shadow-sm mb-12">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="space-y-1">
                <h3 className="text-xl font-semibold text-slate-900">Состояние отделов</h3>
                <p className="text-slate-600">Отсортировано по уровню внимания</p>
              </div>
              <div className="flex items-center space-x-2 text-sm text-slate-500">
                <AlertTriangle size={16} />
                <span>Данные за последний месяц</span>
              </div>
            </div>
            
            <div className="space-y-4">
              {(dashboardData as any)?.departments?.map((dept: any, index: number) => (
                <Card 
                  key={dept.id} 
                  className={`cursor-pointer hover:shadow-sm transition-all duration-200 border-l-4 ${
                    dept.healthIndex === null ? "border-l-slate-300" :
                    dept.healthIndex >= 70 ? "border-l-red-500" :
                    dept.healthIndex >= 50 ? "border-l-orange-500" :
                    dept.healthIndex >= 30 ? "border-l-amber-400" :
                    dept.healthIndex >= 10 ? "border-l-lime-400" :
                    "border-l-emerald-400"
                  } border-r-0 border-t-0 border-b-0 bg-white hover:bg-slate-50`}
                  onClick={() => setLocation(`/hr/department/${dept.id}`)}
                  data-testid={`department-card-${index}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                          <Building className="text-slate-600" size={20} />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-medium text-slate-900 text-base">{dept.name}</h4>
                          <p className="text-sm text-slate-500">
                            {dept.employeeCount} сотрудников
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-6">
                        <div className="text-right space-y-1">
                          <div className="flex items-center space-x-2">
                            <div className={`w-2.5 h-2.5 ${getHealthColor(dept.healthIndex)} rounded-full`} />
                            <span className="text-sm font-medium text-slate-900">
                              {dept.healthIndex !== null ? `${dept.healthIndex}%` : "—"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {getHealthLabel(dept.healthIndex)}
                          </p>
                        </div>
                        
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center">
                            {getTrendIcon(dept)}
                          </div>
                          <div className="flex items-center space-x-2">
                            <code className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-1 rounded">
                              {dept.inviteCode}
                            </code>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-slate-100"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyInviteCode(dept.inviteCode);
                              }}
                              data-testid={`copy-invite-${index}`}
                            >
                              <Copy size={14} className="text-slate-500" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) || (
                <div className="text-center py-16" data-testid="no-departments">
                  <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <Building className="text-slate-400" size={32} />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Создайте первый отдел</h3>
                  <p className="text-slate-600 mb-6 max-w-sm mx-auto">
                    Начните организовывать свою команду, создав отделы и пригласив сотрудников
                  </p>
                  <Button 
                    onClick={() => setLocation("/hr/employees")}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-6"
                  >
                    Создать отдел
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="space-y-4 mb-6">
          <h3 className="text-lg font-semibold text-slate-900">Быстрые действия</h3>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card 
            className="cursor-pointer bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200" 
            onClick={() => setLocation("/hr/employees")}
          >
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mx-auto">
                <Users className="text-blue-600" size={24} />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-slate-900">Управление командой</h4>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Создавайте отделы, приглашайте сотрудников и управляйте структурой
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card 
            className="cursor-pointer bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200" 
            onClick={() => setLocation("/hr/risk-analysis")}
          >
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mx-auto">
                <BarChart3 className="text-amber-600" size={24} />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-slate-900">Анализ факторов риска</h4>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Глубокий анализ по всем метрикам и факторам благополучия
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card 
            className="cursor-pointer bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200" 
            onClick={() => setLocation("/hr/feedbacks")}
          >
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mx-auto">
                <MessageSquare className="text-purple-600" size={24} />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-slate-900">Отзывы команды</h4>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Анализируйте обратную связь и улучшайте рабочую среду
                </p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200" 
            onClick={() => setLocation("/hr/help-requests")}
          >
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center mx-auto">
                <Heart className="text-orange-600" size={24} />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-slate-900">Запросы помощи</h4>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Сотрудники, которым нужна поддержка HR
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}