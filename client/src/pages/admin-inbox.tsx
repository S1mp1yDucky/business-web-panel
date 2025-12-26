import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Inbox,
  Send,
  Circle,
  User,
  Shield,
  Mail,
  Phone,
  X,
  CheckCheck,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SupportThread, SupportMessage } from "@shared/schema";

interface ThreadWithInfo extends SupportThread {
  username?: string;
  unreadCount: number;
  lastMessage?: string;
}

export default function AdminInbox() {
  const { toast } = useToast();
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [isOnline, setIsOnline] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: adminStatus } = useQuery<{ isOnline: boolean; lastSeenAt: string | null }>({
    queryKey: ["/api/support/admin-status"],
  });

  const { data: threads, isLoading: threadsLoading } = useQuery<ThreadWithInfo[]>({
    queryKey: ["/api/support/threads"],
  });

  const selectedThread = threads?.find(t => t.id === selectedThreadId);

  const { data: messages, isLoading: messagesLoading } = useQuery<SupportMessage[]>({
    queryKey: ["/api/support/threads", selectedThreadId, "messages"],
    enabled: !!selectedThreadId,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (online: boolean) => {
      return apiRequest("POST", "/api/support/admin-status", { isOnline: online });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support/admin-status"] });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest("POST", `/api/support/threads/${selectedThreadId}/messages`, { content });
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/support/threads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/support/threads", selectedThreadId, "messages"] });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to send message",
        description: error.message,
      });
    },
  });

  const closeThreadMutation = useMutation({
    mutationFn: async (threadId: number) => {
      return apiRequest("PATCH", `/api/support/threads/${threadId}/close`, {});
    },
    onSuccess: () => {
      setSelectedThreadId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/support/threads"] });
      toast({ title: "Thread closed" });
    },
  });

  useEffect(() => {
    if (adminStatus) {
      setIsOnline(adminStatus.isOnline);
    }
  }, [adminStatus]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.category === "support") {
        queryClient.invalidateQueries({ queryKey: ["/api/support/threads"] });
        if (selectedThreadId) {
          queryClient.invalidateQueries({ queryKey: ["/api/support/threads", selectedThreadId, "messages"] });
        }
      }
    };

    return () => ws.close();
  }, [selectedThreadId]);

  const handleStatusChange = (online: boolean) => {
    setIsOnline(online);
    updateStatusMutation.mutate(online);
  };

  const handleSend = () => {
    if (!message.trim() || !selectedThreadId) return;
    sendMessageMutation.mutate(message);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const openThreads = threads?.filter(t => t.status === "open") || [];
  const closedThreads = threads?.filter(t => t.status === "closed") || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Support Inbox</h1>
          <p className="text-muted-foreground">
            Respond to user support requests
          </p>
        </div>
        <div className="flex items-center gap-3 p-3 border rounded-md bg-card">
          <Label htmlFor="online-status" className="flex items-center gap-2">
            <Circle className={`h-3 w-3 fill-current ${isOnline ? 'text-green-500' : 'text-muted-foreground'}`} />
            {isOnline ? "Online" : "Offline"}
          </Label>
          <Switch
            id="online-status"
            checked={isOnline}
            onCheckedChange={handleStatusChange}
            data-testid="switch-online-status"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-medium flex items-center gap-2">
              <Inbox className="h-5 w-5" />
              Conversations
            </CardTitle>
            <CardDescription>
              {openThreads.length} open, {closedThreads.length} closed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[calc(100vh-380px)]">
              {threadsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
              ) : threads && threads.length > 0 ? (
                <div className="space-y-2">
                  {openThreads.length > 0 && (
                    <>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Open</p>
                      {openThreads.map((thread) => (
                        <div
                          key={thread.id}
                          onClick={() => setSelectedThreadId(thread.id)}
                          className={`p-3 rounded-md cursor-pointer border transition-colors ${
                            selectedThreadId === thread.id
                              ? 'border-primary bg-primary/5'
                              : 'border-transparent hover-elevate'
                          }`}
                          data-testid={`thread-${thread.id}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-medium text-sm">{thread.username || "Unknown User"}</span>
                            {thread.unreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs">
                                {thread.unreadCount}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {thread.lastMessage || "No messages"}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            {thread.userEmail && (
                              <Mail className="h-3 w-3 text-muted-foreground" />
                            )}
                            {thread.userWhatsApp && (
                              <Phone className="h-3 w-3 text-muted-foreground" />
                            )}
                            <span className="text-xs text-muted-foreground ml-auto">
                              {new Date(thread.lastMessageAt || thread.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                  {closedThreads.length > 0 && (
                    <>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 mt-4">Closed</p>
                      {closedThreads.slice(0, 5).map((thread) => (
                        <div
                          key={thread.id}
                          onClick={() => setSelectedThreadId(thread.id)}
                          className={`p-3 rounded-md cursor-pointer border transition-colors opacity-60 ${
                            selectedThreadId === thread.id
                              ? 'border-primary bg-primary/5'
                              : 'border-transparent hover-elevate'
                          }`}
                          data-testid={`thread-${thread.id}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm">{thread.username || "Unknown User"}</span>
                            <Badge variant="outline" className="text-xs">Closed</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                            {thread.lastMessage || "No messages"}
                          </p>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Inbox className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No support requests</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-medium">
                  {selectedThread ? (
                    <div className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {selectedThread.username || "Unknown User"}
                    </div>
                  ) : (
                    "Select a conversation"
                  )}
                </CardTitle>
                {selectedThread && (
                  <CardDescription className="flex items-center gap-3 mt-1">
                    {selectedThread.userEmail && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {selectedThread.userEmail}
                      </span>
                    )}
                    {selectedThread.userWhatsApp && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {selectedThread.userWhatsApp}
                      </span>
                    )}
                  </CardDescription>
                )}
              </div>
              {selectedThread && selectedThread.status === "open" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => closeThreadMutation.mutate(selectedThread.id)}
                  disabled={closeThreadMutation.isPending}
                  data-testid="button-close-thread"
                >
                  <X className="h-4 w-4 mr-2" />
                  Close Thread
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col overflow-hidden">
            {!selectedThreadId ? (
              <div className="flex flex-col items-center justify-center flex-1 text-center py-12">
                <Inbox className="h-16 w-16 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No conversation selected</p>
                <p className="text-muted-foreground">
                  Select a conversation from the left to view messages
                </p>
              </div>
            ) : (
              <>
                <ScrollArea className="flex-1 pr-4 min-h-[300px]">
                  {messagesLoading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                          <Skeleton className="h-16 w-3/4" />
                        </div>
                      ))}
                    </div>
                  ) : messages && messages.length > 0 ? (
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${msg.senderRole === 'admin' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg px-4 py-2 ${
                              msg.senderRole === 'admin'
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
                                {msg.senderRole === 'admin' ? 'You' : selectedThread?.username || 'User'}
                              </span>
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            <div className={`flex items-center gap-1 mt-1 text-xs ${msg.senderRole === 'admin' ? 'opacity-75' : 'text-muted-foreground'}`}>
                              <Clock className="h-3 w-3" />
                              {new Date(msg.createdAt).toLocaleTimeString()}
                              {msg.senderRole === 'admin' && msg.isRead && (
                                <CheckCheck className="h-3 w-3 ml-1" />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <p className="text-muted-foreground">No messages in this thread</p>
                    </div>
                  )}
                </ScrollArea>

                {selectedThread?.status === "open" && (
                  <div className="flex gap-2 mt-4 pt-4 border-t">
                    <Textarea
                      placeholder="Type your reply..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={handleKeyPress}
                      className="min-h-[60px] resize-none"
                      data-testid="input-admin-reply"
                    />
                    <Button
                      onClick={handleSend}
                      disabled={!message.trim() || sendMessageMutation.isPending}
                      size="icon"
                      className="h-[60px] w-[60px]"
                      data-testid="button-send-reply"
                    >
                      <Send className="h-5 w-5" />
                    </Button>
                  </div>
                )}
                {selectedThread?.status === "closed" && (
                  <div className="text-center py-4 border-t text-muted-foreground">
                    This thread has been closed
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
