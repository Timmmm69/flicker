import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building, Eye, EyeOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const hrRegistrationSchema = z.object({
  companyName: z.string().min(1, "Название компании обязательно"),
  email: z.string().email("Неверный формат email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
  confirmPassword: z.string().min(1, "Подтверждение пароля обязательно"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

type HRRegistrationForm = z.infer<typeof hrRegistrationSchema>;

export default function HRRegistration() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<HRRegistrationForm>({
    resolver: zodResolver(hrRegistrationSchema),
  });

  const registrationMutation = useMutation({
    mutationFn: (data: HRRegistrationForm) => 
      apiRequest("POST", "/api/auth/register/hr", data),
    onSuccess: async (response) => {
      const data = await response.json();
      queryClient.setQueryData(["/api/auth/user"], data);
      toast({
        title: "Добро пожаловать в Flicker!",
        description: "Ваша компания успешно зарегистрирована.",
      });
      setLocation(data.redirectTo || "/hr/dashboard");
    },
    onError: async (error) => {
      let errorMessage = "Не удалось зарегистрировать компанию";
      
      if (error instanceof Response) {
        try {
          const errorData = await error.json();
          errorMessage = errorData?.message || errorMessage;
        } catch {
          try {
            errorMessage = await error.text() || errorMessage;
          } catch {
            // использовать дефолтное сообщение
          }
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Ошибка регистрации",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: HRRegistrationForm) => {
    registrationMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background" data-testid="hr-registration-page">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md mx-auto">
          <Card className="shadow-xl border border-border">
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Building className="text-white" size={20} />
                </div>
                <h1 className="text-2xl font-bold text-foreground">Регистрация компании</h1>
                <p className="text-muted-foreground mt-2">Создайте рабочее пространство для вашей команды</p>
              </div>
              
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div>
                  <Label htmlFor="companyName">Название вашей компании</Label>
                  <Input
                    id="companyName"
                    {...register("companyName")}
                    placeholder="ООО 'Название компании'"
                    className="mt-2"
                    data-testid="input-company-name"
                  />
                  {errors.companyName && (
                    <p className="text-destructive text-sm mt-1">{errors.companyName.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="email">Ваш рабочий Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    placeholder="hr@company.com"
                    className="mt-2"
                    data-testid="input-email"
                  />
                  {errors.email && (
                    <p className="text-destructive text-sm mt-1">{errors.email.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="password">Пароль</Label>
                  <div className="relative mt-2">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      {...register("password")}
                      placeholder="Минимум 8 символов"
                      className="pr-10"
                      data-testid="input-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      data-testid="toggle-password-visibility"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Используйте буквы, цифры и специальные символы</p>
                  {errors.password && (
                    <p className="text-destructive text-sm mt-1">{errors.password.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="confirmPassword">Повторите пароль</Label>
                  <div className="relative mt-2">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      {...register("confirmPassword")}
                      placeholder="Повторите ваш пароль"
                      className="pr-10"
                      data-testid="input-confirm-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      data-testid="toggle-confirm-password-visibility"
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </Button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-destructive text-sm mt-1">{errors.confirmPassword.message}</p>
                  )}
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={isSubmitting || registrationMutation.isPending}
                  data-testid="button-create-account"
                >
                  {isSubmitting || registrationMutation.isPending ? "Создание..." : "Создать аккаунт"}
                </Button>
              </form>
              
              <div className="text-center mt-6">
                <button 
                  onClick={() => setLocation("/")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-sm"
                  data-testid="link-back-to-role-selection"
                >
                  ← Вернуться к выбору роли
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
