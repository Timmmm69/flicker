import { useQuery } from "@tanstack/react-query";
import type { UserWithDetails } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<UserWithDetails>({
    queryKey: ["/api/auth/user"],
    retry: false,
    queryFn: async () => {
      // Добавляем timeout для избежания бесконечной загрузки
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      try {
        const res = await fetch("/api/auth/user", {
          credentials: "include",
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        // Для auth роута 401 это нормально - пользователь не авторизован
        if (res.status === 401) {
          return null;
        }
        
        if (!res.ok) {
          throw new Error(`${res.status}: ${res.statusText}`);
        }
        
        return await res.json();
      } catch (error: any) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
          throw new Error('Сервер не отвечает. Проверьте подключение.');
        }
        throw error;
      }
    },
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    isEmployee: user?.role === "user",
    error,
  };
}
