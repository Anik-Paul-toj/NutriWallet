"use client";

import { X } from "lucide-react";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
};

export function Drawer({ open, onClose, title, children }: DrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm">
      <button aria-label="Close drawer" type="button" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md border-l border-white/10 bg-[#0b0b14]/95 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full border border-white/10 p-2 text-white/70 transition hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="pt-5">{children}</div>
      </aside>
    </div>
  );
}
