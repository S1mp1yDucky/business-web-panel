import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Calendar,
  Download,
  Send,
  RefreshCw,
  MessageSquare,
  ShoppingCart,
  Users,
  DollarSign,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

interface AnalyticsData {
  period: string;
  metrics: {
    totalMessages: number;
    totalConversations: number;
    totalOrders: number;
    totalRevenue: string;
    avgResponseTime: number;
    topProducts: Array<{ productId: number; productName: string; count: number }>;
    languageBreakdown: Record<string, number>;
    dailyMessages: Array<{ date: string; count: number }>;
    categoryDistribution: Array<{ category: string; count: number }>;
  };
  comparison: {
    messages: number;
    conversations: number;
    orders: number;
    revenue: number;
  };
}

interface ReportStatus {
  lastDaily: string | null;
  lastWeekly: string | null;
  lastMonthly: string | null;
}

const CHART_COLORS = [
  "hsl(217, 91%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(280, 65%, 42%)",
  "hsl(32, 95%, 44%)",
  "hsl(340, 82%, 52%)",
];

function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  loading,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: number;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <Skeleton className="h-8 w-20 mt-4" />
          <Skeleton className="h-4 w-16 mt-2" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{title}</span>
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon className="h-4 w-4 text-primary" />
          </div>
        </div>
        <p className="text-2xl font-bold mt-4" data-testid={`metric-${title.toLowerCase().replace(/\s/g, '-')}`}>
          {value}
        </p>
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-2">
            {trend >= 0 ? (
              <TrendingUp className="h-3 w-3 text-status-online" />
            ) : (
              <TrendingDown className="h-3 w-3 text-status-busy" />
            )}
            <span
              className={`text-xs ${trend >= 0 ? "text-status-online" : "text-status-busy"}`}
            >
              {trend >= 0 ? "+" : ""}{trend}%
            </span>
            <span className="text-xs text-muted-foreground">vs last period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const { toast } = useToast();
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", period],
  });

  const { data: reportStatus } = useQuery<ReportStatus>({
    queryKey: ["/api/analytics/reports/status"],
  });

  const generateReportMutation = useMutation({
    mutationFn: async (type: "daily" | "weekly" | "monthly") => {
      return apiRequest("POST", `/api/analytics/reports/generate`, { type });
    },
    onSuccess: (_, type) => {
      toast({
        title: "Report Generated",
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} report has been generated and will be sent to admin contacts.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/reports/status"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate report.",
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (value: string) => {
    return `PKR ${parseFloat(value).toLocaleString()}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never";
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Analytics</h1>
          <p className="text-muted-foreground">
            Monitor your business performance and generate reports
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
            <SelectTrigger className="w-[140px]" data-testid="select-period">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Messages"
          value={analytics?.metrics.totalMessages ?? 0}
          icon={MessageSquare}
          trend={analytics?.comparison.messages}
          loading={isLoading}
        />
        <MetricCard
          title="Conversations"
          value={analytics?.metrics.totalConversations ?? 0}
          icon={Users}
          trend={analytics?.comparison.conversations}
          loading={isLoading}
        />
        <MetricCard
          title="Orders"
          value={analytics?.metrics.totalOrders ?? 0}
          icon={ShoppingCart}
          trend={analytics?.comparison.orders}
          loading={isLoading}
        />
        <MetricCard
          title="Revenue"
          value={formatCurrency(analytics?.metrics.totalRevenue ?? "0")}
          icon={DollarSign}
          trend={analytics?.comparison.revenue}
          loading={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Message Trends</CardTitle>
            <CardDescription>Daily message volume over time</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : analytics?.metrics.dailyMessages ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.metrics.dailyMessages}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    className="text-muted-foreground"
                  />
                  <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="hsl(217, 91%, 48%)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Category Distribution</CardTitle>
            <CardDescription>Product inquiries by category</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : analytics?.metrics.categoryDistribution &&
              analytics.metrics.categoryDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.metrics.categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="category"
                    label={({ category, percent }) =>
                      `${category} (${(percent * 100).toFixed(0)}%)`
                    }
                    labelLine={false}
                  >
                    {analytics.metrics.categoryDistribution.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Top Products</CardTitle>
            <CardDescription>Most recommended products</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-8 w-8 rounded" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : analytics?.metrics.topProducts && analytics.metrics.topProducts.length > 0 ? (
              <div className="space-y-4">
                {analytics.metrics.topProducts.slice(0, 5).map((product, index) => (
                  <div
                    key={product.productId}
                    className="flex items-center gap-4"
                    data-testid={`top-product-${product.productId}`}
                  >
                    <div className="w-8 h-8 rounded bg-muted flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{product.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.count} recommendations
                      </p>
                    </div>
                    <Badge variant="secondary">{product.count}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                No product data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Language Distribution</CardTitle>
            <CardDescription>Customer language preferences</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex justify-between">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-12" />
                    </div>
                    <Skeleton className="h-2 w-full" />
                  </div>
                ))}
              </div>
            ) : analytics?.metrics.languageBreakdown &&
              Object.keys(analytics.metrics.languageBreakdown).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(analytics.metrics.languageBreakdown).map(([lang, count]) => {
                  const total = Object.values(analytics.metrics.languageBreakdown).reduce(
                    (a, b) => a + b,
                    0
                  );
                  const percentage = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div key={lang} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">
                          {lang === "en" ? "English" : lang === "ur" ? "Urdu" : lang}
                        </span>
                        <span className="text-muted-foreground">
                          {count} ({percentage.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                No language data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Report Generation</CardTitle>
          <CardDescription>
            Generate and send reports to admin contacts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-4 border border-border rounded-md">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium">Daily Report</h4>
                <Badge variant="outline">
                  {formatDate(reportStatus?.lastDaily ?? null)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Summary of today's bot activity and sales
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => generateReportMutation.mutate("daily")}
                disabled={generateReportMutation.isPending}
                data-testid="button-generate-daily"
              >
                {generateReportMutation.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Generate & Send
              </Button>
            </div>

            <div className="p-4 border border-border rounded-md">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium">Weekly Report</h4>
                <Badge variant="outline">
                  {formatDate(reportStatus?.lastWeekly ?? null)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Weekly performance summary and trends
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => generateReportMutation.mutate("weekly")}
                disabled={generateReportMutation.isPending}
                data-testid="button-generate-weekly"
              >
                {generateReportMutation.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Generate & Send
              </Button>
            </div>

            <div className="p-4 border border-border rounded-md">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium">Monthly Report</h4>
                <Badge variant="outline">
                  {formatDate(reportStatus?.lastMonthly ?? null)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Comprehensive monthly business analysis
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => generateReportMutation.mutate("monthly")}
                disabled={generateReportMutation.isPending}
                data-testid="button-generate-monthly"
              >
                {generateReportMutation.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Generate & Send
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
