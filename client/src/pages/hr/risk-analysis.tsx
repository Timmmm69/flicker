import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { TrendChart } from "@/components/charts/trend-chart";
import { DistributionChart } from "@/components/charts/distribution-chart";
import { 
  AlertTriangle, 
  BarChart3, 
  Filter, 
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Database
} from "lucide-react";

const riskFactors = [
  { 
    id: "clarity", 
    name: "Ясность", 
    description: "Понимание процессов и задач",
    icon: "🎯"
  },
  { 
    id: "recognition", 
    name: "Признание", 
    description: "Оценка вклада сотрудников",
    icon: "🏆"
  },
  { 
    id: "meaning", 
    name: "Смысл", 
    description: "Понимание влияния работы на общий успех",
    icon: "💡"
  },
  { 
    id: "control", 
    name: "Контроль", 
    description: "Автономность в рабочих процессах",
    icon: "🎛️"
  },
  { 
    id: "teamCohesion", 
    name: "Сплочённость", 
    description: "Командная работа и взаимодействие",
    icon: "🤝"
  },
  { 
    id: "lifeBalance", 
    name: "Баланс", 
    description: "Баланс между работой и личной жизнью",
    icon: "⚖️"
  },
  { 
    id: "psychologicalSafety", 
    name: "Безопасность", 
    description: "Психологическая безопасность в команде",
    icon: "🛡️"
  },
  { 
    id: "energy", 
    name: "Энергия", 
    description: "Энергетический баланс от работы",
    icon: "⚡"
  }
] as const;

type FactorId = typeof riskFactors[number]["id"];

interface TrendsResponse {
  hasEnoughData: boolean;
  lifetimeResponses: number;
  trends: {
    date: string;
    weekYear: string;
    count: number;
    avgClarity: number;
    avgRecognition: number;
    avgMeaning: number;
    avgControl: number;
    avgEnergy: number;
    avgTeamCohesion: number;
    avgLifeBalance: number;
    avgPsychologicalSafety: number;
  }[];
  periodDays?: number;
}

interface RiskAnalysisData {
  periodDays: number;
  totalDepartments: number;
  analyzedDepartments: number;
  insufficientDataDepartments: number;
  data: {
    departmentId: string;
    departmentName: string;
    employeeCount: number;
    hasEnoughData: boolean;
    stats: {
      count: number;
      avgClarity: number;
      avgRecognition: number;
      avgMeaning: number;
      avgControl: number;
      avgEnergy: number;
      avgTeamCohesion: number;
      avgLifeBalance: number;
      avgPsychologicalSafety: number;
    };
    distribution: {
      clarity: Record<string, { count: number; percentage: number }>;
      recognition: Record<string, { count: number; percentage: number }>;
      meaning: Record<string, { count: number; percentage: number }>;
      control: Record<string, { count: number; percentage: number }>;
      energy: Record<string, { count: number; percentage: number; label?: string }>;
      teamCohesion: Record<string, { count: number; percentage: number }>;
      lifeBalance: Record<string, { count: number; percentage: number }>;
      psychologicalSafety: Record<string, { count: number; percentage: number }>;
      totalResponses: number;
    };
    riskFactors: any;
  }[];
  insufficientDataInfo: {
    departmentId: string;
    departmentName: string;
    employeeCount: number;
    message: string;
  }[];
}

