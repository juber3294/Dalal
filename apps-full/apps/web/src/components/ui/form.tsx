import type { ReactNode, SelectHTMLAttributes } from "react";
import { Plus } from "lucide-react";
import { Card } from "./card";

export function EntryCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-leaf-soft text-leaf ring-1 ring-leaf/15">
          <Plus className="h-4 w-4" />
        </span>
        <h3 className="font-display text-base font-bold text-ink tracking-tightest">{title}</h3>
      </div>
      {children}
    </Card>
  );
}

export function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-[11px] font-bold uppercase tracking-widest text-soil">
      {label}
      {children}
    </label>
  );
}

export function SelectField(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink outline-none transition hover:border-soil/40 focus:border-leaf focus:ring-4 focus:ring-leaf/12"
    />
  );
}

export function FormMessage({ success, error }: { success?: string; error: unknown }) {
  if (error instanceof Error)
    return (
      <p className="rounded-lg border border-danger/25 bg-danger/8 px-3 py-2 text-sm font-semibold text-danger">
        {error.message}
      </p>
    );
  if (success)
    return (
      <p className="rounded-lg border border-success/25 bg-success/8 px-3 py-2 text-sm font-semibold text-success">
        {success}
      </p>
    );
  return null;
}
