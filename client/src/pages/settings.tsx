import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Settings,
  Save,
  Phone,
  Globe,
  Bot,
  Bell,
  Package,
  Building,
  Plus,
  Trash2,
  CheckCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { AdminContact, InsertAdminContact } from "@shared/schema";

interface BotSettings {
  businessName: string;
  businessPhone: string;
  operatingHours: string;
  welcomeMessage: string;
  fallbackMessage: string;
  languageSupport: string[];
  allowOutOfStockOrders: boolean;
  autoReply: boolean;
  notifyOnError: boolean;
  notifyOnDailyReport: boolean;
  notifyOnWeeklyReport: boolean;
  notifyOnMonthlyReport: boolean;
  notifyOnHumanHandoff: boolean;
  notifyOnOutOfStock: boolean;
  notifyOnOrderPlaced: boolean;
  notifyOnOrderCanceled: boolean;
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [hasChanges, setHasChanges] = useState(false);

  const { data: settings, isLoading: settingsLoading } = useQuery<BotSettings>({
    queryKey: ["/api/settings"],
  });

  const { data: adminContacts, isLoading: contactsLoading } = useQuery<AdminContact[]>({
    queryKey: ["/api/admin-contacts"],
  });

  const [formData, setFormData] = useState<BotSettings>({
    businessName: "",
    businessPhone: "",
    operatingHours: "",
    welcomeMessage: "",
    fallbackMessage: "",
    languageSupport: ["en", "ur"],
    allowOutOfStockOrders: false,
    autoReply: true,
    notifyOnError: true,
    notifyOnDailyReport: true,
    notifyOnWeeklyReport: true,
    notifyOnMonthlyReport: true,
    notifyOnHumanHandoff: true,
    notifyOnOutOfStock: true,
    notifyOnOrderPlaced: true,
    notifyOnOrderCanceled: true,
  });

