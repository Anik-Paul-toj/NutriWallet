"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
};

export function Drawer({ open, onClose, title, children }: DrawerProps) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      {/* Backdrop tap to close */}
      <button
        aria-label="Close drawer"
        type="button"
        onClick={onClose}
        className="fixed inset-0 h-full w-full cursor-default"
      />

      {/* Mobile Bottom Sheet container */}
      <div className="relative z-10 w-full max-h-[90vh] rounded-t-[32px] border-t border-white/15 bg-[#12121c] shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-200">
        {children}
      </div>
    </div>
  );
}
