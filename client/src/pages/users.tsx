import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  UserPlus,
  Trash2,
  Edit2,
  Shield,
  Crown,
  User,
  Loader2,
  Clock,
  Calendar,
  Ban,
  Eye,
  AlertTriangle,
  Gift,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface User {
  id: string;
  username: string;
  role: string;
  plan: string;
  isActive: boolean;
  subscriptionStartedAt: string | null;
  planExpiresAt: string | null;
  isRestricted: boolean;
  restrictionReason: string | null;
  createdAt: string;
}

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  premium: "Premium",
  free_trial_3day: "Free Trial (3 Days)",
  free_trial_1week: "Free Trial (1 Week)",
};

const getPlanBadgeVariant = (plan: string): "default" | "secondary" | "outline" | "destructive" => {
  if (plan === "premium") return "default";
  if (plan.startsWith("free_trial")) return "secondary";
  return "outline";
};

const getSubscriptionStatus = (user: User) => {
  if (user.isRestricted) {
    return { status: "restricted", label: "Restricted", variant: "destructive" as const };
  }
  if (!user.planExpiresAt) {
    if (user.plan === "free") return { status: "free", label: "Free Plan", variant: "outline" as const };
    return { status: "active", label: "Active (No Expiry)", variant: "default" as const };
  }
  const expiresAt = new Date(user.planExpiresAt);
  const now = new Date();
  const daysUntilExpiry = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysUntilExpiry < 0) {
    return { status: "expired", label: "Expired", variant: "destructive" as const };
  }
  if (daysUntilExpiry <= 3) {
    return { status: "expiring", label: `Expires in ${daysUntilExpiry}d`, variant: "secondary" as const };
  }
  return { status: "active", label: `Active (${daysUntilExpiry}d left)`, variant: "default" as const };
};

