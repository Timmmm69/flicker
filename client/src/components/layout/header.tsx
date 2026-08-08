import { Logo } from "@/components/ui/logo";
import { getInitials, getDisplayName } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";
import { LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function Header() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      // 1. Явно убираем пользователя из кэша
      queryClient.setQueryData(["/api/auth/user"], null);
      
      // 2. Перенаправляем на главную
      setLocation("/");
      
      // 3. Очищаем остальные кэши
      queryClient.clear();
      
      // 4. Показываем уведомление
      toast({
        title: "Вы вышли из системы",
        description: "До свидания!",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось выйти из системы",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  if (!user) return null;

  return (
    <header className="bg-card border-b border-border shadow-sm" data-testid="header">
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Logo size="md" />
            {user.company && (
              <div className="ml-4">
                <p className="text-xs text-muted-foreground" data-testid="company-name">
                  {user.company.name}
                </p>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium text-foreground" data-testid="user-name">
                {getDisplayName(user.firstName, user.lastName, user.email)}
              </p>
              {user.department && (
                <p className="text-xs text-muted-foreground" data-testid="department-name">
                  {user.department.name}
                </p>
              )}
              {user.role === "admin" && (
                <p className="text-xs text-muted-foreground">Администратор</p>
              )}
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="w-10 h-10 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                  data-testid="user-menu-trigger"
                >
                  {getInitials(user.firstName, user.lastName, user.email)}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{getDisplayName(user.firstName, user.lastName, user.email)}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => setLocation(user.role === "admin" ? "/hr/settings" : "/settings")}
                  data-testid="settings-menu-item"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Настройки
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleLogout}
                  className="text-destructive focus:text-destructive"
                  data-testid="logout-menu-item"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Выйти
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
