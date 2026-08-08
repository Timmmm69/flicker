import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Copy, Users, Building, Calendar, Settings } from "lucide-react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const createDepartmentSchema = z.object({
  name: z.string().min(1, "Название отдела обязательно"),
});

type CreateDepartmentForm = z.infer<typeof createDepartmentSchema>;

// Day mapping utilities
const getDayName = (dayNumber: number): string => {
  const days = ['', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  return days[dayNumber] || 'Пятница';
};

const getDayOptions = () => [
  { value: "1", label: "Понедельник" },
  { value: "2", label: "Вторник" },
  { value: "3", label: "Среда" },
  { value: "4", label: "Четверг" },
  { value: "5", label: "Пятница" },
  { value: "6", label: "Суббота" },
  { value: "7", label: "Воскресенье" },
];

export default function EmployeeManagement() {
  const [isCreateDepartmentOpen, setIsCreateDepartmentOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: departments, isLoading } = useQuery({
    queryKey: ["/api/hr/departments"],
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateDepartmentForm>({
    resolver: zodResolver(createDepartmentSchema),
  });

  const createDepartmentMutation = useMutation({
    mutationFn: (data: CreateDepartmentForm) => 
      apiRequest("POST", "/api/hr/departments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/departments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hr/dashboard"] });
      setIsCreateDepartmentOpen(false);
      reset();
      toast({
        title: "Отдел создан!",
        description: "Новый отдел успешно создан с уникальным инвайт-кодом",
      });
    },
    onError: async (error) => {
      const errorText = error.message;
      toast({
        title: "Ошибка",
        description: errorText || "Не удалось создать отдел",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateDepartmentForm) => {
    createDepartmentMutation.mutate(data);
  };

  const updateDepartmentMutation = useMutation({
    mutationFn: ({ departmentId, checkinDay }: { departmentId: string; checkinDay: number }) =>
      apiRequest("PATCH", `/api/hr/departments/${departmentId}`, { checkinDay }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/departments"] });
      toast({
        title: "Настройки обновлены!",
        description: "День чекина успешно изменён",
      });
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось обновить настройки",
        variant: "destructive",
      });
    },
  });


  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      toast({
        title: "Скопировано!",
        description: "Инвайт-код скопирован в буфер обмена",
      });
    });
  };

  const handleCheckinDayChange = (departmentId: string, newDay: string) => {
    const checkinDay = parseInt(newDay);
    updateDepartmentMutation.mutate({ departmentId, checkinDay });
  };

  const handleCheckinDayUpdate = (departmentId: string, newDay: string) => {
    const checkinDay = parseInt(newDay);
    updateDepartmentMutation.mutate({ departmentId, checkinDay });
  };

  return (
    <div className="min-h-screen bg-background" data-testid="employee-management">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Управление сотрудниками</h1>
            <p className="text-muted-foreground">Создавайте отделы и управляйте инвайт-кодами</p>
          </div>
          
          <Dialog open={isCreateDepartmentOpen} onOpenChange={setIsCreateDepartmentOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center space-x-2" data-testid="button-create-department">
                <Plus size={16} />
                <span>Создать отдел</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Создать новый отдел</DialogTitle>
                <DialogDescription>
                  Для нового отдела будет автоматически сгенерирован уникальный инвайт-код
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="name">Название отдела</Label>
                    <Input
                      id="name"
                      {...register("name")}
                      placeholder="Например: Маркетинг, Разработка, Продажи"
                      className="mt-2"
                      data-testid="input-department-name"
                    />
                    {errors.name && (
                      <p className="text-destructive text-sm mt-1">{errors.name.message}</p>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDepartmentOpen(false)}
                    data-testid="button-cancel-create"
                  >
                    Отмена
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting || createDepartmentMutation.isPending}
                    data-testid="button-confirm-create"
                  >
                    {isSubmitting || createDepartmentMutation.isPending ? "Создание..." : "Создать"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Departments List */}
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-muted rounded mb-4 w-1/3" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : departments && Array.isArray(departments) && departments.length > 0 ? (
          <Accordion type="single" collapsible className="space-y-4">
            {departments.map((dept: any, index: number) => (
              <Card key={dept.id} className="shadow-lg">
                <AccordionItem value={dept.id} className="border-0">
                  <CardHeader className="pb-2">
                    <AccordionTrigger className="hover:no-underline" data-testid={`department-trigger-${index}`}>
                      <div className="flex items-center justify-between w-full mr-4">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                            <Building className="text-white" size={20} />
                          </div>
                          <div className="text-left">
                            <CardTitle className="text-lg">{dept.name}</CardTitle>
                            <p className="text-sm text-muted-foreground">
                              {dept.employeeCount} сотрудников
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <div className="flex items-center space-x-2">
                              <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                                {dept.inviteCode}
                              </code>
                            </div>
                            {dept.healthIndex !== null && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Здоровье: {dept.healthIndex}%
                              </p>
                            )}
                          </div>
                          
                          {dept.healthIndex !== null && (
                            <Badge 
                              variant={
                                dept.healthIndex >= 80 ? "default" :
                                dept.healthIndex >= 60 ? "secondary" :
                                dept.healthIndex >= 40 ? "outline" : "destructive"
                              }
                            >
                              {dept.healthIndex >= 80 ? "Отлично" :
                               dept.healthIndex >= 60 ? "Хорошо" :
                               dept.healthIndex >= 40 ? "Внимание" : "Риск"}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </AccordionTrigger>
                  </CardHeader>
                  
                  <AccordionContent>
                    <CardContent className="pt-0">
                      <div className="bg-muted/50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium text-foreground">Инвайт-код отдела</h4>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyInviteCode(dept.inviteCode)}
                            className="flex items-center space-x-2"
                            data-testid={`copy-full-invite-${index}`}
                          >
                            <Copy size={14} />
                            <span>Копировать</span>
                          </Button>
                        </div>
                        <code className="text-lg bg-background px-4 py-2 rounded border block text-center font-mono tracking-wider">
                          {dept.inviteCode}
                        </code>
                        <p className="text-xs text-muted-foreground mt-2 text-center">
                          Поделитесь этим кодом с сотрудниками отдела для регистрации
                        </p>
                      </div>

                      <div className="mt-6">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium text-foreground">Статистика участия</h4>
                          {dept.employeeCount < 5 && (
                            <Badge variant="outline" className="text-xs">
                              Нужно 5+ участников для статистики
                            </Badge>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-center">
                          <div>
                            <p className="text-2xl font-bold text-foreground">{dept.employeeCount}</p>
                            <p className="text-xs text-muted-foreground">Всего сотрудников</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-foreground">
                              {dept.healthIndex !== null ? `${dept.healthIndex}%` : "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">Индекс здоровья</p>
                          </div>
                        </div>
                      </div>

                      {/* Check-in Day Settings */}
                      <div className="mt-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-2">
                            <Calendar className="text-primary" size={18} />
                            <h4 className="font-medium text-foreground">День чекина</h4>
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            ±1 день гибкости
                          </Badge>
                        </div>
                        
                        <div className="bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-lg p-4 border border-blue-100/50 dark:border-blue-800/30">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="text-sm text-muted-foreground mb-2">
                                Предпочтительный день недели для чекинов
                              </p>
                              <p className="text-xs text-muted-foreground/80">
                                Сотрудники смогут проходить чекин в выбранный день ±1 день
                              </p>
                            </div>
                            <div className="ml-4">
                              <Select
                                value={(dept.checkinDay || 5).toString()}
                                onValueChange={(value) => handleCheckinDayUpdate(dept.id, value)}
                                disabled={updateDepartmentMutation.isPending}
                              >
                                <SelectTrigger 
                                  className="w-36 bg-background/80 backdrop-blur-sm border-primary/20 hover:border-primary/40 transition-colors"
                                  data-testid={`checkin-day-select-${index}`}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {getDayOptions().map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          
                          <div className="mt-3 pt-3 border-t border-white/20 dark:border-white/10">
                            <p className="text-xs text-muted-foreground text-center">
                              Текущий день: <span className="font-medium text-foreground">{getDayName(dept.checkinDay || 5)}</span>
                            </p>
                          </div>
                        </div>
                      </div>

                      {dept.healthIndex !== null && (
                        <div className="mt-6 flex justify-center">
                          <Button
                            variant="outline"
                            onClick={() => setLocation(`/hr/department/${dept.id}`)}
                            data-testid={`view-analytics-${index}`}
                            className="flex items-center space-x-2"
                          >
                            <Settings size={14} />
                            <span>Посмотреть подробную аналитику</span>
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </AccordionContent>
                </AccordionItem>
              </Card>
            ))}
          </Accordion>
        ) : (
          <Card className="shadow-lg" data-testid="no-departments-message">
            <CardContent className="p-12 text-center">
              <Building className="text-muted-foreground mx-auto mb-6" size={64} />
              <h3 className="text-xl font-semibold text-foreground mb-2">Нет отделов</h3>
              <p className="text-muted-foreground mb-6">
                Создайте первый отдел, чтобы начать приглашать сотрудников
              </p>
              <Button
                onClick={() => setIsCreateDepartmentOpen(true)}
                className="flex items-center space-x-2"
              >
                <Plus size={16} />
                <span>Создать первый отдел</span>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
