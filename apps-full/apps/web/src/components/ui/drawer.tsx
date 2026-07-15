import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useT } from "../../lib/i18n";

export function Drawer({
  open,
  title,
  subtitle,
  children,
  footer,
  onClose
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
}) {
  const t = useT();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-line bg-paper shadow-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-5">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-ink tracking-tightest">{title}</h2>
            {subtitle ? <p className="mt-1 text-sm text-soil">{subtitle}</p> : null}
          </div>
          <button
            aria-label={t("close")}
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-white text-soil transition hover:bg-field hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer ? <div className="border-t border-line bg-field/60 p-4">{footer}</div> : null}
      </div>
    </div>
  );
}
