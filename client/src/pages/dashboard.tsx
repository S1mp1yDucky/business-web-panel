import { useQuery } from "@tanstack/react-query";
import {
  MessageSquare,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link } from "wouter";

interface DashboardStats {
  totalMessages: number;
  totalConversations: number;
  totalProducts: number;
  totalOrders: number;
  activeConversations: number;
  avgResponseTime: number;
  todayMessages: number;
  weekMessages: number;
}

interface RecentActivity {
  id: number;
  type: "message" | "order" | "error";
  description: string;
  timestamp: string;
  customer?: string;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  loading,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
  trend?: { value: number; positive: boolean };
  loading?: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16 mb-1" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={`stat-${title.toLowerCase().replace(/\s/g, '-')}`}>
          {value}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        {trend && (
          <div className="flex items-center gap-1 mt-1">
            <TrendingUp
              className={`h-3 w-3 ${trend.positive ? "text-status-online" : "text-status-busy"}`}
            />
            <span
              className={`text-xs ${trend.positive ? "text-status-online" : "text-status-busy"}`}
            >
              {trend.positive ? "+" : ""}{trend.value}%
            </span>
            <span className="text-xs text-muted-foreground">from last week</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActivityItem({ activity }: { activity: RecentActivity }) {
  const getIcon = () => {
    switch (activity.type) {
      case "message":
        return <MessageSquare className="h-4 w-4 text-primary" />;
      case "order":
        return <ShoppingCart className="h-4 w-4 text-status-online" />;
      case "error":
        return <AlertTriangle className="h-4 w-4 text-status-busy" />;
    }
  };

  return (
    <div className="flex items-start gap-3 py-3 border-b border-border last:border-0">
      <div className="mt-0.5">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm" data-testid={`activity-description-${activity.id}`}>
          {activity.description}
        </p>
        {activity.customer && (
          <p className="text-xs text-muted-foreground">{activity.customer}</p>
        )}
      </div>
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {activity.timestamp}
      </span>
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery<RecentActivity[]>({
    queryKey: ["/api/dashboard/activities"],
  });

  const { data: botStatus } = useQuery<{ status: string; lastActivity: string }>({
    queryKey: ["/api/bot/status"],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">WhatsApp Bot Panel</h1>
          <p className="text-muted-foreground">
            Overview of your WhatsApp bot performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          {botStatus?.status === "online" ? (
            <Badge className="bg-status-online text-white">
              <CheckCircle className="h-3 w-3 mr-1" />
              Bot Active
            </Badge>
          ) : botStatus?.status === "error" ? (
            <Badge variant="destructive">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Error
            </Badge>
          ) : (
            <Badge variant="secondary">
              <Clock className="h-3 w-3 mr-1" />
              Offline
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Messages"
          value={stats?.totalMessages ?? 0}
          icon={MessageSquare}
          description={`${stats?.todayMessages ?? 0} today`}
          trend={{ value: 12, positive: true }}
          loading={statsLoading}
        />
        <StatCard
          title="Conversations"
          value={stats?.totalConversations ?? 0}
          icon={Users}
          description={`${stats?.activeConversations ?? 0} active`}
          loading={statsLoading}
        />
        <StatCard
          title="Products"
          value={stats?.totalProducts ?? 0}
          icon={Package}
          loading={statsLoading}
        />
        <StatCard
          title="Orders"
          value={stats?.totalOrders ?? 0}
          icon={ShoppingCart}
          trend={{ value: 8, positive: true }}
          loading={statsLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg font-medium">Recent Activity</CardTitle>
              <CardDescription>Latest bot interactions and events</CardDescription>
            </div>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              {activitiesLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-start gap-3">
                      <Skeleton className="h-4 w-4 mt-1" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activities && activities.length > 0 ? (
                activities.map((activity) => (
                  <ActivityItem key={activity.id} activity={activity} />
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <Activity className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No recent activity</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Activity will appear here once the bot starts receiving messages
                  </p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg font-medium">Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Link href="/products">
              <Button variant="outline" className="w-full justify-start gap-2" data-testid="button-quick-products">
                <Package className="h-4 w-4" />
                Manage Products
              </Button>
            </Link>
            <Link href="/import">
              <Button variant="outline" className="w-full justify-start gap-2" data-testid="button-quick-import">
                <TrendingUp className="h-4 w-4" />
                Import Catalog
              </Button>
            </Link>
            <Link href="/conversations">
              <Button variant="outline" className="w-full justify-start gap-2" data-testid="button-quick-conversations">
                <MessageSquare className="h-4 w-4" />
                View Conversations
              </Button>
            </Link>
            <Link href="/analytics">
              <Button variant="outline" className="w-full justify-start gap-2" data-testid="button-quick-analytics">
                <Activity className="h-4 w-4" />
                View Analytics
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Performance Metrics</CardTitle>
          <CardDescription>Response time and engagement statistics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Avg Response Time</span>
                <span className="text-sm font-medium" data-testid="stat-avg-response-time">
                  {stats?.avgResponseTime ?? 0}s
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${Math.min((stats?.avgResponseTime ?? 0) * 10, 100)}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Messages This Week</span>
                <span className="text-sm font-medium" data-testid="stat-week-messages">
                  {stats?.weekMessages ?? 0}
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-status-online rounded-full transition-all"
                  style={{ width: `${Math.min((stats?.weekMessages ?? 0) / 10, 100)}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Active Rate</span>
                <span className="text-sm font-medium">
                  {stats?.totalConversations
                    ? Math.round(
                        ((stats?.activeConversations ?? 0) / stats.totalConversations) * 100
                      )
                    : 0}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-chart-4 rounded-full transition-all"
                  style={{
                    width: `${
                      stats?.totalConversations
                        ? ((stats?.activeConversations ?? 0) / stats.totalConversations) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
