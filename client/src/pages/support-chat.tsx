import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  MessageCircle,
  Send,
  Circle,
  User,
  Shield,
  Mail,
  Phone,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SupportThread, SupportMessage } from "@shared/schema";

interface ThreadWithInfo extends SupportThread {
  username?: string;
  unreadCount: number;
  lastMessage?: string;
}

export default function SupportChat() {
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: adminStatus } = useQuery<{ isOnline: boolean; lastSeenAt: string | null }>({
    queryKey: ["/api/support/admin-status"],
    refetchInterval: 30000,
  });

  const { data: threads, isLoading: threadsLoading } = useQuery<ThreadWithInfo[]>({
    queryKey: ["/api/support/threads"],
  });

  const activeThread = threads?.find(t => t.status === "open");

  const { data: messages, isLoading: messagesLoading } = useQuery<SupportMessage[]>({
    queryKey: ["/api/support/threads", activeThread?.id, "messages"],
    enabled: !!activeThread,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (activeThread) {
        return apiRequest("POST", `/api/support/threads/${activeThread.id}/messages`, { content });
      } else {
        return apiRequest("POST", "/api/support/threads", {
          message: content,
          userEmail: email || undefined,
          userWhatsApp: whatsapp || undefined,
        });
      }
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/support/threads"] });
      if (activeThread) {
        queryClient.invalidateQueries({ queryKey: ["/api/support/threads", activeThread.id, "messages"] });
      }
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to send message",
        description: error.message,
      });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.category === "support") {
        queryClient.invalidateQueries({ queryKey: ["/api/support/threads"] });
        if (activeThread) {
          queryClient.invalidateQueries({ queryKey: ["/api/support/threads", activeThread.id, "messages"] });
        }
      }
    };

    return () => ws.close();
  }, [activeThread]);

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium">Live Support</h1>
        <p className="text-muted-foreground">
          Chat directly with our support team
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Circle 
            className={`h-3 w-3 fill-current ${adminStatus?.isOnline ? 'text-green-500' : 'text-muted-foreground'}`} 
          />
          <span className="text-sm">
            Admin is {adminStatus?.isOnline ? (
              <Badge variant="secondary" className="ml-1">Online</Badge>
            ) : (
              <span className="text-muted-foreground">Offline</span>
            )}
          </span>
        </div>
      </div>

      <Card className="h-[calc(100vh-280px)] flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            {activeThread ? "Your Conversation" : "Start a Conversation"}
          </CardTitle>
          <CardDescription>
            {activeThread 
              ? "Send a message and we'll respond as soon as possible"
              : "Enter your contact details and start chatting"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col overflow-hidden">
          {!activeThread && !threadsLoading && (
            <div className="space-y-4 mb-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email (optional)
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    data-testid="input-support-email"
                  />
                  <p className="text-xs text-muted-foreground">
                    Get email notifications when we reply
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    WhatsApp (optional)
                  </Label>
                  <Input
                    id="whatsapp"
                    placeholder="+92 3XX XXXXXXX"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    data-testid="input-support-whatsapp"
                  />
                  <p className="text-xs text-muted-foreground">
                    Get WhatsApp notifications when we reply
                  </p>
                </div>
              </div>
            </div>
          )}

          <ScrollArea className="flex-1 pr-4">
            {threadsLoading || messagesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : ''}`}>
                    <Skeleton className="h-16 w-3/4" />
                  </div>
                ))}
              </div>
            ) : messages && messages.length > 0 ? (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.senderRole === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        msg.senderRole === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {msg.senderRole === 'admin' ? (
                          <Shield className="h-3 w-3" />
                        ) : (
                          <User className="h-3 w-3" />
                        )}
                        <span className="text-xs opacity-75">
                          {msg.senderRole === 'admin' ? 'Support' : 'You'}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                      <p className={`text-xs mt-1 ${msg.senderRole === 'user' ? 'opacity-75' : 'text-muted-foreground'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No messages yet</p>
                <p className="text-sm text-muted-foreground">
                  Send a message to start a conversation
                </p>
              </div>
            )}
          </ScrollArea>

          <div className="flex gap-2 mt-4 pt-4 border-t">
            <Textarea
              placeholder="Type your message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              className="min-h-[60px] resize-none"
              data-testid="input-support-message"
            />
            <Button
              onClick={handleSend}
              disabled={!message.trim() || sendMessageMutation.isPending}
              size="icon"
              className="h-[60px] w-[60px]"
              data-testid="button-send-message"
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
