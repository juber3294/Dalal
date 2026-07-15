import type { ReactNode, SelectHTMLAttributes } from "react";
import { Plus } from "lucide-react";
import { Card } from "./card";

export function EntryCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-field text-leaf">
          <Plus className="h-4 w-4" />
        </span>
        <h3 className="text-base font-bold text-ink">{title}</h3>
      </div>
      {children}
    </Card>
  );
}

export function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-xs font-bold uppercase text-slate-500">
      {label}
      {children}
    </label>
  );
}

export function SelectField(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/15" />;
}

export function FormMessage({ success, error }: { success?: string; error: unknown }) {
  if (error instanceof Error) return <p className="text-sm font-semibold text-red-600">{error.message}</p>;
  if (success) return <p className="text-sm font-semibold text-leaf">{success}</p>;
  return null;
}
