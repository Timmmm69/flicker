import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Heart, Shield, TrendingUp } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function EmployeeOnboarding() {
  const [currentStep, setCurrentStep] = useState(1);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const completeOnboardingMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/employee/complete-onboarding"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Добро пожаловать!",
        description: "Вы готовы к первому чекину",
      });
      setLocation("/dashboard");
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось завершить онбординг",
        variant: "destructive",
      });
    },
  });

  const nextStep = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      completeOnboardingMutation.mutate();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/5" data-testid="onboarding-page">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-2xl mx-auto">
          <Card className="rounded-3xl shadow-2xl border border-border overflow-hidden">
            {/* Progress Header */}
            <div className="bg-muted/50 px-8 py-6">
              <div className="flex items-center justify-between">
                <div className="flex space-x-2">
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={`w-3 h-3 rounded-full transition-colors ${
                        step <= currentStep ? "bg-primary" : "bg-border"
                      }`}
                      data-testid={`progress-step-${step}`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  Шаг <span data-testid="current-step">{currentStep}</span> из 3
                </span>
              </div>
            </div>
            
            {/* Step 1: Welcome */}
            {currentStep === 1 && (
              <div className="p-8 animate-fade-in" data-testid="onboarding-step-1">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Heart className="text-white" size={32} />
                  </div>
                  <h2 className="text-3xl font-bold text-foreground mb-4">Добро пожаловать в Flicker!</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed max-w-lg mx-auto">
                    Это ваше безопасное пространство для обратной связи. Раз в неделю мы будем задавать 5 быстрых вопросов, чтобы помочь сделать нашу работу лучше.
                  </p>
                </div>
                
                <div className="mt-8 flex justify-center">
                  <Button 
                    onClick={nextStep}
                    className="px-8 py-3"
                    data-testid="button-next-step-1"
                  >
                    Далее
                  </Button>
                </div>
              </div>
            )}
            
            {/* Step 2: Privacy Guarantee */}
            {currentStep === 2 && (
              <div className="p-8 animate-fade-in" data-testid="onboarding-step-2">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-gradient-to-r from-secondary to-accent rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Shield className="text-white" size={32} />
                  </div>
                  <h2 className="text-3xl font-bold text-foreground mb-4">Ваша анонимность — наш главный приоритет</h2>
                </div>
                
                <div className="space-y-6 max-w-2xl mx-auto">
                  <div className="flex items-start space-x-4 p-4 rounded-xl bg-green-50 border border-green-200">
                    <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="text-white" size={16} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Раздельное хранение</h3>
                      <p className="text-sm text-muted-foreground">
                        Абсолютная анонимность: Мы спроектировали систему так, что никто, даже наши инженеры, не может узнать, кто какой ответ дал. Ваша личность и ваши ответы хранятся в разных, не связанных между собой сейфах
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="text-white" size={16} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Агрегированные данные</h3>
                      <p className="text-sm text-muted-foreground">
                        Руководство видит только общую статистику по отделу, без доступа к индивидуальным ответам.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-4 p-4 rounded-xl bg-purple-50 border border-purple-200">
                    <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="text-white" size={16} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">Защита малых групп</h3>
                      <p className="text-sm text-muted-foreground">
                        Статистика отображается только для отделов, где ответило более 5 человек.
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-8 flex justify-center">
                  <Button 
                    onClick={nextStep}
                    className="px-8 py-3 bg-secondary hover:bg-secondary/90"
                    data-testid="button-understand"
                  >
                    Я понимаю
                  </Button>
                </div>
              </div>
            )}
            
            {/* Step 3: How it Works */}
            {currentStep === 3 && (
              <div className="p-8 animate-fade-in" data-testid="onboarding-step-3">
                <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-gradient-to-r from-accent to-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <TrendingUp className="text-white" size={32} />
                  </div>
                  <h2 className="text-3xl font-bold text-foreground mb-4">Как это работает?</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed max-w-lg mx-auto">
                    Каждую пятницу вы будете получать напоминание. После 30-секундного чекина вы увидите свой личный график динамики энергии, который доступен только вам.
                  </p>
                </div>
                
                {/* Visual representation of the process */}
                <div className="flex justify-center items-center space-x-4 mb-8">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mb-2">
                      <span className="text-white text-xl">📅</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Еженедельный<br/>чекин</p>
                  </div>
                  <div className="w-8 h-0.5 bg-border"></div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-2">
                      <span className="text-white text-xl">⏱️</span>
                    </div>
                    <p className="text-xs text-muted-foreground">30 секунд<br/>времени</p>
                  </div>
                  <div className="w-8 h-0.5 bg-border"></div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mb-2">
                      <span className="text-white text-xl">📊</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Ваш личный<br/>график</p>
                  </div>
                </div>
                
                <div className="mt-8 flex justify-center">
                  <Button 
                    onClick={nextStep}
                    className="px-8 py-3 bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white"
                    disabled={completeOnboardingMutation.isPending}
                    data-testid="button-ready"
                  >
                    {completeOnboardingMutation.isPending ? "Завершение..." : "Отлично, я готов(а)!"}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
