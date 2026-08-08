import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  AlertCircle, 
  Mail, 
  Building2, 
  Clock, 
  CheckCircle,
  XCircle 
} from "lucide-react";
import { 
  HELP_REQUEST_STATUS_LABELS,
  HELP_TRIGGER_LABELS,
  type HelpRequestWithUser,
  type HelpRequestStatus,
} from "@shared/schema";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

export default function HelpRequests() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedRequest, setSelectedRequest] = useState<HelpRequestWithUser | null>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const { data: requests, isLoading } = useQuery<HelpRequestWithUser[]>({
    queryKey: ["/api/hr/help-requests", { status: statusFilter === "all" ? undefined : statusFilter }],
  });

  const updateRequestMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status?: string; notes?: string }) => {
      return apiRequest("PATCH", `/api/hr/help-requests/${id}`, { status, notes });
    },
    onSuccess: () => {
      toast({
        title: "Запрос обновлён",
        description: "Изменения сохранены",
      });
      setSelectedRequest(null);
      setNewStatus("");
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["/api/hr/help-requests"] });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось обновить запрос",
        variant: "destructive",
      });
    },
  });

  const handleOpenDetail = (request: HelpRequestWithUser) => {
    setSelectedRequest(request);
    setNewStatus(request.status);
    setNotes(request.notes || "");
  };

  const handleUpdate = () => {
    if (selectedRequest) {
      const updates: { status?: string; notes?: string } = {};
      if (newStatus !== selectedRequest.status) {
        updates.status = newStatus;
      }
      if (notes !== (selectedRequest.notes || "")) {
        updates.notes = notes;
      }
      
      if (Object.keys(updates).length > 0) {
        updateRequestMutation.mutate({ id: selectedRequest.id, ...updates });
      } else {
        setSelectedRequest(null);
      }
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300";
      case "accepted":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
      case "in_progress":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300";
      case "closed":
        return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300";
      case "revoked":
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="hr-help-requests-page">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Запросы помощи</h1>
          <p className="text-muted-foreground">
            Сотрудники, которым нужна поддержка HR
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex items-center space-x-4">
          <div className="w-64">
            <Label>Фильтр по статусу</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger data-testid="select-status-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все запросы</SelectItem>
                <SelectItem value="pending">Ожидают ответа</SelectItem>
                <SelectItem value="accepted">Принятые</SelectItem>
                <SelectItem value="in_progress">В работе</SelectItem>
                <SelectItem value="closed">Закрытые</SelectItem>
                <SelectItem value="revoked">Отозванные</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Requests List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="h-24 bg-muted rounded" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : !requests || requests.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <AlertCircle className="mx-auto mb-4 text-muted-foreground" size={48} />
                <h3 className="text-lg font-semibold text-foreground mb-2">Нет запросов</h3>
                <p className="text-muted-foreground">
                  {statusFilter === "all"
                    ? "Запросов помощи пока нет"
                    : "Нет запросов с этим статусом"}
                </p>
              </CardContent>
            </Card>
          ) : (
            requests.map((request) => (
              <Card 
                key={request.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => handleOpenDetail(request)}
                data-testid={`help-request-card-${request.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <Badge className={getStatusBadgeColor(request.status)}>
                          {HELP_REQUEST_STATUS_LABELS[request.status as HelpRequestStatus]}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(request.createdAt!), "d MMMM yyyy, HH:mm", { locale: ru })}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                        <div className="flex items-center space-x-2">
                          <Mail size={16} className="text-muted-foreground" />
                          <span className="text-sm text-foreground">{request.email}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Building2 size={16} className="text-muted-foreground" />
                          <span className="text-sm text-foreground">
                            {request.department?.name || "Не указан"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <AlertCircle size={16} />
                        <span>
                          Причина: {HELP_TRIGGER_LABELS[request.triggerReason as keyof typeof HELP_TRIGGER_LABELS]}
                        </span>
                      </div>
                    </div>
                    
                    <Button variant="outline" size="sm">
                      Подробнее
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl" data-testid="help-request-detail-dialog">
          <DialogHeader>
            <DialogTitle>Детали запроса помощи</DialogTitle>
            <DialogDescription>
              Управление запросом от сотрудника
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              {/* Request Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Email сотрудника</Label>
                  <p className="text-foreground font-medium">{selectedRequest.email}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Отдел</Label>
                  <p className="text-foreground font-medium">
                    {selectedRequest.department?.name || "Не указан"}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Причина</Label>
                  <p className="text-foreground font-medium">
                    {HELP_TRIGGER_LABELS[selectedRequest.triggerReason as keyof typeof HELP_TRIGGER_LABELS]}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Дата создания</Label>
                  <p className="text-foreground font-medium">
                    {format(new Date(selectedRequest.createdAt!), "d MMMM yyyy, HH:mm", { locale: ru })}
                  </p>
                </div>
              </div>

              {/* Status Update */}
              <div>
                <Label>Статус</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger data-testid="select-request-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Ожидает ответа</SelectItem>
                    <SelectItem value="accepted">Принят</SelectItem>
                    <SelectItem value="in_progress">В работе</SelectItem>
                    <SelectItem value="closed">Закрыт</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Notes */}
              <div>
                <Label>Внутренние заметки</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Добавьте заметки о запросе..."
                  rows={4}
                  data-testid="textarea-request-notes"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedRequest(null)}
              data-testid="button-cancel-request-update"
            >
              Отмена
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={updateRequestMutation.isPending}
              data-testid="button-save-request-update"
            >
              {updateRequestMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
