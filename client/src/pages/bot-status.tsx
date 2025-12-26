import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Bot,
  CheckCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  Activity,
  MessageSquare,
  Phone,
  Globe,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface BotStatus {
  status: "active" | "idle" | "error";
  lastActivity: string;
  currentAction?: string;
  errorMessage?: string;
  uptime: number;
  messagesProcessed: number;
  activeConversations: number;
}

interface StatusLog {
  id: number;
  status: string;
  action: string;
  details: string;
  customerId?: string;
  createdAt: string;
}

function StatusIndicator({ status }: { status: "active" | "idle" | "error" }) {
  const config = {
    active: {
      color: "bg-status-online",
      text: "Active",
      icon: CheckCircle,
      description: "Bot is running and responding to messages",
    },
    idle: {
      color: "bg-status-away",
      text: "Idle",
      icon: Clock,
      description: "Bot is waiting for incoming messages",
    },
    error: {
      color: "bg-status-busy",
      text: "Error",
      icon: AlertTriangle,
      description: "Bot encountered an error and needs attention",
    },
  };

  const { color, text, icon: Icon, description } = config[status];

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="relative">
        <div
          className={`w-24 h-24 rounded-full ${color} flex items-center justify-center ${
            status === "active" ? "animate-pulse" : ""
          }`}
        >
          <Icon className="h-12 w-12 text-white" />
        </div>
        {status === "active" && (
          <span
            className={`absolute bottom-2 right-2 h-4 w-4 rounded-full ${color} ring-4 ring-background`}
          />
        )}
      </div>
      <h2 className="mt-6 text-2xl font-semibold" data-testid="text-bot-status">
        {text}
      </h2>
      <p className="text-muted-foreground text-center mt-2 max-w-xs">{description}</p>
    </div>
  );
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.length > 0 ? parts.join(" ") : "0m";
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function BotStatusPage() {
  const { toast } = useToast();
  const [isRestarting, setIsRestarting] = useState(false);

  const { data: botStatus, isLoading: statusLoading } = useQuery<BotStatus>({
    queryKey: ["/api/bot/status"],
    refetchInterval: 5000,
  });

  const { data: statusLogs, isLoading: logsLoading } = useQuery<StatusLog[]>({
    queryKey: ["/api/bot/logs"],
    refetchInterval: 10000,
  });

  const restartMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/bot/restart");
    },
    onSuccess: () => {
      toast({
        title: "Bot Restarted",
        description: "The bot has been restarted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/logs"] });
    },
    onError: (error) => {
      toast({
        title: "Restart Failed",
        description: error.message || "Failed to restart the bot.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsRestarting(false);
    },
  });

  const handleRestart = () => {
    setIsRestarting(true);
    restartMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Bot Status</h1>
          <p className="text-muted-foreground">
            Monitor and control your WhatsApp bot
          </p>
        </div>
        <Button
          onClick={handleRestart}
          disabled={isRestarting}
          variant={botStatus?.status === "error" ? "destructive" : "outline"}
          data-testid="button-restart-bot"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isRestarting ? "animate-spin" : ""}`} />
          {isRestarting ? "Restarting..." : "Restart Bot"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="pt-6">
            {statusLoading ? (
              <div className="flex flex-col items-center p-8">
                <Skeleton className="h-24 w-24 rounded-full" />
                <Skeleton className="h-6 w-24 mt-6" />
                <Skeleton className="h-4 w-48 mt-2" />
              </div>
            ) : (
              <StatusIndicator status={botStatus?.status ?? "idle"} />
            )}

            {botStatus?.status === "error" && botStatus.errorMessage && (
              <div className="mt-4 p-4 bg-destructive/10 rounded-md border border-destructive/20">
                <p className="text-sm text-destructive font-medium">Error Details:</p>
                <p className="text-sm text-destructive/80 mt-1" data-testid="text-error-message">
                  {botStatus.errorMessage}
                </p>
              </div>
            )}

            {botStatus?.currentAction && (
              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground">Current Action:</p>
                <p className="font-medium" data-testid="text-current-action">
                  {botStatus.currentAction}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-medium">Bot Metrics</CardTitle>
            <CardDescription>Real-time performance statistics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Uptime</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-uptime">
                  {statusLoading ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    formatUptime(botStatus?.uptime ?? 0)
                  )}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Messages</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-messages">
                  {statusLoading ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    botStatus?.messagesProcessed ?? 0
                  )}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Active Chats</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-active-chats">
                  {statusLoading ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    botStatus?.activeConversations ?? 0
                  )}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Last Activity</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-last-activity">
                  {statusLoading ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    formatTimeAgo(botStatus?.lastActivity ?? new Date().toISOString())
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3 p-3 border border-border rounded-md">
                <Globe className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Language Support</p>
                  <p className="text-xs text-muted-foreground">English, Urdu</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 border border-border rounded-md">
                <Zap className="h-5 w-5 text-chart-4" />
                <div>
                  <p className="text-sm font-medium">AI Engine</p>
                  <p className="text-xs text-muted-foreground">GPT-5.1 Active</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 border border-border rounded-md">
                <Bot className="h-5 w-5 text-status-online" />
                <div>
                  <p className="text-sm font-medium">Auto-Reply</p>
                  <p className="text-xs text-muted-foreground">Enabled</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Activity Log</CardTitle>
          <CardDescription>Recent bot actions and status changes</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            {logsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-start gap-3 py-3 border-b border-border">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-5 w-16" />
                  </div>
                ))}
              </div>
            ) : statusLogs && statusLogs.length > 0 ? (
              <div className="space-y-0">
                {statusLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 py-3 border-b border-border last:border-0"
                    data-testid={`log-entry-${log.id}`}
                  >
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center ${
                        log.status === "error"
                          ? "bg-status-busy/20 text-status-busy"
                          : log.status === "active"
                          ? "bg-status-online/20 text-status-online"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {log.status === "error" ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : log.status === "active" ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Activity className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{log.action}</p>
                      <p className="text-xs text-muted-foreground">{log.details}</p>
                      {log.customerId && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Customer: {log.customerId}
                        </p>
                      )}
                    </div>
                    <Badge variant={log.status === "error" ? "destructive" : "secondary"}>
                      {formatTimeAgo(log.createdAt)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No activity logs yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Logs will appear here once the bot starts processing messages
                </p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
