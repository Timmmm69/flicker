import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare, Plus, ThumbsUp, Heart as HeartIcon, Filter, Sparkles } from "lucide-react";
import { z } from "zod";
import { FEEDBACK_CATEGORIES, FEEDBACK_CATEGORY_LABELS, type Feedback } from "@shared/schema";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

const createFeedbackSchema = z.object({
  category: z.string().min(1, "Выберите категорию"),
  text: z.string().min(1, "Введите текст").max(300, "Максимум 300 символов"),
  hasSolution: z.boolean().default(false),
});

type CreateFeedbackFormValues = z.infer<typeof createFeedbackSchema>;

export default function EmployeeFeedbacks() {
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: feedbacks = [], isLoading } = useQuery<Feedback[]>({
    queryKey: ["/api/feedbacks", selectedCategory],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory) params.append("category", selectedCategory);
      const response = await fetch(`/api/feedbacks?${params}`);
      if (!response.ok) throw new Error("Failed to fetch feedbacks");
      return response.json();
    },
  });

  const form = useForm<CreateFeedbackFormValues>({
    resolver: zodResolver(createFeedbackSchema),
    defaultValues: {
      category: FEEDBACK_CATEGORIES.WORK_ENVIRONMENT,
      text: "",
      hasSolution: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CreateFeedbackFormValues) => {
      console.log("Sending feedback data:", data);
      return apiRequest("POST", "/api/feedbacks", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedbacks"] });
      toast({
        title: "Фидбэк отправлен",
        description: "Ваше сообщение успешно опубликовано анонимно",
      });
      form.reset();
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      console.error("Feedback creation error:", error);
      console.error("Error response:", error?.response);
      console.error("Error data:", error?.response?.data);
      toast({
        title: "Ошибка",
        description: error?.response?.data?.message || "Не удалось отправить фидбэк",
        variant: "destructive",
      });
    },
  });

  const reactMutation = useMutation({
    mutationFn: async ({ id, type }: { id: string; type: 'likes' | 'hearts' }) => {
      return apiRequest("POST", `/api/feedbacks/${id}/react`, { type });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedbacks"] });
    },
  });

  const onSubmit = (data: CreateFeedbackFormValues) => {
    createMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background" data-testid="employee-feedbacks">
      <Header />
      
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2" data-testid="feedbacks-title">
                Лента отзывов
              </h2>
              <p className="text-muted-foreground">
                Делитесь идеями и поддерживайте коллег анонимно
              </p>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-gradient-to-r from-primary to-secondary text-white shadow-lg hover:shadow-xl transition-all"
                  data-testid="button-create-feedback"
                >
                  <Plus className="mr-2" size={20} />
                  Создать отзыв
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]" data-testid="dialog-create-feedback">
                <DialogHeader>
                  <DialogTitle>Новый анонимный отзыв</DialogTitle>
                </DialogHeader>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Категория</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <select
                                {...field}
                                className="flex h-12 w-full appearance-none rounded-lg border-2 border-input bg-background/50 backdrop-blur-sm px-4 py-3 pr-10 text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/20 hover:border-primary/50 hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shadow-sm hover:shadow-md"
                                data-testid="select-category"
                              >
                                {Object.entries(FEEDBACK_CATEGORY_LABELS).map(([value, label]) => (
                                  <option key={value} value={value}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                  <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              </div>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="text"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ваш отзыв</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Поделитесь своими мыслями или идеями..."
                              className="min-h-[120px]"
                              maxLength={300}
                              data-testid="textarea-feedback-text"
                            />
                          </FormControl>
                          <div className="flex justify-between items-center">
                            <FormMessage />
                            <span className="text-xs text-muted-foreground">
                              {field.value.length}/300
                            </span>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="hasSolution"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="checkbox-has-solution"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="text-sm font-normal">
                              У меня есть решение или предложение
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex gap-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        className="flex-1"
                        data-testid="button-cancel"
                      >
                        Отмена
                      </Button>
                      <Button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="flex-1 bg-gradient-to-r from-primary to-secondary"
                        data-testid="button-submit-feedback"
                      >
                        {createMutation.isPending ? "Отправка..." : "Опубликовать"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
          
          {/* Filters */}
          <div className="flex items-center gap-3">
            <Filter className="text-muted-foreground" size={20} />
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={selectedCategory === "" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("")}
                data-testid="filter-all"
              >
                Все
              </Button>
              {Object.entries(FEEDBACK_CATEGORY_LABELS).map(([key, label]) => (
                <Button
                  key={key}
                  variant={selectedCategory === FEEDBACK_CATEGORIES[key as keyof typeof FEEDBACK_CATEGORIES] ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(FEEDBACK_CATEGORIES[key as keyof typeof FEEDBACK_CATEGORIES])}
                  data-testid={`filter-${key.toLowerCase()}`}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Feedbacks List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Загрузка...</p>
          </div>
        ) : feedbacks.length === 0 ? (
          <Card className="shadow-lg">
            <CardContent className="p-12 text-center">
              <MessageSquare className="mx-auto mb-4 text-muted-foreground" size={48} />
              <h3 className="text-lg font-semibold text-foreground mb-2">Пока нет отзывов</h3>
              <p className="text-muted-foreground mb-4">
                Будьте первым, кто поделится своими мыслями
              </p>
              <Button
                onClick={() => setIsDialogOpen(true)}
                variant="outline"
                data-testid="button-create-first-feedback"
              >
                <Plus className="mr-2" size={16} />
                Создать отзыв
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((feedback) => (
              <Card 
                key={feedback.id} 
                className="shadow-lg hover:shadow-xl transition-shadow"
                data-testid={`feedback-card-${feedback.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                        {FEEDBACK_CATEGORY_LABELS[feedback.category as keyof typeof FEEDBACK_CATEGORY_LABELS]}
                      </span>
                      {feedback.hasSolution && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          <Sparkles size={12} className="mr-1" />
                          С решением
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(feedback.createdAt || new Date()), "d MMMM, HH:mm", { locale: ru })}
                    </span>
                  </div>
                  
                  <p className="text-foreground mb-4 whitespace-pre-wrap" data-testid={`feedback-text-${feedback.id}`}>
                    {feedback.text}
                  </p>
                  
                  <div className="flex items-center gap-4 pt-3 border-t border-border">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => reactMutation.mutate({ id: feedback.id, type: 'likes' })}
                      className="gap-2 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                      data-testid={`button-like-${feedback.id}`}
                    >
                      <ThumbsUp size={16} className={feedback.likes > 0 ? "text-blue-500" : "text-muted-foreground"} />
                      <span className={feedback.likes > 0 ? "text-blue-500 font-medium" : "text-muted-foreground"}>
                        {feedback.likes}
                      </span>
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => reactMutation.mutate({ id: feedback.id, type: 'hearts' })}
                      className="gap-2 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      data-testid={`button-heart-${feedback.id}`}
                    >
                      <HeartIcon size={16} className={feedback.hearts > 0 ? "text-red-500" : "text-muted-foreground"} />
                      <span className={feedback.hearts > 0 ? "text-red-500 font-medium" : "text-muted-foreground"}>
                        {feedback.hearts}
                      </span>
                    </Button>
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
