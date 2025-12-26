import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  MessageSquare,
  Search,
  User,
  Clock,
  Globe,
  MoreVertical,
  ChevronRight,
  Phone,
  Bot,
  ShoppingCart,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CustomerConversation, ChatMessage } from "@shared/schema";

interface ConversationWithMessages extends CustomerConversation {
  messages?: ChatMessage[];
  lastMessage?: string;
  messageCount?: number;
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
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function ConversationCard({
  conversation,
  onClick,
}: {
  conversation: ConversationWithMessages;
  onClick: () => void;
}) {
  const initials = conversation.customerName
    ? conversation.customerName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : conversation.customerPhone.slice(-2);

  return (
    <div
      className="flex items-center gap-4 p-4 border border-border rounded-md hover-elevate cursor-pointer transition-all"
      onClick={onClick}
      data-testid={`conversation-${conversation.id}`}
    >
      <Avatar className="h-12 w-12">
        <AvatarFallback className="bg-primary/10 text-primary">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium truncate">
            {conversation.customerName || conversation.customerPhone}
          </p>
          {conversation.language && (
            <Badge variant="outline" className="text-xs">
              {conversation.language === "ur" ? "اردو" : "EN"}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground truncate">
          {conversation.lastMessage || "No messages yet"}
        </p>
        <div className="flex items-center gap-3 mt-1">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTimeAgo(conversation.lastMessageAt?.toString() ?? conversation.createdAt.toString())}
          </span>
          {conversation.messageCount !== undefined && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {conversation.messageCount}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge
          variant={conversation.status === "active" ? "default" : "secondary"}
        >
          {conversation.status}
        </Badge>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const isBot = message.role === "assistant";

  return (
    <div
      className={`flex gap-3 ${isBot ? "" : "flex-row-reverse"}`}
      data-testid={`message-${message.id}`}
    >
      <Avatar className="h-8 w-8 flex-shrink-0">
        <AvatarFallback className={isBot ? "bg-primary text-primary-foreground" : "bg-muted"}>
          {isBot ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>
      <div
        className={`max-w-[70%] rounded-lg p-3 ${
          isBot ? "bg-muted" : "bg-primary text-primary-foreground"
        }`}
      >
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        {message.intent && (
          <Badge variant="outline" className="mt-2 text-xs">
            Intent: {message.intent}
          </Badge>
        )}
        <p className={`text-xs mt-2 ${isBot ? "text-muted-foreground" : "text-primary-foreground/70"}`}>
          {new Date(message.createdAt).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}

function ConversationDetails({
  conversation,
  onClose,
}: {
  conversation: ConversationWithMessages;
  onClose: () => void;
}) {
  const { data: messages, isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/conversations", conversation.id, "messages"],
    enabled: !!conversation.id,
  });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-4 p-4 border-b border-border">
        <Avatar className="h-12 w-12">
          <AvatarFallback className="bg-primary/10 text-primary">
            {conversation.customerName
              ? conversation.customerName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)
              : conversation.customerPhone.slice(-2)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <p className="font-medium">
            {conversation.customerName || "Unknown Customer"}
          </p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="h-3 w-3" />
            {conversation.customerPhone}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={conversation.status === "active" ? "default" : "secondary"}>
            {conversation.status}
          </Badge>
          {conversation.language && (
            <Badge variant="outline">
              {conversation.language === "ur" ? "Urdu" : "English"}
            </Badge>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={`flex gap-3 ${i % 2 === 0 ? "flex-row-reverse" : ""}`}>
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-20 w-48 rounded-lg" />
              </div>
            ))}
          </div>
        ) : messages && messages.length > 0 ? (
          <div className="space-y-4">
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No messages in this conversation</p>
          </div>
        )}
      </ScrollArea>

      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground text-center">
          This is a read-only view of the WhatsApp conversation
        </p>
      </div>
    </div>
  );
}

export default function ConversationsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationWithMessages | null>(null);

  const { data: conversations, isLoading } = useQuery<ConversationWithMessages[]>({
    queryKey: ["/api/conversations"],
  });

  const filteredConversations = conversations?.filter((conv) => {
    const matchesSearch =
      conv.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.customerPhone.includes(searchQuery);
    const matchesStatus = statusFilter === "all" || conv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeCount = conversations?.filter((c) => c.status === "active").length ?? 0;
  const closedCount = conversations?.filter((c) => c.status === "closed").length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Conversations</h1>
          <p className="text-muted-foreground">
            View and monitor customer conversations
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="gap-1">
            <span className="h-2 w-2 rounded-full bg-status-online" />
            {activeCount} Active
          </Badge>
          <Badge variant="outline" className="gap-1">
            <span className="h-2 w-2 rounded-full bg-muted-foreground" />
            {closedCount} Closed
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-conversations"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[160px]" data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px]">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 p-4 border border-border rounded-md">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-6 w-16" />
                  </div>
                ))}
              </div>
            ) : filteredConversations && filteredConversations.length > 0 ? (
              <div className="space-y-3">
                {filteredConversations.map((conversation) => (
                  <ConversationCard
                    key={conversation.id}
                    conversation={conversation}
                    onClick={() => setSelectedConversation(conversation)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No conversations found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {searchQuery || statusFilter !== "all"
                    ? "Try adjusting your search or filters"
                    : "Conversations will appear here when customers message the bot"}
                </p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog
        open={!!selectedConversation}
        onOpenChange={(open) => !open && setSelectedConversation(null)}
      >
        <DialogContent className="max-w-2xl h-[80vh] flex flex-col p-0">
          {selectedConversation && (
            <ConversationDetails
              conversation={selectedConversation}
              onClose={() => setSelectedConversation(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
