import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquareText, Plus, Send } from "lucide-react";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { apiGet, apiPost } from "../../lib/api";
import { useAuthStore } from "../../store/auth-store";
import { useT } from "../../lib/i18n";
import { cn } from "../../lib/utils";

type Conversation = {
  mobile: string;
  name: string;
  lastMessage: { message: string; direction: "INBOUND" | "OUTBOUND"; createdAt: string };
};

type ThreadMessage = {
  id: string;
  message: string;
  direction: "INBOUND" | "OUTBOUND";
  status: string;
  createdAt: string;
};

const POLL_INTERVAL = 5000;

export function ChatPanel() {
  const t = useT();
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [selectedMobile, setSelectedMobile] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newContact, setNewContact] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);

  const conversations = useQuery({
    queryKey: ["whatsapp-conversations"],
    queryFn: () => apiGet<Conversation[]>("/whatsapp/conversations"),
    enabled: Boolean(token),
    refetchInterval: POLL_INTERVAL
  });

  const thread = useQuery({
    queryKey: ["whatsapp-thread", selectedMobile],
    queryFn: () => apiGet<ThreadMessage[]>(`/whatsapp/messages/${selectedMobile}`),
    enabled: Boolean(token) && Boolean(selectedMobile),
    refetchInterval: POLL_INTERVAL
  });

  const send = useMutation({
    mutationFn: () => apiPost("/whatsapp/send-message", { receiver: selectedMobile, message: draft }),
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey: ["whatsapp-thread", selectedMobile] });
      queryClient.invalidateQueries({ queryKey: ["whatsapp-conversations"] });
    }
  });

  const selectedConversation = conversations.data?.find((c) => c.mobile === selectedMobile);

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]" style={{ minHeight: "60vh" }}>
      <Card className="overflow-hidden">
        <div className="border-b border-line p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-ink">{t("chatConversations")}</h3>
            <Button
              className="h-8 bg-white px-2.5 text-xs text-ink ring-1 ring-line hover:bg-field"
              onClick={() => setShowNewChat((value) => !value)}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
          {showNewChat ? (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (newContact.trim()) {
                  setSelectedMobile(newContact.trim());
                  setShowNewChat(false);
                  setNewContact("");
                }
              }}
            >
              <Input
                className="h-9 text-sm"
                placeholder={t("enterMobile")}
                value={newContact}
                onChange={(event) => setNewContact(event.target.value)}
              />
              <Button className="h-9 bg-leaf px-3 text-xs hover:bg-leaf/90">{t("start")}</Button>
            </form>
          ) : null}
        </div>
        <div className="max-h-[70vh] divide-y divide-line overflow-y-auto">
          {conversations.isLoading ? <p className="p-4 text-sm text-slate-500">{t("loadingRecords")}</p> : null}
          {!conversations.isLoading && (conversations.data ?? []).length === 0 ? (
            <p className="p-4 text-sm text-slate-500">{t("noConversationsYet")}</p>
          ) : null}
          {(conversations.data ?? []).map((conversation) => (
            <button
              key={conversation.mobile}
              onClick={() => setSelectedMobile(conversation.mobile)}
              className={cn(
                "block w-full p-4 text-left transition hover:bg-field",
                selectedMobile === conversation.mobile && "bg-field"
              )}
            >
              <p className="font-bold text-ink">{conversation.name}</p>
              <p className="mt-1 truncate text-sm text-slate-500">{conversation.lastMessage.message}</p>
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col overflow-hidden">
        {!selectedMobile ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-slate-400">
            <MessageSquareText className="h-8 w-8" />
            <p className="text-sm font-medium">{t("selectConversation")}</p>
          </div>
        ) : (
          <>
            <div className="border-b border-line p-4">
              <p className="font-bold text-ink">{selectedConversation?.name ?? selectedMobile}</p>
              <p className="text-xs text-slate-500">{selectedMobile}</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {(thread.data ?? []).map((message) => (
                <div key={message.id} className={cn("flex", message.direction === "OUTBOUND" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[75%] rounded-lg px-3 py-2 text-sm",
                      message.direction === "OUTBOUND" ? "bg-leaf text-white" : "bg-field text-ink"
                    )}
                  >
                    <p className="whitespace-pre-wrap">{message.message}</p>
                    <p className={cn("mt-1 text-[10px]", message.direction === "OUTBOUND" ? "text-white/70" : "text-slate-500")}>
                      {new Date(message.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
              {!thread.isLoading && (thread.data ?? []).length === 0 ? (
                <p className="text-center text-sm text-slate-500">{t("noMessagesYet")}</p>
              ) : null}
            </div>
            <form
              className="flex items-center gap-2 border-t border-line p-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (draft.trim()) send.mutate();
              }}
            >
              <input
                className="h-10 flex-1 rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/15"
                placeholder={t("typeMessage")}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
              <Button className="h-10 bg-leaf px-4 hover:bg-leaf/90" disabled={send.isPending || !draft.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
