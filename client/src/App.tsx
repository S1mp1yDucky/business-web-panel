import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, X, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import BotStatus from "@/pages/bot-status";
import Products from "@/pages/products";
import Import from "@/pages/import";
import Analytics from "@/pages/analytics";
import Settings from "@/pages/settings";
import Conversations from "@/pages/conversations";
import Login from "@/pages/login";
import Users from "@/pages/users";
import BotConfiguration from "@/pages/bot-config";
import SupportChat from "@/pages/support-chat";
import AdminInbox from "@/pages/admin-inbox";
import Categories from "@/pages/categories";
import MarketResearch from "@/pages/market-research";
import Invoices from "@/pages/invoices";

interface AuthUser {
  id: string;
  username: string;
  role: string;
  plan: string;
  subscriptionStartedAt: string | null;
  planExpiresAt: string | null;
  isRestricted: boolean;
  restrictionReason: string | null;
}

function SubscriptionBanner({ user }: { user: AuthUser }) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  // Check if user is restricted
  if (user.isRestricted) {
    return (
      <div className="bg-destructive/10 border-b border-destructive/30 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Ban className="h-5 w-5 text-destructive" />
            <div>
              <p className="font-medium text-destructive">Account Restricted</p>
              <p className="text-sm text-muted-foreground">
                {user.restrictionReason || "Your account has been restricted. Please contact support."}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Check subscription expiry
  if (!user.planExpiresAt || user.plan === "free") return null;

  const expiresAt = new Date(user.planExpiresAt);
  const now = new Date();
  const daysUntilExpiry = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Show banner for grace period (3 days or less) or expired
  if (daysUntilExpiry > 3) return null;

  const isExpired = daysUntilExpiry < 0;

  return (
    <div className={`${isExpired ? 'bg-destructive/10 border-destructive/30' : 'bg-amber-500/10 border-amber-500/30'} border-b px-4 py-3`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className={`h-5 w-5 ${isExpired ? 'text-destructive' : 'text-amber-600'}`} />
          <div>
            <p className={`font-medium ${isExpired ? 'text-destructive' : 'text-amber-700 dark:text-amber-500'}`}>
              {isExpired ? 'Subscription Expired' : `Subscription Expiring Soon`}
            </p>
            <p className="text-sm text-muted-foreground">
              {isExpired 
                ? 'Your subscription has expired. Please renew to continue using premium features.'
                : `Your subscription expires in ${daysUntilExpiry} day${daysUntilExpiry !== 1 ? 's' : ''}. Renew now to avoid interruption.`
              }
            </p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setDismissed(true)}
          className="shrink-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function Router({ user }: { user: AuthUser }) {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/bot-status" component={BotStatus} />
      <Route path="/products" component={Products} />
      <Route path="/categories" component={Categories} />
      <Route path="/invoices" component={Invoices} />
      <Route path="/market-research" component={MarketResearch} />
      <Route path="/import" component={Import} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/settings" component={Settings} />
      <Route path="/conversations" component={Conversations} />
      <Route path="/bot-config" component={BotConfiguration} />
      <Route path="/support" component={SupportChat} />
      {user.role === "admin" && (
        <>
          <Route path="/users" component={Users} />
          <Route path="/admin-inbox" component={AdminInbox} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedApp({ user }: { user: AuthUser }) {
  const { data: botStatus } = useQuery<{ status: string }>({
    queryKey: ["/api/bot/status"],
    refetchInterval: 10000,
  });

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar 
          botStatus={(botStatus?.status as "active" | "idle" | "error") ?? "idle"} 
          user={user}
        />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-4 p-3 border-b border-border bg-background sticky top-0 z-50">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <span className="text-sm font-medium hidden sm:inline">WhatsApp Bot Panel</span>
            </div>
            <ThemeToggle />
          </header>
          <SubscriptionBanner user={user} />
          <main className="flex-1 overflow-auto p-6 bg-background">
            <div className="max-w-7xl mx-auto">
              <Router user={user} />
            </div>
          </main>
          <footer className="flex items-center justify-center gap-2 p-3 border-t border-border bg-muted/30 text-sm text-muted-foreground">
            <span>Developed by Tariq Roohi</span>
            <span className="text-muted-foreground/50">|</span>
            <a 
              href="https://wa.me/923112068090" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
              data-testid="link-whatsapp-contact"
            >
              WhatsApp: 0311-2068090
            </a>
          </footer>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const [location] = useLocation();
  
  const { data: user, isLoading, error } = useQuery<AuthUser>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="space-y-4 text-center">
          <Skeleton className="h-16 w-16 rounded-xl mx-auto" />
          <Skeleton className="h-6 w-48 mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  if (error || !user) {
    if (location !== "/login") {
      return <Redirect to="/login" />;
    }
    return <Login />;
  }

  if (location === "/login") {
    return <Redirect to="/" />;
  }

  return <AuthenticatedApp user={user} />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="whatsapp-bot-theme">
        <TooltipProvider>
          <Switch>
            <Route path="/login" component={Login} />
            <Route>
              <AppContent />
            </Route>
          </Switch>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