export default function Users() {
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [subscriptionUser, setSubscriptionUser] = useState<User | null>(null);
  const [restrictUser, setRestrictUser] = useState<User | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [newUser, setNewUser] = useState({ username: "", password: "", role: "user", plan: "free" });
  const [subscriptionData, setSubscriptionData] = useState({ plan: "", expiresAt: "" });
  const [restrictionReason, setRestrictionReason] = useState("");

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: typeof newUser) => {
      const response = await apiRequest("POST", "/api/users", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsAddDialogOpen(false);
      setNewUser({ username: "", password: "", role: "user", plan: "free" });
      toast({ title: "User created successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to create user", description: error.message });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<User> & { id: string; password?: string }) => {
      const response = await apiRequest("PATCH", `/api/users/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setEditingUser(null);
      setSubscriptionUser(null);
      setRestrictUser(null);
      toast({ title: "User updated successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to update user", description: error.message });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to delete user", description: error.message });
    },
  });

  const handleToggleActive = (user: User) => {
    updateUserMutation.mutate({ id: user.id, isActive: !user.isActive });
  };

  const handleStartSubscription = (plan: string, daysToAdd: number) => {
    if (!subscriptionUser) return;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + daysToAdd);
    updateUserMutation.mutate({
      id: subscriptionUser.id,
      plan,
      subscriptionStartedAt: new Date().toISOString(),
      planExpiresAt: expiresAt.toISOString(),
    });
  };

  const handleSetCustomExpiry = () => {
    if (!subscriptionUser || !subscriptionData.plan || !subscriptionData.expiresAt) return;
    updateUserMutation.mutate({
      id: subscriptionUser.id,
      plan: subscriptionData.plan,
      subscriptionStartedAt: new Date().toISOString(),
      planExpiresAt: new Date(subscriptionData.expiresAt).toISOString(),
    });
  };

  const handleExtendSubscription = (daysToAdd: number) => {
    if (!subscriptionUser) return;
    const currentExpiry = subscriptionUser.planExpiresAt ? new Date(subscriptionUser.planExpiresAt) : new Date();
    const newExpiry = new Date(Math.max(currentExpiry.getTime(), Date.now()));
    newExpiry.setDate(newExpiry.getDate() + daysToAdd);
    updateUserMutation.mutate({
      id: subscriptionUser.id,
      planExpiresAt: newExpiry.toISOString(),
    });
  };

  const handleRevokeSubscription = () => {
    if (!subscriptionUser) return;
    updateUserMutation.mutate({
      id: subscriptionUser.id,
      plan: "free",
      planExpiresAt: null,
      subscriptionStartedAt: null,
    });
  };

  const handleRestrictUser = () => {
    if (!restrictUser) return;
    updateUserMutation.mutate({
      id: restrictUser.id,
      isRestricted: true,
      restrictionReason,
    });
    setRestrictionReason("");
  };

  const handleUnrestrictUser = (user: User) => {
    updateUserMutation.mutate({
      id: user.id,
      isRestricted: false,
      restrictionReason: null,
    });
  };

  const trialUsers = users?.filter(u => u.plan.startsWith("free_trial")) || [];
  const premiumUsers = users?.filter(u => u.plan === "premium") || [];
  const restrictedUsers = users?.filter(u => u.isRestricted) || [];
  const expiringUsers = users?.filter(u => {
    if (!u.planExpiresAt) return false;
    const daysLeft = Math.ceil((new Date(u.planExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return daysLeft >= 0 && daysLeft <= 3;
  }) || [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">User Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage users, subscriptions, and access
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-user">
              <UserPlus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
              <DialogDescription>Create a new user account</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="new-username">Username</Label>
                <Input
                  id="new-username"
                  value={newUser.username}
                  onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                  placeholder="Enter username"
                  data-testid="input-new-username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="Enter password"
                  data-testid="input-new-password"
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={newUser.role} onValueChange={(v) => setNewUser({ ...newUser, role: v })}>
                  <SelectTrigger data-testid="select-new-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Initial Plan</Label>
                <Select value={newUser.plan} onValueChange={(v) => setNewUser({ ...newUser, plan: v })}>
                  <SelectTrigger data-testid="select-new-plan">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free (No Bot Access)</SelectItem>
                    <SelectItem value="free_trial_3day">Free Trial (3 Days)</SelectItem>
                    <SelectItem value="free_trial_1week">Free Trial (1 Week)</SelectItem>
                    <SelectItem value="premium">Premium (Unlimited)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createUserMutation.mutate(newUser)}
                disabled={createUserMutation.isPending || !newUser.username || !newUser.password}
                data-testid="button-confirm-add-user"
              >
                {createUserMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create User"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-total-users">
              {users?.length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Premium Users</CardTitle>
            <Crown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-premium-users">
              {premiumUsers.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Free Trials</CardTitle>
            <Gift className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-trial-users">
              {trialUsers.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-amber-600" data-testid="text-expiring-users">
              {expiringUsers.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {expiringUsers.length > 0 && (
        <Card className="border-amber-500/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              Subscriptions Expiring Soon (Grace Period)
            </CardTitle>
            <CardDescription>
              These users have less than 3 days remaining on their subscription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {expiringUsers.map(user => (
                <Badge key={user.id} variant="outline" className="py-1 px-3">
                  {user.username} - {PLAN_LABELS[user.plan] || user.plan} 
                  ({Math.ceil((new Date(user.planExpiresAt!).getTime() - Date.now()) / (1000 * 60 * 60 * 24))}d left)
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>Manage user accounts, subscriptions, and restrictions</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Subscription Status</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((user) => {
                const subStatus = getSubscriptionStatus(user);
                return (
                  <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {user.username}
                        {user.isRestricted && (
                          <Badge variant="destructive" className="text-xs">
                            <Ban className="h-3 w-3 mr-1" />
                            Restricted
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                        {user.role === "admin" ? <Shield className="h-3 w-3 mr-1" /> : null}
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getPlanBadgeVariant(user.plan)}>
                        {user.plan === "premium" && <Crown className="h-3 w-3 mr-1" />}
                        {user.plan.startsWith("free_trial") && <Gift className="h-3 w-3 mr-1" />}
                        {PLAN_LABELS[user.plan] || user.plan}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={subStatus.variant}>
                        {subStatus.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.planExpiresAt ? new Date(user.planExpiresAt).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={user.isActive}
                          onCheckedChange={() => handleToggleActive(user)}
                          data-testid={`switch-active-${user.id}`}
                        />
                        <span className={user.isActive ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                          {user.isActive ? "Active" : "Disabled"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setSubscriptionUser(user)}
                          title="Manage Subscription"
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                        
                        {user.isRestricted ? (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleUnrestrictUser(user)}
                            title="Remove Restriction"
                          >
                            <Ban className="h-4 w-4 text-green-600" />
                          </Button>
                        ) : (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setRestrictUser(user)}
                            title="Restrict User"
                          >
                            <Ban className="h-4 w-4 text-destructive" />
                          </Button>
                        )}

                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setViewingUser(user)}
                          title="View User Panel"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        
                        <Dialog open={editingUser?.id === user.id} onOpenChange={(open) => !open && setEditingUser(null)}>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={() => setEditingUser(user)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit User</DialogTitle>
                              <DialogDescription>Update user details for {editingUser?.username}</DialogDescription>
                            </DialogHeader>
                            {editingUser && (
                              <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                  <Label>Role</Label>
                                  <Select
                                    value={editingUser.role}
                                    onValueChange={(v) => setEditingUser({ ...editingUser, role: v })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="user">User</SelectItem>
                                      <SelectItem value="admin">Admin</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Plan</Label>
                                  <Select
                                    value={editingUser.plan}
                                    onValueChange={(v) => setEditingUser({ ...editingUser, plan: v })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="free">Free (No Bot Access)</SelectItem>
                                      <SelectItem value="free_trial_3day">Free Trial (3 Days)</SelectItem>
                                      <SelectItem value="free_trial_1week">Free Trial (1 Week)</SelectItem>
                                      <SelectItem value="premium">Premium (Unlimited)</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            )}
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setEditingUser(null)}>
                                Cancel
                              </Button>
                              <Button
                                onClick={() =>
                                  editingUser &&
                                  updateUserMutation.mutate({
                                    id: editingUser.id,
                                    role: editingUser.role,
                                    plan: editingUser.plan,
                                  })
                                }
                                disabled={updateUserMutation.isPending}
                              >
                                {updateUserMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete User</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete {user.username}? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteUserMutation.mutate(user.id)}
                                className="bg-destructive text-destructive-foreground"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!users || users.length === 0) && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No users found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!subscriptionUser} onOpenChange={(open) => !open && setSubscriptionUser(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Subscription - {subscriptionUser?.username}</DialogTitle>
            <DialogDescription>
              Current plan: {subscriptionUser && (PLAN_LABELS[subscriptionUser.plan] || subscriptionUser.plan)}
              {subscriptionUser?.planExpiresAt && (
                <> | Expires: {new Date(subscriptionUser.planExpiresAt).toLocaleDateString()}</>
              )}
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="quick" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="quick">Quick Actions</TabsTrigger>
              <TabsTrigger value="custom">Custom Expiry</TabsTrigger>
              <TabsTrigger value="extend">Extend/Revoke</TabsTrigger>
            </TabsList>
            
            <TabsContent value="quick" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-auto py-4 flex-col"
                  onClick={() => handleStartSubscription("free_trial_3day", 3)}
                  disabled={updateUserMutation.isPending}
                >
                  <Gift className="h-6 w-6 mb-2" />
                  <span className="font-medium">Start 3-Day Trial</span>
                  <span className="text-xs text-muted-foreground">Free trial for 3 days</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-auto py-4 flex-col"
                  onClick={() => handleStartSubscription("free_trial_1week", 7)}
                  disabled={updateUserMutation.isPending}
                >
                  <Gift className="h-6 w-6 mb-2" />
                  <span className="font-medium">Start 1-Week Trial</span>
                  <span className="text-xs text-muted-foreground">Free trial for 7 days</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-auto py-4 flex-col"
                  onClick={() => handleStartSubscription("premium", 30)}
                  disabled={updateUserMutation.isPending}
                >
                  <Crown className="h-6 w-6 mb-2" />
                  <span className="font-medium">Premium (1 Month)</span>
                  <span className="text-xs text-muted-foreground">30 days premium access</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-auto py-4 flex-col"
                  onClick={() => handleStartSubscription("premium", 365)}
                  disabled={updateUserMutation.isPending}
                >
                  <Crown className="h-6 w-6 mb-2" />
                  <span className="font-medium">Premium (1 Year)</span>
                  <span className="text-xs text-muted-foreground">365 days premium access</span>
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="custom" className="space-y-4 pt-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Plan</Label>
                  <Select 
                    value={subscriptionData.plan} 
                    onValueChange={(v) => setSubscriptionData({ ...subscriptionData, plan: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a plan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free_trial_3day">Free Trial (3 Days)</SelectItem>
                      <SelectItem value="free_trial_1week">Free Trial (1 Week)</SelectItem>
                      <SelectItem value="premium">Premium</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Expiration Date</Label>
                  <Input
                    type="date"
                    value={subscriptionData.expiresAt}
                    onChange={(e) => setSubscriptionData({ ...subscriptionData, expiresAt: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <Button 
                  onClick={handleSetCustomExpiry}
                  disabled={updateUserMutation.isPending || !subscriptionData.plan || !subscriptionData.expiresAt}
                  className="w-full"
                >
                  {updateUserMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Set Custom Subscription
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="extend" className="space-y-4 pt-4">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" onClick={() => handleExtendSubscription(7)} disabled={updateUserMutation.isPending}>
                    +7 Days
                  </Button>
                  <Button variant="outline" onClick={() => handleExtendSubscription(14)} disabled={updateUserMutation.isPending}>
                    +14 Days
                  </Button>
                  <Button variant="outline" onClick={() => handleExtendSubscription(30)} disabled={updateUserMutation.isPending}>
                    +30 Days
                  </Button>
                </div>
                <div className="border-t pt-4">
                  <Button 
                    variant="destructive" 
                    className="w-full"
                    onClick={handleRevokeSubscription}
                    disabled={updateUserMutation.isPending}
                  >
                    Revoke Subscription (Set to Free)
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={!!restrictUser} onOpenChange={(open) => !open && setRestrictUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restrict User - {restrictUser?.username}</DialogTitle>
            <DialogDescription>
              Restricting a user will prevent them from using the bot and accessing certain features.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Reason for Restriction</Label>
              <Textarea
                value={restrictionReason}
                onChange={(e) => setRestrictionReason(e.target.value)}
                placeholder="Enter reason for restriction (e.g., Violation of terms, Suspicious activity, etc.)"
                className="min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestrictUser(null)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleRestrictUser}
              disabled={updateUserMutation.isPending || !restrictionReason}
            >
              {updateUserMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Restrict User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingUser} onOpenChange={(open) => !open && setViewingUser(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>User Details - {viewingUser?.username}</DialogTitle>
            <DialogDescription>
              View and manage this user's configuration
            </DialogDescription>
          </DialogHeader>
          {viewingUser && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Username</Label>
                  <p className="font-medium">{viewingUser.username}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Role</Label>
                  <p className="font-medium">{viewingUser.role}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Plan</Label>
                  <p className="font-medium">{PLAN_LABELS[viewingUser.plan] || viewingUser.plan}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Status</Label>
                  <p className="font-medium">{viewingUser.isActive ? "Active" : "Disabled"}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Subscription Started</Label>
                  <p className="font-medium">
                    {viewingUser.subscriptionStartedAt 
                      ? new Date(viewingUser.subscriptionStartedAt).toLocaleString() 
                      : "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Plan Expires</Label>
                  <p className="font-medium">
                    {viewingUser.planExpiresAt 
                      ? new Date(viewingUser.planExpiresAt).toLocaleString() 
                      : "Never"}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Account Created</Label>
                  <p className="font-medium">{new Date(viewingUser.createdAt).toLocaleString()}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground text-xs">Restricted</Label>
                  <p className="font-medium">{viewingUser.isRestricted ? "Yes" : "No"}</p>
                </div>
              </div>
              {viewingUser.isRestricted && viewingUser.restrictionReason && (
                <div className="border-t pt-4">
                  <Label className="text-muted-foreground text-xs">Restriction Reason</Label>
                  <p className="text-destructive mt-1">{viewingUser.restrictionReason}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingUser(null)}>
              Close
            </Button>
            <Button onClick={() => {
              setViewingUser(null);
              if (viewingUser) setSubscriptionUser(viewingUser);
            }}>
              Manage Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