export default function RiskAnalysis() {
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("30");

  const { data: departments } = useQuery<any[]>({
    queryKey: ["/api/hr/departments"],
  });

  const { 
    data: analysisData, 
    isLoading: isAnalysisLoading,
    error: analysisError,
    refetch: refetchAnalysis
  } = useQuery<RiskAnalysisData>({
    queryKey: [`/api/hr/risk-analysis?departmentId=${selectedDepartment}&periodDays=${selectedPeriod}`],
  });
  
  // Fetch weekly trends for charts
  const {
    data: trendsData,
    isLoading: isTrendsLoading,
    error: trendsError,
  } = useQuery<TrendsResponse>({
    queryKey: [`/api/hr/risk-analysis/trends?departmentId=${selectedDepartment}&periodDays=${selectedPeriod}`],
    enabled: !!selectedDepartment,
  });

  const getRiskLevel = (score: number, factor: FactorId) => {
    if (factor === "energy") {
      // Energy scale is -100 to +100
      if (score < -30) return { level: "high", label: "Критический", color: "text-red-600" };
      if (score < 30) return { level: "medium", label: "Требует внимания", color: "text-yellow-600" };
      return { level: "low", label: "Хорошо", color: "text-green-600" };
    } else {
      // Regular 1-5 scale
      if (score < 2.5) return { level: "high", label: "Высокий риск", color: "text-red-600" };
      if (score < 3.5) return { level: "medium", label: "Средний риск", color: "text-yellow-600" };
      return { level: "low", label: "Низкий риск", color: "text-green-600" };
    }
  };

  const getTrendDataForFactor = (factor: FactorId) => {
    if (!trendsData?.trends || trendsData.trends.length === 0) {
      return [];
    }
    
    // Map the factor name to the corresponding field in the API response
    const factorFieldMap: Record<FactorId, keyof TrendsResponse['trends'][0]> = {
      'clarity': 'avgClarity',
      'recognition': 'avgRecognition',
      'meaning': 'avgMeaning',
      'control': 'avgControl',
      'teamCohesion': 'avgTeamCohesion',
      'lifeBalance': 'avgLifeBalance',
      'psychologicalSafety': 'avgPsychologicalSafety',
      'energy': 'avgEnergy',
    };
    
    const fieldName = factorFieldMap[factor];
    
    // Transform API data into chart format
    return trendsData.trends.map(week => ({
      date: week.date,
      value: (week[fieldName] as number) || 0,
      weekYear: week.weekYear,
    }));
  };

  // Loading state
  if (isAnalysisLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <RefreshCw className="animate-spin text-slate-400 mx-auto mb-4" size={32} />
              <p className="text-slate-600">Загрузка данных анализа...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (analysisError) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="max-w-7xl mx-auto px-6 py-12">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="text-red-500 mx-auto mb-4" size={48} />
              <h3 className="text-lg font-semibold text-red-900 mb-2">Ошибка загрузки данных</h3>
              <p className="text-red-700 mb-4">
                Не удалось загрузить данные анализа рисков. Попробуйте обновить страницу.
              </p>
              <Button 
                onClick={() => refetchAnalysis()}
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-100"
              >
                Попробовать снова
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Select appropriate data based on department filter
  const getSelectedDepartmentData = () => {
    if (!analysisData?.data?.length) return null;
    
    if (selectedDepartment === "all") {
      // Aggregate data from all departments
      const allDepartments = analysisData.data;
      const totalResponses = allDepartments.reduce((sum, dept) => sum + (dept.stats?.count || 0), 0);
      
      if (totalResponses === 0) return null;
      
      // Calculate weighted averages across all departments
      const aggregatedStats = {
        count: totalResponses,
        avgClarity: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgClarity || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgRecognition: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgRecognition || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgMeaning: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgMeaning || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgControl: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgControl || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgEnergy: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgEnergy || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgTeamCohesion: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgTeamCohesion || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgLifeBalance: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgLifeBalance || 0) * (dept.stats?.count || 0), 0) / totalResponses,
        avgPsychologicalSafety: allDepartments.reduce((sum, dept) => 
          sum + (dept.stats?.avgPsychologicalSafety || 0) * (dept.stats?.count || 0), 0) / totalResponses,
      };
      
      // Aggregate distribution data
      const aggregatedDistribution = {
        clarity: {} as Record<string, {count: number, percentage: number}>,
        recognition: {} as Record<string, {count: number, percentage: number}>,
        meaning: {} as Record<string, {count: number, percentage: number}>,
        control: {} as Record<string, {count: number, percentage: number}>,
        energy: {} as Record<string, {count: number, percentage: number, label?: string}>,
        teamCohesion: {} as Record<string, {count: number, percentage: number}>,
        lifeBalance: {} as Record<string, {count: number, percentage: number}>,
        psychologicalSafety: {} as Record<string, {count: number, percentage: number}>,
        totalResponses,
      };
      
      // Aggregate each factor's distribution
      const factors = ['clarity', 'recognition', 'meaning', 'control', 'energy', 'teamCohesion', 'lifeBalance', 'psychologicalSafety'] as const;
      factors.forEach(factor => {
        const allKeys = new Set<string>();
        allDepartments.forEach(dept => {
          if (dept.distribution?.[factor]) {
            Object.keys(dept.distribution[factor]).forEach(key => allKeys.add(key));
          }
        });
        
        allKeys.forEach(key => {
          const totalCount = allDepartments.reduce((sum, dept) => 
            sum + (dept.distribution?.[factor]?.[key]?.count || 0), 0);
          const percentage = totalResponses > 0 ? Math.round((totalCount / totalResponses) * 100) : 0;
          
          // Preserve label for energy factor
          const deptWithLabel = allDepartments.find(dept => 
            dept.distribution?.[factor]?.[key] && 'label' in (dept.distribution[factor][key] || {})
          );
          const label = deptWithLabel?.distribution?.[factor]?.[key]?.['label' as keyof typeof deptWithLabel.distribution[typeof factor][typeof key]];
          
          if (factor === 'energy' && label) {
            aggregatedDistribution[factor][key] = {
              count: totalCount,
              percentage,
              label: String(label)
            } as any;
          } else {
            aggregatedDistribution[factor][key] = {
              count: totalCount,
              percentage,
            } as any;
          }
        });
      });
      
      return {
        departmentId: "all",
        departmentName: "Вся компания",
        employeeCount: allDepartments.reduce((sum, dept) => sum + dept.employeeCount, 0),
        hasEnoughData: true,
        stats: aggregatedStats,
        distribution: aggregatedDistribution,
        riskFactors: null,
      };
    } else {
      // Find specific department
      return analysisData.data.find(dept => dept.departmentId === selectedDepartment) || null;
    }
  };
  
  const aggregatedData = getSelectedDepartmentData();

  return (
    <div className="min-h-screen bg-slate-50" data-testid="risk-analysis">
      <Header />
      
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Page Header */}
        <div className="mb-12">
          <h1 className="text-3xl font-medium text-slate-900 mb-2">
            Детальный анализ факторов риска
          </h1>
          <p className="text-slate-600 text-lg leading-relaxed">
            Глубокий количественный анализ по каждому из пяти диагностических вопросов
          </p>
        </div>

        {/* Filters */}
        <Card className="bg-white border-slate-200 shadow-sm mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-lg">
              <Filter size={20} />
              <span>Параметры анализа</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="department-filter" className="text-sm font-medium text-slate-700">
                  Отдел для анализа
                </Label>
                <Select
                  value={selectedDepartment}
                  onValueChange={setSelectedDepartment}
                >
                  <SelectTrigger data-testid="select-department" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Вся компания</SelectItem>
                    {departments?.map((dept: any) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="period-filter" className="text-sm font-medium text-slate-700">
                  Период анализа
                </Label>
                <Select
                  value={selectedPeriod}
                  onValueChange={setSelectedPeriod}
                >
                  <SelectTrigger data-testid="select-period" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">Последняя неделя</SelectItem>
                    <SelectItem value="14">2 недели</SelectItem>
                    <SelectItem value="21">3 недели</SelectItem>
                    <SelectItem value="28">4 недели</SelectItem>
                    <SelectItem value="30">Последние 30 дней</SelectItem>
                    <SelectItem value="56">8 недель</SelectItem>
                    <SelectItem value="84">12 недель</SelectItem>
                    <SelectItem value="90">3 месяца</SelectItem>
                    <SelectItem value="180">6 месяцев</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Analysis Summary */}
            {analysisData && (
              <div className="mt-6 pt-6 border-t border-slate-200">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                  <div className="text-center p-3 bg-slate-50 rounded-lg">
                    <div className="text-2xl font-semibold text-slate-900">
                      {analysisData.analyzedDepartments}
                    </div>
                    <div className="text-slate-600">Отделов с данными</div>
                  </div>
                  <div className="text-center p-3 bg-slate-50 rounded-lg">
                    <div className="text-2xl font-semibold text-slate-900">
                      {aggregatedData?.stats?.count || 0}
                    </div>
                    <div className="text-slate-600">Всего ответов</div>
                  </div>
                  <div className="text-center p-3 bg-slate-50 rounded-lg">
                    <div className="text-2xl font-semibold text-slate-900">
                      {analysisData.periodDays}
                    </div>
                    <div className="text-slate-600">Дней анализа</div>
                  </div>
                  <div className="text-center p-3 bg-slate-50 rounded-lg">
                    <div className="text-2xl font-semibold text-slate-900">
                      {analysisData?.insufficientDataDepartments || 0}
                    </div>
                    <div className="text-slate-600">Недостаточно данных</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* No Data State */}
        {(!analysisData?.data || analysisData.data.length === 0) && (
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-12 text-center">
              <Database className="text-slate-400 mx-auto mb-4" size={48} />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Нет данных для анализа</h3>
              <p className="text-slate-600 mb-4">
                {(analysisData?.insufficientDataDepartments || 0) > 0 
                  ? "В выбранных отделах недостаточно данных для анализа. Минимум 5 сотрудников должны пройти чекин."
                  : "Нет чекинов за выбранный период. Попробуйте увеличить период или проверьте другие отделы."
                }
              </p>
              {analysisData?.insufficientDataInfo && analysisData.insufficientDataInfo.length > 0 && (
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <h4 className="font-medium text-amber-900 mb-2">Отделы с недостатком данных:</h4>
                  <ul className="text-sm text-amber-800 space-y-1">
                    {analysisData.insufficientDataInfo.map((dept) => (
                      <li key={dept.departmentId}>
                        <strong>{dept.departmentName}</strong>: {dept.employeeCount} сотрудников
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Risk Factors Analysis */}
        {aggregatedData && (
          <Accordion type="single" collapsible className="space-y-6">
            {riskFactors.map((factor, index) => {
              const factorStats = aggregatedData.stats || {};
              const factorDistribution = aggregatedData.distribution?.[factor.id] || {};
              
              // Get average score for this factor with safe fallback
              const avgFieldMap: Record<FactorId, string> = {
                'clarity': 'avgClarity',
                'recognition': 'avgRecognition', 
                'meaning': 'avgMeaning',
                'control': 'avgControl',
                'teamCohesion': 'avgTeamCohesion',
                'lifeBalance': 'avgLifeBalance',
                'psychologicalSafety': 'avgPsychologicalSafety',
                'energy': 'avgEnergy'
              };
              
              const fieldName = avgFieldMap[factor.id] as keyof typeof factorStats;
              const rawValue = factorStats[fieldName];
              const avgScore = rawValue ? Number(rawValue) : 0;
              
              const risk = getRiskLevel(avgScore, factor.id);
              const trendData = getTrendDataForFactor(factor.id);
              
              return (
                <Card key={factor.id} className="bg-white border-slate-200 shadow-sm">
                  <AccordionItem value={factor.id} className="border-0">
                    <CardHeader className="pb-4">
                      <AccordionTrigger 
                        className="hover:no-underline"
                        data-testid={`factor-trigger-${index}`}
                      >
                        <div className="flex items-center justify-between w-full mr-4">
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-2xl">
                              {factor.icon}
                            </div>
                            <div className="text-left">
                              <CardTitle className="text-xl font-semibold text-slate-900">
                                {factor.name}
                              </CardTitle>
                              <p className="text-sm text-slate-600 mt-1">
                                {factor.description}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-6">
                            <div className="text-right">
                              <p className="text-2xl font-bold text-slate-900">
                                {factor.id === "energy" ? 
                                  `${avgScore > 0 ? '+' : ''}${Number(avgScore).toFixed(0)}` : 
                                  `${Number(avgScore).toFixed(1)}/5`
                                }
                              </p>
                              <Badge 
                                variant={risk.level === "high" ? "destructive" : 
                                         risk.level === "medium" ? "secondary" : "default"}
                                className="mt-1"
                              >
                                {risk.label}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </AccordionTrigger>
                    </CardHeader>
                    
                    <AccordionContent>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Trend Chart */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium text-slate-900 text-lg">
                                Динамика за период
                              </h4>
                              {trendData.length > 0 && (
                                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                                  {trendData.length} {trendData.length === 1 ? 'неделя' : trendData.length < 5 ? 'недели' : 'недель'}
                                </span>
                              )}
                            </div>
                            <div className="h-80 relative">
                              {isTrendsLoading ? (
                                <div className="absolute inset-0 flex items-center justify-center bg-slate-50 rounded-lg">
                                  <div className="text-center">
                                    <RefreshCw className="animate-spin text-slate-400 mx-auto mb-2" size={24} />
                                    <p className="text-sm text-slate-600">Загрузка данных...</p>
                                  </div>
                                </div>
                              ) : !trendsData?.hasEnoughData ? (
                                <div className="absolute inset-0 flex items-center justify-center bg-amber-50 rounded-lg border-2 border-dashed border-amber-200">
                                  <div className="text-center px-6">
                                    <Database className="text-amber-400 mx-auto mb-3" size={40} />
                                    <p className="text-sm font-medium text-amber-800 mb-1">Защита анонимности</p>
                                    <p className="text-xs text-amber-700">
                                      Для отображения аналитики требуется минимум 5 чекинов.
                                      {trendsData && ` Сейчас: ${trendsData.lifetimeResponses} из 5`}
                                    </p>
                                  </div>
                                </div>
                              ) : trendData.length === 0 ? (
                                <div className="absolute inset-0 flex items-center justify-center bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
                                  <div className="text-center px-6">
                                    <BarChart3 className="text-slate-300 mx-auto mb-3" size={40} />
                                    <p className="text-sm font-medium text-slate-600 mb-1">Нет данных за период</p>
                                    <p className="text-xs text-slate-500">
                                      Нет чекинов за выбранный период ({selectedPeriod} дней). Попробуйте увеличить период.
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <TrendChart
                                  data={trendData}
                                  factor={factor.id}
                                  height={320}
                                />
                              )}
                            </div>
                          </div>

                          {/* Distribution Chart */}
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium text-slate-900 text-lg">
                                Распределение ответов
                              </h4>
                              {aggregatedData.distribution.totalResponses > 0 && (
                                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                                  {aggregatedData.distribution.totalResponses} {aggregatedData.distribution.totalResponses === 1 ? 'ответ' : aggregatedData.distribution.totalResponses < 5 ? 'ответа' : 'ответов'}
                                </span>
                              )}
                            </div>
                            <div className="h-80">
                              <DistributionChart
                                data={factorDistribution}
                                factor={factor.id}
                                totalResponses={aggregatedData.distribution.totalResponses}
                                height={320}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Insights */}
                        <div className="mt-8 p-6 bg-slate-50 rounded-xl">
                          <div className="flex items-start space-x-3">
                            <AlertTriangle className={`${risk.color} mt-0.5`} size={20} />
                            <div className="flex-1">
                              <h5 className="font-medium text-slate-900 mb-2">
                                Рекомендации и анализ
                              </h5>
                              <div className="space-y-2 text-sm text-slate-700">
                                {risk.level === "high" && (
                                  <p>
                                    <strong>Требуется немедленное внимание.</strong> Рассмотрите проведение 
                                    индивидуальных встреч с сотрудниками и улучшение рабочих процессов. 
                                    Этот показатель значительно влияет на общее благополучие команды.
                                  </p>
                                )}
                                {risk.level === "medium" && (
                                  <p>
                                    <strong>Отслеживайте динамику.</strong> Показатель требует внимания. 
                                    Возможны улучшения через регулярную обратную связь, корректировки 
                                    процессов и дополнительную поддержку сотрудников.
                                  </p>
                                )}
                                {risk.level === "low" && (
                                  <p>
                                    <strong>Хороший показатель.</strong> Поддерживайте текущие практики 
                                    и делитесь опытом с другими отделами. Рассмотрите возможности 
                                    дальнейшего улучшения.
                                  </p>
                                )}
                                <p className="mt-2 text-xs text-slate-600">
                                  Основано на {aggregatedData.distribution.totalResponses} ответах 
                                  за последние {analysisData?.periodDays || selectedPeriod} дней.
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </AccordionContent>
                  </AccordionItem>
                </Card>
              );
            })}
          </Accordion>
        )}
      </div>
    </div>
  );
}