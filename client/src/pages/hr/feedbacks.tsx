import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { MessageSquare, Filter, Sparkles, ThumbsUp, Heart, CheckCircle, Clock, EyeOff } from "lucide-react";
import { FEEDBACK_CATEGORIES, FEEDBACK_CATEGORY_LABELS, FEEDBACK_STATUSES, type Feedback, type FeedbackStatus } from "@shared/schema";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

export default function HRFeedbacks() {
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");

  const { data: departments = [] } = useQuery({
    queryKey: ["/api/hr/departments"],
  });

  const { data: feedbacks = [], isLoading } = useQuery<Feedback[]>({
    queryKey: ["/api/hr/feedbacks", selectedCategory, selectedStatus, selectedDepartment],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory && selectedCategory !== "all") params.append("category", selectedCategory);
      if (selectedStatus && selectedStatus !== "all") params.append("status", selectedStatus);
      if (selectedDepartment && selectedDepartment !== "all") params.append("departmentId", selectedDepartment);
      const response = await fetch(`/api/hr/feedbacks?${params}`);
      if (!response.ok) throw new Error("Failed to fetch feedbacks");
      return response.json();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: FeedbackStatus }) => {
      return apiRequest("PATCH", `/api/hr/feedbacks/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/feedbacks"] });
      toast({ title: "Статус обновлен" });
    },
  });

  const getStatusBadge = (status: string) => {
    const config: any = {
      new: { label: "Новый", icon: MessageSquare },
      in_progress: { label: "В работе", icon: Clock },
      resolved: { label: "Решено", icon: CheckCircle },
      hidden: { label: "Скрыто", icon: EyeOff },
    };
    const Icon = config[status]?.icon || MessageSquare;
    return <Badge className="gap-1"><Icon size={12} />{config[status]?.label || "Новый"}</Badge>;
  };

  const stats = {
    total: feedbacks.length,
    new: feedbacks.filter((f: any) => f.status === 'new').length,
    resolved: feedbacks.filter((f: any) => f.status === 'resolved').length,
    withSolution: feedbacks.filter((f: any) => f.hasSolution).length,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-3xl font-medium text-slate-900">Отзывы команды</h1>
          <p className="text-slate-600 text-lg mt-2">Анализируйте обратную связь и улучшайте рабочую среду</p>
        </div>

        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-6">
              <p className="text-slate-500 text-sm mb-1">Всего</p>
              <p className="text-2xl font-semibold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-6">
              <p className="text-slate-500 text-sm mb-1">Новых</p>
              <p className="text-2xl font-semibold text-blue-600">{stats.new}</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-6">
              <p className="text-slate-500 text-sm mb-1">Решено</p>
              <p className="text-2xl font-semibold text-emerald-600">{stats.resolved}</p>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-6">
              <p className="text-slate-500 text-sm mb-1">С решением</p>
              <p className="text-2xl font-semibold text-purple-600">{stats.withSolution}</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white border-slate-200 shadow-sm mb-8">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <Filter className="text-slate-500" size={20} />
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="Все категории" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все категории</SelectItem>
                  {Object.entries(FEEDBACK_CATEGORY_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={FEEDBACK_CATEGORIES[key as keyof typeof FEEDBACK_CATEGORIES]}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Все статусы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value={FEEDBACK_STATUSES.NEW}>Новые</SelectItem>
                  <SelectItem value={FEEDBACK_STATUSES.IN_PROGRESS}>В работе</SelectItem>
                  <SelectItem value={FEEDBACK_STATUSES.RESOLVED}>Решено</SelectItem>
                </SelectContent>
              </Select>
              {(selectedCategory !== "all" || selectedStatus !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSelectedStatus("all");
                    setSelectedDepartment("all");
                  }}
                  className="text-slate-600 hover:text-slate-900"
                >
                  Сбросить
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="text-center py-12"><p className="text-slate-500">Загрузка...</p></div>
        ) : feedbacks.length === 0 ? (
          <Card className="bg-white border-slate-200 shadow-sm">
            <CardContent className="p-12 text-center">
              <MessageSquare className="mx-auto mb-4 text-slate-400" size={48} />
              <p className="text-slate-500">Отзывов пока нет</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((feedback: any) => (
              <Card key={feedback.id} className="bg-white border-slate-200 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {getStatusBadge(feedback.status)}
                      <span className="text-sm text-slate-700">
                        {FEEDBACK_CATEGORY_LABELS[feedback.category as keyof typeof FEEDBACK_CATEGORY_LABELS]}
                      </span>
                      {feedback.hasSolution && (
                        <Badge variant="outline" className="gap-1 bg-emerald-50 text-emerald-700">
                          <Sparkles size={12} />С решением
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-slate-500">
                      {format(new Date(feedback.createdAt || new Date()), "d MMM, HH:mm", { locale: ru })}
                    </span>
                  </div>
                  <p className="text-slate-700 mb-4">{feedback.text}</p>
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex gap-6">
                      <div className="flex items-center gap-2">
                        <ThumbsUp size={16} className="text-blue-500" />
                        <span className="text-sm">{feedback.likes}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Heart size={16} className="text-red-500" />
                        <span className="text-sm">{feedback.hearts}</span>
                      </div>
                    </div>
                    <Select
                      value={feedback.status}
                      onValueChange={(value) => updateStatusMutation.mutate({ id: feedback.id, status: value as FeedbackStatus })}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={FEEDBACK_STATUSES.NEW}>Новый</SelectItem>
                        <SelectItem value={FEEDBACK_STATUSES.IN_PROGRESS}>В работе</SelectItem>
                        <SelectItem value={FEEDBACK_STATUSES.RESOLVED}>Решено</SelectItem>
                        <SelectItem value={FEEDBACK_STATUSES.HIDDEN}>Скрыть</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
