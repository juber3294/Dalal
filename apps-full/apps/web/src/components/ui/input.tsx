import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink",
        "placeholder:text-soil/60 shadow-sm/50",
        "transition-all duration-150",
        "hover:border-soil/40",
        "focus:outline-none focus:border-leaf focus:ring-4 focus:ring-leaf/12",
        "disabled:cursor-not-allowed disabled:bg-field disabled:text-soil",
        className
      )}
      {...props}
    />
  );
}
