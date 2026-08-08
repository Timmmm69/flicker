import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { User, Building, Key, LogOut } from "lucide-react";

const updateProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email("Неверный формат email"),
});

const updateCompanySchema = z.object({
  name: z.string().min(1, "Название компании обязательно"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Текущий пароль обязателен"),
  newPassword: z.string().min(8, "Новый пароль должен содержать минимум 8 символов"),
  confirmPassword: z.string().min(8, "Подтверждение пароля обязательно"),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

type UpdateProfileForm = z.infer<typeof updateProfileSchema>;
type UpdateCompanyForm = z.infer<typeof updateCompanySchema>;
type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export default function HRSettings() {
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const profileForm = useForm<UpdateProfileForm>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
    },
  });

  const companyForm = useForm<UpdateCompanyForm>({
    resolver: zodResolver(updateCompanySchema),
    defaultValues: {
      name: user?.company?.name || "",
    },
  });

  const passwordForm = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      setLocation("/");
      toast({
        title: "Вы вышли из системы",
        description: "До свидания!",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background" data-testid="hr-settings">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Настройки</h1>
          <p className="text-muted-foreground">Управляйте профилем, компанией и отделами</p>
        </div>

        <div className="space-y-8">
          {/* Profile Section */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="text-primary" size={20} />
                <span>Мой профиль</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">Имя</Label>
                    <Input
                      id="firstName"
                      {...profileForm.register("firstName")}
                      placeholder="Введите имя"
                      data-testid="input-first-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Фамилия</Label>
                    <Input
                      id="lastName"
                      {...profileForm.register("lastName")}
                      placeholder="Введите фамилию"
                      data-testid="input-last-name"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...profileForm.register("email")}
                    placeholder="your@company.com"
                    data-testid="input-profile-email"
                  />
                  {profileForm.formState.errors.email && (
                    <p className="text-destructive text-sm mt-1">
                      {profileForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                
                <Button
                  type="submit"
                  variant="outline"
                  data-testid="button-save-profile"
                >
                  Сохранить изменения
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Company Section */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building className="text-secondary" size={20} />
                <span>Компания и отделы</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="companyName">Название компании</Label>
                <Input
                  id="companyName"
                  {...companyForm.register("name")}
                  placeholder="Название вашей компании"
                  data-testid="input-company-name"
                />
                {companyForm.formState.errors.name && (
                  <p className="text-destructive text-sm mt-1">
                    {companyForm.formState.errors.name.message}
                  </p>
                )}
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  data-testid="button-save-company"
                >
                  Сохранить
                </Button>
              </div>

              <Separator />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-foreground">Управление отделами</h4>
                  <Button
                    onClick={() => setLocation("/hr/employees")}
                    size="sm"
                    data-testid="button-manage-departments"
                  >
                    Управлять отделами
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Создавайте отделы, управляйте инвайт-кодами и отслеживайте участие сотрудников
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Security Section */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Key className="text-accent" size={20} />
                <span>Безопасность</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!showPasswordSection ? (
                <Button
                  onClick={() => setShowPasswordSection(true)}
                  variant="outline"
                  data-testid="button-change-password"
                >
                  Сменить пароль
                </Button>
              ) : (
                <form className="space-y-4">
                  <div>
                    <Label htmlFor="currentPassword">Текущий пароль</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      {...passwordForm.register("currentPassword")}
                      placeholder="Введите текущий пароль"
                      data-testid="input-current-password"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="newPassword">Новый пароль</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      {...passwordForm.register("newPassword")}
                      placeholder="Минимум 8 символов"
                      data-testid="input-new-password"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="confirmPassword">Подтвердите новый пароль</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      {...passwordForm.register("confirmPassword")}
                      placeholder="Повторите новый пароль"
                      data-testid="input-confirm-new-password"
                    />
                  </div>

                  <div className="flex space-x-2">
                    <Button
                      type="submit"
                      data-testid="button-save-password"
                    >
                      Сохранить пароль
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowPasswordSection(false)}
                      data-testid="button-cancel-password"
                    >
                      Отмена
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Logout Section */}
          <Card className="shadow-lg border-destructive/20">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-destructive">
                <LogOut size={20} />
                <span>Выход</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Выйти из аккаунта и завершить текущую сессию
              </p>
              <Button
                onClick={handleLogout}
                variant="destructive"
                disabled={logoutMutation.isPending}
                data-testid="button-logout"
              >
                {logoutMutation.isPending ? "Выход..." : "Выйти из аккаунта"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
