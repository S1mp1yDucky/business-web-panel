import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Bot,
  Settings,
  Key,
  Phone,
  Link2,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  MessageSquare,
  Languages,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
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

interface BotConfig {
  id?: number;
  userId?: string;
  whatsappPhoneNumberId?: string;
  whatsappBusinessAccountId?: string;
  webhookVerifyToken?: string;
  isConfigured: boolean;
  hasAccessToken: boolean;
  businessName?: string;
  welcomeMessage?: string;
  responseLanguage?: string;
  responseStyle?: string;
  customInstructions?: string;
  lastSyncAt?: string;
}

export default function BotConfiguration() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({
    whatsappPhoneNumberId: "",
    whatsappBusinessAccountId: "",
    accessToken: "",
    webhookVerifyToken: "",
    businessName: "",
    welcomeMessage: "",
    responseLanguage: "en",
    responseStyle: "friendly",
    customInstructions: "",
  });

  const { data: config, isLoading } = useQuery<BotConfig>({
    queryKey: ["/api/bot-config"],
  });

  useEffect(() => {
    if (config) {
      setFormData({
        whatsappPhoneNumberId: config.whatsappPhoneNumberId || "",
        whatsappBusinessAccountId: config.whatsappBusinessAccountId || "",
        accessToken: "",
        webhookVerifyToken: config.webhookVerifyToken || "",
        businessName: config.businessName || "",
        welcomeMessage: config.welcomeMessage || "",
        responseLanguage: config.responseLanguage || "en",
        responseStyle: config.responseStyle || "friendly",
        customInstructions: config.customInstructions || "",
      });
    }
  }, [config]);

  const updateConfigMutation = useMutation({
    mutationFn: async (data: Partial<typeof formData>) => {
      const response = await apiRequest("PUT", "/api/bot-config", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bot-config"] });
      toast({ title: "Configuration saved successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to save configuration", description: error.message });
    },
  });

  const [connectionTestResult, setConnectionTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      setConnectionTestResult(null);
      const response = await apiRequest("POST", "/api/bot-config/test-connection");
      return response.json();
    },
    onSuccess: (data) => {
      setConnectionTestResult(data);
      if (data.success) {
        toast({ title: "Connection successful", description: data.message });
      } else {
        toast({ variant: "destructive", title: "Connection failed", description: data.message });
      }
    },
    onError: (error: Error) => {
      setConnectionTestResult({ success: false, message: error.message });
      toast({ variant: "destructive", title: "Test failed", description: error.message });
    },
  });

  const canTestConnection = config?.isConfigured || (formData.whatsappPhoneNumberId && formData.accessToken);

  const handleSubmitWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfigMutation.mutate({
      whatsappPhoneNumberId: formData.whatsappPhoneNumberId,
      whatsappBusinessAccountId: formData.whatsappBusinessAccountId,
      accessToken: formData.accessToken || undefined,
      webhookVerifyToken: formData.webhookVerifyToken,
    });
  };

  const handleSubmitAI = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfigMutation.mutate({
      businessName: formData.businessName,
      welcomeMessage: formData.welcomeMessage,
      responseLanguage: formData.responseLanguage,
      responseStyle: formData.responseStyle,
      customInstructions: formData.customInstructions,
    });
  };

  const webhookUrl = typeof window !== "undefined" ? `${window.location.origin}/api/webhook/whatsapp` : "";

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Webhook URL copied to clipboard" });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium">Bot Configuration</h1>
        <p className="text-muted-foreground mt-1">
          Set up your WhatsApp bot and customize AI responses
        </p>
      </div>

      <div className="flex items-center gap-4">
        <Badge variant={config?.isConfigured ? "default" : "secondary"}>
          {config?.isConfigured ? (
            <>
              <CheckCircle className="h-3 w-3 mr-1" />
              WhatsApp Connected
            </>
          ) : (
            <>
              <AlertCircle className="h-3 w-3 mr-1" />
              WhatsApp Not Configured
            </>
          )}
        </Badge>
      </div>

      <Tabs defaultValue="whatsapp" className="space-y-6">
        <TabsList>
          <TabsTrigger value="whatsapp" data-testid="tab-whatsapp">
            <Phone className="h-4 w-4 mr-2" />
            WhatsApp Setup
          </TabsTrigger>
          <TabsTrigger value="ai" data-testid="tab-ai">
            <Sparkles className="h-4 w-4 mr-2" />
            AI Responses
          </TabsTrigger>
          <TabsTrigger value="webhook" data-testid="tab-webhook">
            <Link2 className="h-4 w-4 mr-2" />
            Webhook
          </TabsTrigger>
        </TabsList>

        <TabsContent value="whatsapp" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    WhatsApp Cloud API Configuration
                  </CardTitle>
                  <CardDescription>
                    Enter your Meta WhatsApp Business API credentials
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitWhatsApp} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="phoneNumberId" className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        Phone Number ID
                      </Label>
                      <Input
                        id="phoneNumberId"
                        value={formData.whatsappPhoneNumberId}
                        onChange={(e) => setFormData({ ...formData, whatsappPhoneNumberId: e.target.value })}
                        placeholder="e.g., 123456789012345"
                        data-testid="input-phone-number-id"
                      />
                      <p className="text-xs text-muted-foreground">
                        Found in Meta Business Suite under WhatsApp &gt; Getting Started
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="businessAccountId" className="flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        WhatsApp Business Account ID
                      </Label>
                      <Input
                        id="businessAccountId"
                        value={formData.whatsappBusinessAccountId}
                        onChange={(e) => setFormData({ ...formData, whatsappBusinessAccountId: e.target.value })}
                        placeholder="e.g., 123456789012345"
                        data-testid="input-business-account-id"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="accessToken" className="flex items-center gap-2">
                        <Key className="h-4 w-4" />
                        Access Token
                      </Label>
                      <Input
                        id="accessToken"
                        type="password"
                        value={formData.accessToken}
                        onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                        placeholder={config?.hasAccessToken ? "Token is set (enter new value to update)" : "Enter your permanent access token"}
                        data-testid="input-access-token"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="verifyToken" className="flex items-center gap-2">
                        <Link2 className="h-4 w-4" />
                        Webhook Verify Token
                      </Label>
                      <Input
                        id="verifyToken"
                        value={formData.webhookVerifyToken}
                        onChange={(e) => setFormData({ ...formData, webhookVerifyToken: e.target.value })}
                        placeholder="Enter a custom verification token"
                        data-testid="input-verify-token"
                      />
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <Button
                        type="submit"
                        disabled={updateConfigMutation.isPending}
                        data-testid="button-save-whatsapp"
                      >
                        {updateConfigMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          "Save WhatsApp Settings"
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={!canTestConnection || testConnectionMutation.isPending}
                        onClick={() => testConnectionMutation.mutate()}
                        data-testid="button-test-connection"
                      >
                        {testConnectionMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          <>
                            <Wifi className="h-4 w-4 mr-2" />
                            Test Connection
                          </>
                        )}
                      </Button>
                    </div>

                    {connectionTestResult && (
                      <div className={`flex items-center gap-2 p-3 rounded-md mt-4 ${
                        connectionTestResult.success 
                          ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400" 
                          : "bg-destructive/10 text-destructive"
                      }`}>
                        {connectionTestResult.success ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <WifiOff className="h-4 w-4" />
                        )}
                        <span className="text-sm">{connectionTestResult.message}</span>
                      </div>
                    )}
                  </form>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Setup Guide</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium shrink-0">
                        1
                      </div>
                      <div>
                        <p className="font-medium text-sm">Create Meta Developer Account</p>
                        <p className="text-xs text-muted-foreground">developers.facebook.com</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium shrink-0">
                        2
                      </div>
                      <div>
                        <p className="font-medium text-sm">Add WhatsApp Product</p>
                        <p className="text-xs text-muted-foreground">To your Business App</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium shrink-0">
                        3
                      </div>
                      <div>
                        <p className="font-medium text-sm">Get Credentials</p>
                        <p className="text-xs text-muted-foreground">Phone Number ID & Token</p>
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full" asChild>
                    <a
                      href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Full Documentation
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ai" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                AI Response Settings
              </CardTitle>
              <CardDescription>
                Customize how your bot responds to customers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitAI} className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input
                      id="businessName"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      placeholder="e.g., PC Gaming Hub"
                      data-testid="input-business-name"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your business name used in bot responses
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="responseLanguage" className="flex items-center gap-2">
                      <Languages className="h-4 w-4" />
                      Response Language
                    </Label>
                    <Select
                      value={formData.responseLanguage}
                      onValueChange={(v) => setFormData({ ...formData, responseLanguage: v })}
                    >
                      <SelectTrigger data-testid="select-language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="ur_roman">Urdu (Roman Script)</SelectItem>
                        <SelectItem value="ur_native">Urdu (Native Script)</SelectItem>
                        <SelectItem value="auto">Auto-detect (All Languages)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Choose the language style for bot responses
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="responseStyle">Response Style</Label>
                  <Select
                    value={formData.responseStyle}
                    onValueChange={(v) => setFormData({ ...formData, responseStyle: v })}
                  >
                    <SelectTrigger data-testid="select-style">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="friendly">Friendly & Casual</SelectItem>
                      <SelectItem value="professional">Professional & Formal</SelectItem>
                      <SelectItem value="helpful">Helpful & Detailed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="welcomeMessage" className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Welcome Message
                  </Label>
                  <Textarea
                    id="welcomeMessage"
                    value={formData.welcomeMessage}
                    onChange={(e) => setFormData({ ...formData, welcomeMessage: e.target.value })}
                    placeholder="e.g., Welcome to PC Gaming Hub! How can I help you today?"
                    rows={3}
                    data-testid="input-welcome-message"
                  />
                  <p className="text-xs text-muted-foreground">
                    Sent when a customer starts a new conversation
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customInstructions">Custom Instructions</Label>
                  <Textarea
                    id="customInstructions"
                    value={formData.customInstructions}
                    onChange={(e) => setFormData({ ...formData, customInstructions: e.target.value })}
                    placeholder="e.g., Always mention free delivery for orders above PKR 50,000. Recommend high-end products for gamers..."
                    rows={5}
                    data-testid="input-custom-instructions"
                  />
                  <p className="text-xs text-muted-foreground">
                    Additional instructions to refine how the AI responds
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={updateConfigMutation.isPending}
                  data-testid="button-save-ai"
                >
                  {updateConfigMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save AI Settings"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webhook" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                Webhook Configuration
              </CardTitle>
              <CardDescription>
                Configure this webhook URL in your Meta Developer App
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <div className="flex gap-2">
                  <Input value={webhookUrl} readOnly className="font-mono text-sm" />
                  <Button variant="outline" size="icon" onClick={copyWebhookUrl}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Verify Token</Label>
                <Input
                  value={formData.webhookVerifyToken || "(not set)"}
                  readOnly
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Set in WhatsApp Setup tab, use this when configuring webhook in Meta
                </p>
              </div>

              <Separator />

              <div className="space-y-3">
                <Label>Required Webhook Fields</Label>
                <div className="grid gap-2 md:grid-cols-3">
                  <Badge variant="outline" className="justify-center py-2">messages</Badge>
                  <Badge variant="outline" className="justify-center py-2">message_deliveries</Badge>
                  <Badge variant="outline" className="justify-center py-2">message_reads</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Subscribe to these fields in your Meta Developer App webhook settings
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
