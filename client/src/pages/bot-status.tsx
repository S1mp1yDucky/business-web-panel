import { useState, useEffect, useRef } from "react";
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
  Power,
  PowerOff,
  Settings,
  Loader2,
  WifiOff,
  Wifi,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface BotStatus {
  status: "online" | "offline" | "typing" | "processing" | "error" | "not_configured";
  isEnabled: boolean;
  isConfigured: boolean;
  lastActivity: string;
  currentAction?: string;
  errorMessage?: string;
  uptime: number;
  messagesProcessed: number;
  activeConversations: number;
  todayMessages: number;
  responseRate: string;
  avgResponseTime: string;
}

interface StatusLog {
  id: number;
  status: string;
  action: string;
  details: string;
  customerId?: string;
  createdAt: string;
}

const statusConfig = {
  online: {
    color: "bg-status-online",
    text: "Online",
    icon: Wifi,
    description: "Bot is running and responding to messages",
    pulse: true,
  },
  offline: {
    color: "bg-muted-foreground",
    text: "Offline",
    icon: WifiOff,
    description: "Bot is turned off",
    pulse: false,
  },
  typing: {
    color: "bg-chart-4",
    text: "Typing...",
    icon: MessageSquare,
    description: "Bot is typing a response",
    pulse: true,
  },
  processing: {
    color: "bg-chart-2",
    text: "Processing",
    icon: Loader2,
    description: "Bot is processing a request",
    pulse: true,
  },
  error: {
    color: "bg-status-busy",
    text: "Error",
    icon: AlertTriangle,
    description: "Bot encountered an error and needs attention",
    pulse: false,
  },
  not_configured: {
    color: "bg-status-away",
    text: "Not Configured",
    icon: Settings,
    description: "Please configure your WhatsApp credentials first",
    pulse: false,
  },
};

