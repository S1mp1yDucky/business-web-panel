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
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface BotConfig {
  id?: number;
  whatsappPhoneNumberId?: string;
  whatsappBusinessAccountId?: string;
  webhookVerifyToken?: string;
  isConfigured: boolean;
  hasAccessToken: boolean;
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
      });
    }
  }, [config]);

  const updateConfigMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfigMutation.mutate(formData);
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
          Connect your WhatsApp Business account to enable the bot
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    WhatsApp Cloud API Configuration
                  </CardTitle>
                  <CardDescription>
                    Enter your Meta WhatsApp Business API credentials
                  </CardDescription>
                </div>
                <Badge variant={config?.isConfigured ? "default" : "secondary"}>
                  {config?.isConfigured ? (
                    <>
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Connected
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Not Configured
                    </>
                  )}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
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
                  <p className="text-xs text-muted-foreground">
                    Generate a permanent token from Meta Developer Console
                  </p>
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
                  <p className="text-xs text-muted-foreground">
                    A custom string used to verify webhook requests from Meta
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={updateConfigMutation.isPending}
                  data-testid="button-save-config"
                >
                  {updateConfigMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Configuration"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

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
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <div className="flex gap-2">
                  <Input value={webhookUrl} readOnly className="font-mono text-sm" />
                  <Button variant="outline" size="icon" onClick={copyWebhookUrl}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="text-sm text-muted-foreground space-y-2">
                <p>Subscribe to these webhook fields:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>messages</li>
                  <li>message_deliveries</li>
                  <li>message_reads</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Setup Guide</CardTitle>
              <CardDescription>Follow these steps to connect your bot</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">
                    1
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">Create Meta Developer Account</p>
                    <p className="text-xs text-muted-foreground">
                      Go to developers.facebook.com and create an account
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">
                    2
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">Create a Business App</p>
                    <p className="text-xs text-muted-foreground">
                      Add WhatsApp product to your app
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">
                    3
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">Get Your Credentials</p>
                    <p className="text-xs text-muted-foreground">
                      Copy Phone Number ID and generate Access Token
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">
                    4
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">Configure Webhook</p>
                    <p className="text-xs text-muted-foreground">
                      Add webhook URL and verify token in Meta console
                    </p>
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
                  View Full Documentation
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Connection Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">API Configured</span>
                {config?.isConfigured ? (
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Yes
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    No
                  </Badge>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Access Token</span>
                {config?.hasAccessToken ? (
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Set
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Not Set
                  </Badge>
                )}
              </div>
              {config?.lastSyncAt && (
                <div className="text-xs text-muted-foreground">
                  Last synced: {new Date(config.lastSyncAt).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
