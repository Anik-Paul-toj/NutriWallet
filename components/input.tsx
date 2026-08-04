import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "nw-input",
        "h-11 w-full rounded-full border px-4 text-sm outline-none transition",
        "focus:ring-2 focus:ring-violet-400/30",
        className,
      )}
      {...props}
    />
  );
}
