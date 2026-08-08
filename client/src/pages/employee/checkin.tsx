import { useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SurveyQuestion } from "@/components/checkin/survey-question";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Shield } from "lucide-react";

const questions = [
  {
    id: "clarity",
    title: "Диагностика Ясности",
    question: "Насколько ясным для тебя был процесс выполнения задач на этой неделе?",
    type: "scale" as const,
    options: [
      "Полная неопределенность, я не знал(а) с чего начать",
      "Было много неясных моментов в процессе", 
      "В целом понятно, но приходилось уточнять",
      "Процесс был четким и логичным",
      "Кристальная ясность, я видел(а) каждый следующий шаг"
    ]
  },
  {
    id: "meaning",
    title: "Диагностика Смысла",
    question: "Насколько ты понимал(а), как твои задачи влияют на общий успех команды?",
    type: "scale" as const,
    options: [
      "Я просто выполнял(а) задачи, не видя общей картины",
      "Я смутно представлял(а), зачем это нужно",
      "Я понимал(а) смысл отдельных задач",
      "Я хорошо понимал(а), как моя работа помогает команде",
      "Я четко видел(а), как моя работа влияет на успех компании"
    ]
  },
  {
    id: "recognition",
    title: "Диагностика Признания",
    question: "На этой неделе я чувствовал(а), что мой вклад…",
    type: "scale" as const,
    options: [
      "Остается совершенно незамеченным",
      "Редко замечают",
      "Иногда признают", 
      "Чаще всего ценят",
      "Был высоко оценен"
    ]
  },
  {
    id: "control",
    title: "Диагностика Контроля",
    question: "Насколько ты контролировал(а) свои задачи и рабочие процессы на этой неделе?",
    type: "scale" as const,
    options: [
      "Чувствовал(а) себя полностью беспомощным(ой)",
      "Контроль был минимальным",
      "Был баланс контроля и внешних факторов",
      "В основном контролировал(а) ситуацию",
      "Чувствовал(а) полный контроль и автономию"
    ]
  },
  {
    id: "teamCohesion",
    title: "Диагностика командной сплочённости",
    question: "Насколько ты чувствовал(а) поддержку и связь с командой на этой неделе?",
    type: "scale" as const,
    options: [
      "Полная разобщённость, каждый сам за себя",
      "Слабая связь с командой",
      "Нейтральные рабочие отношения",
      "Хорошая командная работа и поддержка",
      "Сильная сплочённость, мы — настоящая команда"
    ]
  },
  {
    id: "lifeBalance",
    title: "Диагностика Баланса",
    question: "Насколько тебе удавалось сохранять баланс между работой и личной жизнью?",
    type: "scale" as const,
    options: [
      "Работа полностью поглотила моё время",
      "Было сложно находить время для себя",
      "Есть некоторый баланс",
      "Хороший баланс работы и жизни",
      "Отличный баланс, я уделяю время себе и близким"
    ]
  },
  {
    id: "psychologicalSafety",
    title: "Диагностика Безопасности",
    question: "Насколько безопасно ты чувствовал(а) себя, чтобы высказывать идеи и мнения?",
    type: "scale" as const,
    options: [
      "Совсем небезопасно, боюсь высказываться",
      "Скорее небезопасно, стараюсь помалкивать",
      "Нейтрально, говорю по необходимости",
      "Достаточно безопасно, могу делиться мнением",
      "Полностью безопасно, открыто делюсь идеями"
    ]
  },
  {
    id: "energy",
    title: "Диагностика энергии от задач",
    question: "Мои рабочие задачи в основном",
    type: "slider" as const,
    leftLabel: "Истощали меня",
    rightLabel: "Заряжали меня"
  }
];

export default function EmployeeCheckin() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const submitCheckinMutation = useMutation({
    mutationFn: (data: Record<string, number>) => 
      apiRequest("POST", "/api/employee/checkin", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employee/checkin-status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/employee/energy-chart"] });
      toast({
        title: "Спасибо!",
        description: "Ваш чекин успешно отправлен",
      });
      setLocation("/energy-chart");
    },
    onError: async (error) => {
      const errorText = error.message;
      toast({
        title: "Ошибка",
        description: errorText || "Не удалось отправить чекин",
        variant: "destructive",
      });
    },
  });

  const handleAnswer = (value: number) => {
    const questionId = questions[currentQuestion].id;
    const newResponses = { ...responses, [questionId]: value };
    setResponses(newResponses);

    if (currentQuestion < questions.length - 1) {
      // Auto-advance to next question
      setTimeout(() => {
        setCurrentQuestion(currentQuestion + 1);
      }, 300);
    }
  };

  const handleSubmit = () => {
    submitCheckinMutation.mutate(responses);
  };

  const isComplete = Object.keys(responses).length === questions.length;
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-background" data-testid="checkin-page">
      <Header />
      
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4">
        <div className="w-full max-w-2xl mx-auto">
          <Card className="shadow-2xl border border-border">
            <CardContent className="p-0">
              {/* Progress Header */}
              <div className="bg-gradient-to-r from-primary/5 to-secondary/5 px-8 py-6 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                  <h1 className="text-xl font-bold text-foreground">Еженедельный чекин</h1>
                  <div className="flex items-center space-x-2">
                    <Shield className="text-primary" size={16} />
                    <span className="text-sm text-muted-foreground">100% анонимно</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Шаг {currentQuestion + 1} из {questions.length}</span>
                    <span className="text-muted-foreground">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" data-testid="progress-bar" />
                </div>
              </div>

              {/* Current Question */}
              <div className="p-8" data-testid={`question-${currentQuestion + 1}`}>
                <SurveyQuestion
                  question={questions[currentQuestion]}
                  value={responses[questions[currentQuestion].id]}
                  onAnswer={handleAnswer}
                />
              </div>

              {/* Submit Button (shows only on last question) */}
              {currentQuestion === questions.length - 1 && isComplete && (
                <div className="px-8 pb-8" data-testid="submit-section">
                  <Button
                    onClick={handleSubmit}
                    className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white py-4 text-lg"
                    disabled={submitCheckinMutation.isPending}
                    data-testid="button-submit-checkin"
                  >
                    {submitCheckinMutation.isPending ? "Отправка..." : "Поделиться (анонимно)"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