  const [newContact, setNewContact] = useState<InsertAdminContact>({
    phone: "",
    name: "",
    notifyOnError: true,
    notifyOnReport: true,
  });

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: BotSettings) => {
      return apiRequest("PUT", "/api/settings", data);
    },
    onSuccess: () => {
      toast({
        title: "Settings Saved",
        description: "Your settings have been updated successfully.",
      });
      setHasChanges(false);
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings.",
        variant: "destructive",
      });
    },
  });

  const addContactMutation = useMutation({
    mutationFn: async (data: InsertAdminContact) => {
      return apiRequest("POST", "/api/admin-contacts", data);
    },
    onSuccess: () => {
      toast({
        title: "Contact Added",
        description: "Admin contact has been added successfully.",
      });
      setNewContact({ phone: "", name: "", notifyOnError: true, notifyOnReport: true });
      queryClient.invalidateQueries({ queryKey: ["/api/admin-contacts"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add contact.",
        variant: "destructive",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/admin-contacts/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Contact Removed",
        description: "Admin contact has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin-contacts"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove contact.",
        variant: "destructive",
      });
    },
  });

  const handleChange = (key: keyof BotSettings, value: unknown) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    updateSettingsMutation.mutate(formData);
  };

  const handleAddContact = () => {
    if (!newContact.phone) {
      toast({
        title: "Error",
        description: "Phone number is required.",
        variant: "destructive",
      });
      return;
    }
    addContactMutation.mutate(newContact);
  };

  const toggleLanguage = (lang: string) => {
    const current = formData.languageSupport;
    if (current.includes(lang)) {
      if (current.length > 1) {
        handleChange(
          "languageSupport",
          current.filter((l) => l !== lang)
        );
      }
    } else {
      handleChange("languageSupport", [...current, lang]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Settings</h1>
          <p className="text-muted-foreground">
            Configure your WhatsApp bot and business settings
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={!hasChanges || updateSettingsMutation.isPending}
          data-testid="button-save-settings"
        >
          {updateSettingsMutation.isPending ? (
            <>
              <Save className="h-4 w-4 mr-2 animate-pulse" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      <Tabs defaultValue="business" className="space-y-6">
        <TabsList>
          <TabsTrigger value="business" data-testid="tab-business">
            <Building className="h-4 w-4 mr-2" />
            Business
          </TabsTrigger>
          <TabsTrigger value="bot" data-testid="tab-bot">
            <Bot className="h-4 w-4 mr-2" />
            Bot Settings
          </TabsTrigger>
          <TabsTrigger value="notifications" data-testid="tab-notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="inventory" data-testid="tab-inventory">
            <Package className="h-4 w-4 mr-2" />
            Inventory
          </TabsTrigger>
        </TabsList>

        <TabsContent value="business">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Business Information</CardTitle>
              <CardDescription>
                Configure your business details shown to customers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {settingsLoading ? (
                <SettingsSkeleton />
              ) : (
                <div className="space-y-6 max-w-2xl">
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input
                      id="businessName"
                      value={formData.businessName}
                      onChange={(e) => handleChange("businessName", e.target.value)}
                      placeholder="e.g., PC Gaming Hub"
                      data-testid="input-business-name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="businessPhone">Business Phone</Label>
                    <Input
                      id="businessPhone"
                      value={formData.businessPhone}
                      onChange={(e) => handleChange("businessPhone", e.target.value)}
                      placeholder="+92 XXX XXXXXXX"
                      data-testid="input-business-phone"
                    />
                    <p className="text-xs text-muted-foreground">
                      Pakistani format: +92 followed by 10 digits
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="operatingHours">Operating Hours</Label>
                    <Input
                      id="operatingHours"
                      value={formData.operatingHours}
                      onChange={(e) => handleChange("operatingHours", e.target.value)}
                      placeholder="e.g., Mon-Sat 10:00 AM - 8:00 PM"
                      data-testid="input-operating-hours"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bot">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">Bot Messages</CardTitle>
                <CardDescription>
                  Customize automated messages sent by the bot
                </CardDescription>
              </CardHeader>
              <CardContent>
                {settingsLoading ? (
                  <SettingsSkeleton />
                ) : (
                  <div className="space-y-6 max-w-2xl">
                    <div className="space-y-2">
                      <Label htmlFor="welcomeMessage">Welcome Message</Label>
                      <Textarea
                        id="welcomeMessage"
                        value={formData.welcomeMessage}
                        onChange={(e) => handleChange("welcomeMessage", e.target.value)}
                        placeholder="Welcome to our store! How can I help you today?"
                        rows={3}
                        data-testid="input-welcome-message"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fallbackMessage">Fallback Message</Label>
                      <Textarea
                        id="fallbackMessage"
                        value={formData.fallbackMessage}
                        onChange={(e) => handleChange("fallbackMessage", e.target.value)}
                        placeholder="I'm sorry, I didn't understand that. Could you please rephrase?"
                        rows={3}
                        data-testid="input-fallback-message"
                      />
                      <p className="text-xs text-muted-foreground">
                        Shown when the bot doesn't understand a message
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">Language Support</CardTitle>
                <CardDescription>
                  Enable languages the bot should respond in
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <div
                    className={`flex items-center gap-2 px-4 py-2 border rounded-md cursor-pointer transition-colors ${
                      formData.languageSupport.includes("en")
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
                    onClick={() => toggleLanguage("en")}
                  >
                    <Globe className="h-4 w-4" />
                    <span>English</span>
                    {formData.languageSupport.includes("en") && (
                      <CheckCircle className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div
                    className={`flex items-center gap-2 px-4 py-2 border rounded-md cursor-pointer transition-colors ${
                      formData.languageSupport.includes("ur_roman")
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
                    onClick={() => toggleLanguage("ur_roman")}
                  >
                    <Globe className="h-4 w-4" />
                    <span>Urdu (Roman)</span>
                    {formData.languageSupport.includes("ur_roman") && (
                      <CheckCircle className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div
                    className={`flex items-center gap-2 px-4 py-2 border rounded-md cursor-pointer transition-colors ${
                      formData.languageSupport.includes("ur")
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
                    onClick={() => toggleLanguage("ur")}
                  >
                    <Globe className="h-4 w-4" />
                    <span>Urdu (اردو)</span>
                    {formData.languageSupport.includes("ur") && (
                      <CheckCircle className="h-4 w-4 text-primary" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">Bot Behavior</CardTitle>
                <CardDescription>
                  Control how the bot responds to customers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Auto Reply</p>
                      <p className="text-sm text-muted-foreground">
                        Automatically respond to incoming messages
                      </p>
                    </div>
                    <Switch
                      checked={formData.autoReply}
                      onCheckedChange={(v) => handleChange("autoReply", v)}
                      data-testid="switch-auto-reply"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">Admin Contacts</CardTitle>
                <CardDescription>
                  Phone numbers to receive notifications and reports
                </CardDescription>
              </CardHeader>
              <CardContent>
                {contactsLoading ? (
                  <SettingsSkeleton />
                ) : (
                  <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <Input
                          value={newContact.phone}
                          onChange={(e) =>
                            setNewContact({ ...newContact, phone: e.target.value })
                          }
                          placeholder="+92 3XX XXXXXXX"
                          data-testid="input-new-contact-phone"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Name (Optional)</Label>
                        <Input
                          value={newContact.name ?? ""}
                          onChange={(e) =>
                            setNewContact({ ...newContact, name: e.target.value })
                          }
                          placeholder="Admin Name"
                          data-testid="input-new-contact-name"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          onClick={handleAddContact}
                          disabled={addContactMutation.isPending}
                          data-testid="button-add-contact"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Contact
                        </Button>
                      </div>
                    </div>

                    {adminContacts && adminContacts.length > 0 ? (
                      <div className="space-y-3">
                        {adminContacts.map((contact) => (
                          <div
                            key={contact.id}
                            className="flex items-center justify-between gap-4 p-4 border border-border rounded-md"
                            data-testid={`contact-${contact.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <Phone className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{contact.phone}</p>
                                {contact.name && (
                                  <p className="text-sm text-muted-foreground">
                                    {contact.name}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="flex gap-2">
                                {contact.notifyOnError && (
                                  <Badge variant="outline">Errors</Badge>
                                )}
                                {contact.notifyOnReport && (
                                  <Badge variant="outline">Reports</Badge>
                                )}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteContactMutation.mutate(contact.id)}
                                disabled={deleteContactMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Phone className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No admin contacts added</p>
                        <p className="text-xs mt-1">
                          Add contacts to receive error notifications and reports
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-medium">Notification Preferences</CardTitle>
                <CardDescription>
                  Choose what notifications to receive
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide pb-2">Customer Activity</p>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Human Agent Request</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified when a customer wants to speak with a human agent
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnHumanHandoff}
                      onCheckedChange={(v) => handleChange("notifyOnHumanHandoff", v)}
                      data-testid="switch-notify-human-handoff"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Order Placed</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified when a new order is placed
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnOrderPlaced}
                      onCheckedChange={(v) => handleChange("notifyOnOrderPlaced", v)}
                      data-testid="switch-notify-order-placed"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Order Canceled</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified when an order is canceled
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnOrderCanceled}
                      onCheckedChange={(v) => handleChange("notifyOnOrderCanceled", v)}
                      data-testid="switch-notify-order-canceled"
                    />
                  </div>
                  
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide pb-2 pt-4">Inventory Alerts</p>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Out of Stock Alert</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified when a product goes out of stock
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnOutOfStock}
                      onCheckedChange={(v) => handleChange("notifyOnOutOfStock", v)}
                      data-testid="switch-notify-out-of-stock"
                    />
                  </div>
                  
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide pb-2 pt-4">System Notifications</p>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Error Alerts</p>
                      <p className="text-sm text-muted-foreground">
                        Get notified when the bot encounters an error
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnError}
                      onCheckedChange={(v) => handleChange("notifyOnError", v)}
                      data-testid="switch-notify-error"
                    />
                  </div>
                  
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide pb-2 pt-4">Reports</p>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Daily Reports</p>
                      <p className="text-sm text-muted-foreground">
                        Receive daily summary reports
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnDailyReport}
                      onCheckedChange={(v) => handleChange("notifyOnDailyReport", v)}
                      data-testid="switch-notify-daily"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Weekly Reports</p>
                      <p className="text-sm text-muted-foreground">
                        Receive weekly performance reports
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnWeeklyReport}
                      onCheckedChange={(v) => handleChange("notifyOnWeeklyReport", v)}
                      data-testid="switch-notify-weekly"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Monthly Reports</p>
                      <p className="text-sm text-muted-foreground">
                        Receive monthly business reports
                      </p>
                    </div>
                    <Switch
                      checked={formData.notifyOnMonthlyReport}
                      onCheckedChange={(v) => handleChange("notifyOnMonthlyReport", v)}
                      data-testid="switch-notify-monthly"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="inventory">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">Inventory Settings</CardTitle>
              <CardDescription>
                Configure how the bot handles product availability
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center justify-between gap-4 p-4 border border-border rounded-md">
                  <div>
                    <p className="font-medium">Allow Out-of-Stock Orders</p>
                    <p className="text-sm text-muted-foreground">
                      Let customers order products that are currently out of stock.
                      They will be notified when the product becomes available.
                    </p>
                  </div>
                  <Switch
                    checked={formData.allowOutOfStockOrders}
                    onCheckedChange={(v) => handleChange("allowOutOfStockOrders", v)}
                    data-testid="switch-allow-backorder"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
