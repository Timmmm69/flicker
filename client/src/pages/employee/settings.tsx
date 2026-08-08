import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { User, Key, MessageCircle, Copy, CheckCircle, XCircle, Link as LinkIcon, Unlink } from "lucide-react";

const updateProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email("Неверный формат email"),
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
type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

interface TelegramStatus {
  linked: boolean;
  telegramId: string | null;
  settings: any;
}

interface TelegramLinkCode {
  code: string;
  expiresAt: string;
}

export default function EmployeeSettings() {
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const profileForm = useForm<UpdateProfileForm>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
    },
  });

  const passwordForm = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  // Telegram status
  const { data: telegramStatus, isLoading: isLoadingStatus } = useQuery<TelegramStatus>({
    queryKey: ["/api/telegram/status"],
  });

  // Update profile
  const updateProfileMutation = useMutation({
    mutationFn: (data: UpdateProfileForm) => 
      apiRequest("PATCH", "/api/auth/update-profile", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Профиль обновлен",
        description: "Ваши данные успешно сохранены",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить профиль",
        variant: "destructive",
      });
    },
  });

  // Change password
  const changePasswordMutation = useMutation({
    mutationFn: (data: ChangePasswordForm) => 
      apiRequest("POST", "/api/auth/change-password", data),
    onSuccess: () => {
      passwordForm.reset();
      setShowPasswordSection(false);
      toast({
        title: "Пароль изменен",
        description: "Ваш пароль успешно обновлен",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось изменить пароль",
        variant: "destructive",
      });
    },
  });

  // Generate Telegram link code
  const generateLinkCodeMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/telegram/link"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/telegram/link-code"] });
      toast({
        title: "Код создан",
        description: "Используйте этот код для привязки Telegram",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось создать код",
        variant: "destructive",
      });
    },
  });

  // Unlink Telegram
  const unlinkTelegramMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/telegram/unlink"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/telegram/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/telegram/link-code"] });
      toast({
        title: "Telegram отвязан",
        description: "Ваш Telegram аккаунт успешно отвязан",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось отвязать Telegram",
        variant: "destructive",
      });
    },
  });

  // Get active link code if exists
  const { data: linkCodeData, isLoading: isLoadingLinkCode, error: linkCodeError } = useQuery<TelegramLinkCode>({
    queryKey: ["/api/telegram/link-code"],
    enabled: !telegramStatus?.linked && !isLoadingStatus,
    retry: false,
  });

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      toast({
        title: "Код скопирован",
        description: "Код привязки скопирован в буфер обмена",
      });
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось скопировать код. Попробуйте снова.",
        variant: "destructive",
      });
    }
  };

  // Calculate time remaining for code expiration
  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();
    
    if (diff <= 0) return "Истёк";
    
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const [timeRemaining, setTimeRemaining] = useState<string>("");

  useEffect(() => {
    if (linkCodeData?.expiresAt) {
      const interval = setInterval(() => {
        setTimeRemaining(getTimeRemaining(linkCodeData.expiresAt));
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [linkCodeData?.expiresAt]);

  return (
    <div className="min-h-screen bg-background" data-testid="employee-settings">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Настройки</h1>
          <p className="text-muted-foreground">Управляйте профилем и интеграциями</p>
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
              <form 
                onSubmit={profileForm.handleSubmit((data) => updateProfileMutation.mutate(data))}
                className="space-y-4"
              >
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
                    placeholder="your@email.com"
                    data-testid="input-email"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-update-profile"
                >
                  {updateProfileMutation.isPending ? "Сохранение..." : "Сохранить изменения"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Telegram Integration Section */}
          <Card className="shadow-xl bg-gradient-to-br from-white to-blue-50/50 dark:from-card dark:to-blue-950/10 border-2">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageCircle className="text-primary" size={20} />
                <span>Интеграция с Telegram</span>
              </CardTitle>
              <CardDescription>
                Подключите Telegram для удобного прохождения чекинов прямо в мессенджере
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingStatus ? (
                <div className="p-6 text-center">
                  <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-3 animate-pulse">
                    <MessageCircle className="text-white" size={24} />
                  </div>
                  <p className="text-muted-foreground">Загрузка...</p>
                </div>
              ) : telegramStatus?.linked ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                        <CheckCircle className="text-white" size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-green-900 dark:text-green-100" data-testid="text-telegram-linked">Telegram подключен</p>
                        <p className="text-sm text-green-700 dark:text-green-300" data-testid="text-telegram-id">ID: {telegramStatus.telegramId}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => unlinkTelegramMutation.mutate()}
                      disabled={unlinkTelegramMutation.isPending}
                      className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/20"
                      data-testid="button-unlink-telegram"
                    >
                      <Unlink className="mr-2 h-4 w-4" />
                      {unlinkTelegramMutation.isPending ? "Отвязка..." : "Отвязать"}
                    </Button>
                  </div>
                  
                  <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                      💡 Теперь вы можете проходить чекины прямо в Telegram через команду /checkin
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {isLoadingLinkCode ? (
                    <div className="p-6 text-center">
                      <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-3 animate-pulse">
                        <MessageCircle className="text-white" size={24} />
                      </div>
                      <p className="text-muted-foreground">Проверка активных кодов...</p>
                    </div>
                  ) : linkCodeData ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <p className="text-sm font-medium text-amber-900 dark:text-amber-100 mb-2">
                          Код для привязки активен
                        </p>
                        <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-3 rounded border">
                          <code className="text-2xl font-mono font-bold tracking-wider" data-testid="text-link-code">
                            {linkCodeData.code}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyCode(linkCodeData.code)}
                            data-testid="button-copy-code"
                          >
                            {copiedCode ? <CheckCircle size={20} className="text-green-500" /> : <Copy size={20} />}
                          </Button>
                        </div>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-2">
                          Код истекает через: <span className="font-mono font-bold">{timeRemaining}</span>
                        </p>
                      </div>

                      <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg space-y-3">
                        <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
                          Как привязать Telegram:
                        </p>
                        <Button
                          onClick={() => {
                            const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'FlickerWellbeingBot';
                            const deepLink = `https://t.me/${botUsername}?start=${linkCodeData.code}`;
                            window.open(deepLink, '_blank');
                          }}
                          className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white"
                          data-testid="button-open-telegram-bot"
                        >
                          <MessageCircle className="mr-2 h-4 w-4" />
                          Открыть бота в Telegram
                        </Button>
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                          💡 При нажатии на кнопку откроется бот с уже вставленным кодом. Просто нажмите "Start" в Telegram.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gray-300 dark:bg-gray-700 rounded-full flex items-center justify-center">
                            <XCircle className="text-gray-600 dark:text-gray-400" size={20} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100" data-testid="text-telegram-not-linked">Telegram не подключен</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">Подключите для удобства</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => generateLinkCodeMutation.mutate()}
                          disabled={generateLinkCodeMutation.isPending}
                          data-testid="button-generate-code"
                        >
                          <LinkIcon className="mr-2 h-4 w-4" />
                          {generateLinkCodeMutation.isPending ? "Создание..." : "Создать код"}
                        </Button>
                      </div>

                      <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                        <p className="text-sm text-blue-900 dark:text-blue-100">
                          💡 После подключения вы сможете проходить чекины прямо в Telegram, не заходя на сайт
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Password Section */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Key className="text-primary" size={20} />
                <span>Безопасность</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!showPasswordSection ? (
                <Button
                  variant="outline"
                  onClick={() => setShowPasswordSection(true)}
                  data-testid="button-show-change-password"
                >
                  Изменить пароль
                </Button>
              ) : (
                <form 
                  onSubmit={passwordForm.handleSubmit((data) => changePasswordMutation.mutate(data))}
                  className="space-y-4"
                >
                  <div>
                    <Label htmlFor="currentPassword">Текущий пароль</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      {...passwordForm.register("currentPassword")}
                      data-testid="input-current-password"
                    />
                    {passwordForm.formState.errors.currentPassword && (
                      <p className="text-sm text-destructive mt-1">
                        {passwordForm.formState.errors.currentPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="newPassword">Новый пароль</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      {...passwordForm.register("newPassword")}
                      data-testid="input-new-password"
                    />
                    {passwordForm.formState.errors.newPassword && (
                      <p className="text-sm text-destructive mt-1">
                        {passwordForm.formState.errors.newPassword.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword">Подтвердите новый пароль</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      {...passwordForm.register("confirmPassword")}
                      data-testid="input-confirm-password"
                    />
                    {passwordForm.formState.errors.confirmPassword && (
                      <p className="text-sm text-destructive mt-1">
                        {passwordForm.formState.errors.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  <div className="flex space-x-2">
                    <Button
                      type="submit"
                      disabled={changePasswordMutation.isPending}
                      data-testid="button-save-password"
                    >
                      {changePasswordMutation.isPending ? "Сохранение..." : "Сохранить пароль"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowPasswordSection(false);
                        passwordForm.reset();
                      }}
                      data-testid="button-cancel-password"
                    >
                      Отмена
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
