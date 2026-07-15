import type { ReactNode } from "react";
import { Button } from "./button";

export function Modal({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="font-bold text-ink">{title}</h2>
          <Button className="h-8 bg-white px-3 text-ink ring-1 ring-slate-200 hover:bg-field" onClick={onClose}>Close</Button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}
