import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

/**
 * Single component, API-compatible with the original (accepts `className` overrides
 * used across features). The base style is now an indigo primary with a soft glow;
 * consumers pass Tailwind classes to switch to ghost/outline/accent looks.
 */
export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white",
        "shadow-command transition-all duration-200",
        "hover:bg-leaf-glow hover:-translate-y-[1px] hover:shadow-[0_16px_32px_-10px_rgba(79,70,229,0.55)]",
        "active:translate-y-0 active:shadow-command",
        "focus:outline-none focus-visible:ring-4 focus-visible:ring-leaf/25",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0",
        className
      )}
      {...props}
    />
  );
}