function StatusIndicator({ status, isEnabled }: { status: BotStatus["status"]; isEnabled: boolean }) {
  const config = statusConfig[status] || statusConfig.offline;
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="relative">
        <div
          className={`w-24 h-24 rounded-full ${config.color} flex items-center justify-center ${
            config.pulse ? "animate-pulse" : ""
          }`}
        >
          <Icon className={`h-12 w-12 text-white ${status === "processing" ? "animate-spin" : ""}`} />
        </div>
        {isEnabled && status === "online" && (
          <span
            className={`absolute bottom-2 right-2 h-4 w-4 rounded-full bg-status-online ring-4 ring-background`}
          />
        )}
      </div>
      <h2 className="mt-6 text-2xl font-semibold" data-testid="text-bot-status">
        {config.text}
      </h2>
      <p className="text-muted-foreground text-center mt-2 max-w-xs">{config.description}</p>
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
  const [botStatus, setBotStatus] = useState<BotStatus | null>(null);
  const [isTogglingBot, setIsTogglingBot] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // WebSocket connection for real-time updates
  useEffect(() => {
    function connectWebSocket() {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        console.log("WebSocket connected for bot status");
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "bot_status") {
            setBotStatus(message.data);
          }
        } catch (e) {
          console.error("WebSocket message parse error:", e);
        }
      };

      ws.onclose = () => {
        console.log("WebSocket disconnected, reconnecting...");
        reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      wsRef.current = ws;
    }

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  // Fallback polling for initial load
  const { data: initialStatus, isLoading: statusLoading } = useQuery<BotStatus>({
    queryKey: ["/api/bot/status"],
    refetchInterval: botStatus ? false : 5000, // Stop polling once WebSocket is working
  });

  // Use WebSocket data or fallback to polling data
  const currentStatus = botStatus || initialStatus;

  const { data: statusLogs, isLoading: logsLoading } = useQuery<StatusLog[]>({
    queryKey: ["/api/bot/logs"],
    refetchInterval: 10000,
  });

  const toggleMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      return apiRequest("POST", "/api/bot/toggle", { enabled });
    },
    onSuccess: () => {
      toast({
        title: currentStatus?.isEnabled ? "Bot Disabled" : "Bot Enabled",
        description: currentStatus?.isEnabled 
          ? "Your WhatsApp bot is now offline." 
          : "Your WhatsApp bot is now online and ready.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/status"] });
    },
    onError: (error: any) => {
      toast({
        title: "Toggle Failed",
        description: error.message || "Please configure your bot first.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsTogglingBot(false);
    },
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

  const handleToggle = (enabled: boolean) => {
    setIsTogglingBot(true);
    toggleMutation.mutate(enabled);
  };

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
            Monitor and control your WhatsApp bot in real-time
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 p-2 border border-border rounded-md">
            <span className="text-sm text-muted-foreground">Bot Power:</span>
            <Switch
              checked={currentStatus?.isEnabled ?? false}
              onCheckedChange={handleToggle}
              disabled={isTogglingBot}
              data-testid="switch-bot-toggle"
            />
            <span className="text-sm font-medium">
              {currentStatus?.isEnabled ? "ON" : "OFF"}
            </span>
          </div>
          <Button
            onClick={handleRestart}
            disabled={isRestarting || !currentStatus?.isEnabled}
            variant={currentStatus?.status === "error" ? "destructive" : "outline"}
            data-testid="button-restart-bot"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRestarting ? "animate-spin" : ""}`} />
            {isRestarting ? "Restarting..." : "Restart Bot"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="pt-6">
            {statusLoading && !currentStatus ? (
              <div className="flex flex-col items-center p-8">
                <Skeleton className="h-24 w-24 rounded-full" />
                <Skeleton className="h-6 w-24 mt-6" />
                <Skeleton className="h-4 w-48 mt-2" />
              </div>
            ) : (
              <StatusIndicator 
                status={currentStatus?.status ?? "offline"} 
                isEnabled={currentStatus?.isEnabled ?? false}
              />
            )}

            {currentStatus?.status === "error" && currentStatus.errorMessage && (
              <div className="mt-4 p-4 bg-destructive/10 rounded-md border border-destructive/20">
                <p className="text-sm text-destructive font-medium">Error Details:</p>
                <p className="text-sm text-destructive/80 mt-1" data-testid="text-error-message">
                  {currentStatus.errorMessage}
                </p>
              </div>
            )}

            {currentStatus?.status === "not_configured" && (
              <div className="mt-4 p-4 bg-status-away/10 rounded-md border border-status-away/20">
                <p className="text-sm font-medium">Setup Required</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Go to Bot Configuration to set up your WhatsApp credentials.
                </p>
              </div>
            )}

            {currentStatus?.currentAction && currentStatus.status !== "not_configured" && (
              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground">Current Action:</p>
                <p className="font-medium" data-testid="text-current-action">
                  {currentStatus.currentAction}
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
                  {statusLoading && !currentStatus ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    formatUptime(currentStatus?.uptime ?? 0)
                  )}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Today's Messages</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-messages">
                  {statusLoading && !currentStatus ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    currentStatus?.todayMessages ?? 0
                  )}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Active Chats</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-active-chats">
                  {statusLoading && !currentStatus ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    currentStatus?.activeConversations ?? 0
                  )}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Last Activity</span>
                </div>
                <p className="text-xl font-semibold mt-2" data-testid="stat-last-activity">
                  {statusLoading && !currentStatus ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    formatTimeAgo(currentStatus?.lastActivity ?? new Date().toISOString())
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3 p-3 border border-border rounded-md">
                <Globe className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Language Support</p>
                  <p className="text-xs text-muted-foreground">English, Urdu (Roman & Native)</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 border border-border rounded-md">
                <Zap className="h-5 w-5 text-chart-4" />
                <div>
                  <p className="text-sm font-medium">AI Engine</p>
                  <p className="text-xs text-muted-foreground">GPT-4 Active</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 border border-border rounded-md">
                <Bot className={`h-5 w-5 ${currentStatus?.isEnabled ? "text-status-online" : "text-muted-foreground"}`} />
                <div>
                  <p className="text-sm font-medium">Auto-Reply</p>
                  <p className="text-xs text-muted-foreground">
                    {currentStatus?.isEnabled ? "Enabled" : "Disabled"}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Activity Log</CardTitle>
          <CardDescription>Recent bot actions and status changes (live updates)</CardDescription>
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
                          : log.status === "online"
                          ? "bg-status-online/20 text-status-online"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {log.status === "error" ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : log.status === "online" ? (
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
