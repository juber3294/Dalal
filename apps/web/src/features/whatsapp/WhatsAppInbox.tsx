import { MessageSquareText } from "lucide-react";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { navigate } from "../../lib/routing";
import { useT } from "../../lib/i18n";

export function WhatsAppInbox() {
  const t = useT();
  return (
    <Card className="p-5 sm:p-6 border border-line shadow-[0_2px_8px_-2px_rgba(0,0,0,0.02)] flex flex-col justify-between h-full">
      <div>
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky/10 text-sky border border-sky/20">
            <MessageSquareText className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-ink tracking-tight">{t("chatConversations")}</h3>
            <p className="text-xs font-semibold text-soil mt-0.5">{t("chatCopy")}</p>
          </div>
        </div>
      </div>
      <div className="mt-3.5">
        <Button
          className="h-9 w-full bg-sky/10 hover:bg-sky text-sky hover:text-white border border-sky/20 hover:border-sky text-xs font-bold transition-all flex items-center justify-center gap-2 rounded-xl"
          onClick={() => navigate("/dalal/chat")}
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          {t("openChat")}
        </Button>
      </div>
    </Card>
  );
}
