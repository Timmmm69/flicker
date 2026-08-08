import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, Heart, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { HELP_TRIGGER_LABELS } from "@shared/schema";

interface HelpTriggerResponse {
  shouldShow: boolean;
  reason?: string;
  hasActiveRequest?: boolean;
  activeRequestId?: string;
  recentlyRequested?: boolean;
}

interface HelpRequest {
  id: string;
  status: string;
  createdAt: string;
  triggerReason: string;
}

export function HelpRequestButton() {
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [sentRequest, setSentRequest] = useState<HelpRequest | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);

  // Check if button should be shown
  const { data: triggerData, isLoading } = useQuery<HelpTriggerResponse>({
    queryKey: ["/api/help-requests/check-trigger"],
  });

  // Create help request mutation
  const createRequestMutation = useMutation({
    mutationFn: async (triggerReason: string) => {
      const response = await apiRequest("POST", "/api/help-requests", { triggerReason });
      return response as unknown as HelpRequest;
    },
    onSuccess: (data: HelpRequest) => {
      setSentRequest(data);
      setShowModal(false);
      setTimeLeft(300); // 5 minutes in seconds
      toast({
        title: "Запрос отправлен",
        description: "HR получит уведомление. Вы можете отозвать запрос в течение 5 минут.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/help-requests/check-trigger"] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось отправить запрос",
        variant: "destructive",
      });
    },
  });

  // Revoke help request mutation
  const revokeRequestMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("POST", `/api/help-requests/${id}/revoke`, {});
    },
    onSuccess: () => {
      setSentRequest(null);
      setTimeLeft(0);
      toast({
        title: "Запрос отозван",
        description: "HR не получит уведомление",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/help-requests/check-trigger"] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось отозвать запрос",
        variant: "destructive",
      });
    },
  });

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  const handleSendRequest = () => {
    if (triggerData?.reason) {
      createRequestMutation.mutate(triggerData.reason);
    }
  };

  const handleRevoke = () => {
    if (sentRequest) {
      revokeRequestMutation.mutate(sentRequest.id);
    }
  };

  // Don't show anything if loading or shouldn't show
  if (isLoading || !triggerData?.shouldShow) {
    return null;
  }

  // If request was sent and within 5 minutes
  if (sentRequest && timeLeft > 0) {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    return (
      <div
        className="mb-8 p-6 rounded-xl border-2 border-blue-500 bg-blue-50 dark:bg-blue-950"
        data-testid="help-request-sent-banner"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <Heart className="text-blue-600 mt-1" size={24} />
            <div>
              <h3 className="font-semibold text-foreground mb-1">
                Запрос отправлен
              </h3>
              <p className="text-sm text-muted-foreground mb-2">
                HR получит уведомление и свяжется с вами
              </p>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Clock size={16} />
                <span>
                  Можно отозвать в течение: {minutes}:{seconds.toString().padStart(2, '0')}
                </span>
              </div>
            </div>
          </div>
          <Button
            onClick={handleRevoke}
            variant="outline"
            size="sm"
            disabled={revokeRequestMutation.isPending}
            data-testid="button-revoke-help-request"
          >
            Отозвать
          </Button>
        </div>
      </div>
    );
  }

  // Show help request button
  return (
    <>
      <div
        className="mb-8 p-6 rounded-xl border-2 border-orange-500 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950"
        data-testid="help-request-prompt"
      >
        <div className="flex items-start space-x-3 mb-4">
          <AlertCircle className="text-orange-600 mt-1" size={24} />
          <div>
            <h3 className="font-semibold text-foreground mb-1">
              Нужна поддержка?
            </h3>
            <p className="text-sm text-muted-foreground">
              Если чувствуете, что вам нужна помощь, HR свяжется с вами. Они увидят только вашу рабочую почту и отдел.
            </p>
          </div>
        </div>
        <Button
          onClick={() => setShowModal(true)}
          className="w-full bg-orange-600 hover:bg-orange-700"
          size="lg"
          data-testid="button-request-help"
        >
          Попросить помощь
        </Button>
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent data-testid="help-request-modal">
          <DialogHeader>
            <DialogTitle>Подтвердите запрос помощи</DialogTitle>
            <DialogDescription>
              Нажав "Отправить запрос", вы разрешаете отправить HR уведомление о вашей просьбе.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <p className="text-sm text-foreground">
                <strong>Что увидит HR:</strong>
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>• Ваша рабочая почта</li>
                <li>• Ваш отдел</li>
                <li>• Причина срабатывания: {triggerData.reason && HELP_TRIGGER_LABELS[triggerData.reason as keyof typeof HELP_TRIGGER_LABELS]}</li>
              </ul>
              <p className="text-sm text-muted-foreground mt-2">
                Графики и ответы на чекины <strong>не передаются автоматически</strong>.
              </p>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Вы можете отозвать запрос в течение 5 минут после отправки.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowModal(false)}
              data-testid="button-cancel-help-request"
            >
              Отмена
            </Button>
            <Button
              onClick={handleSendRequest}
              disabled={createRequestMutation.isPending}
              data-testid="button-confirm-help-request"
            >
              {createRequestMutation.isPending ? "Отправка..." : "Отправить запрос"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
