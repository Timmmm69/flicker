import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User, Eye, EyeOff, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const employeeRegistrationSchema = z.object({
  inviteCode: z.string().regex(/^[A-Z0-9]{3}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Неверный формат инвайт-кода"),
  email: z.string().email("Неверный формат email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов"),
  confirmPassword: z.string().min(1, "Подтверждение пароля обязательно"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

type EmployeeRegistrationForm = z.infer<typeof employeeRegistrationSchema>;

export default function EmployeeRegistration() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [inviteCodeError, setInviteCodeError] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeRegistrationForm>({
    resolver: zodResolver(employeeRegistrationSchema),
  });

  const inviteCode = watch("inviteCode");

  const formatInviteCode = (value: string) => {
    // Remove any non-alphanumeric characters and convert to uppercase
    const cleaned = value.replace(/[^A-Z0-9]/g, "").toUpperCase();
    
    if (cleaned.length <= 3) {
      return cleaned;
    } else if (cleaned.length <= 7) {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
    } else {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7, 11)}`;
    }
  };

  const handleInviteCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatInviteCode(e.target.value);
    setValue("inviteCode", formatted);
    setInviteCodeError(null);
  };

  const registrationMutation = useMutation({
    mutationFn: (data: EmployeeRegistrationForm) => 
      apiRequest("POST", "/api/auth/register/employee", data),
    onSuccess: async (response) => {
      const data = await response.json();
      queryClient.setQueryData(["/api/auth/user"], data);
      toast({
        title: "Добро пожаловать в команду!",
        description: "Вы успешно присоединились к компании.",
      });
      setLocation(data.redirectTo || "/onboarding");
    },
    onError: async (error) => {
      let errorMessage = "Не удалось зарегистрироваться";
      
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
      
      if (errorMessage.includes("Инвайт-код не найден")) {
        setInviteCodeError("Инвайт-код не найден. Пожалуйста, проверьте его или обратитесь к вашему HR");
      } else {
        toast({
          title: "Ошибка регистрации",
          description: errorMessage,
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = (data: EmployeeRegistrationForm) => {
    registrationMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background" data-testid="employee-registration-page">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md mx-auto">
          <Card className="shadow-xl border border-border">
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
                  <User className="text-white" size={20} />
                </div>
                <h1 className="text-2xl font-bold text-foreground">Присоединиться к команде</h1>
                <p className="text-muted-foreground mt-2">Введите инвайт-код для входа в компанию</p>
              </div>
              
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div>
                  <Label htmlFor="inviteCode">Инвайт-код</Label>
                  <Input
                    id="inviteCode"
                    value={inviteCode || ""}
                    onChange={handleInviteCodeChange}
                    placeholder="MKT-A4T8-9B1C"
                    maxLength={13}
                    className="mt-2 font-mono tracking-wider"
                    data-testid="input-invite-code"
                  />
                  {inviteCodeError && (
                    <div className="mt-2 flex items-start space-x-2 text-destructive text-sm">
                      <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                      <p>{inviteCodeError}</p>
                    </div>
                  )}
                  {errors.inviteCode && !inviteCodeError && (
                    <p className="text-destructive text-sm mt-1">{errors.inviteCode.message}</p>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="email">Ваш рабочий Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    placeholder="user@company.com"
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
                  className="w-full bg-secondary hover:bg-secondary/90"
                  disabled={isSubmitting || registrationMutation.isPending}
                  data-testid="button-join"
                >
                  {isSubmitting || registrationMutation.isPending ? "Присоединение..." : "Присоединиться"}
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
