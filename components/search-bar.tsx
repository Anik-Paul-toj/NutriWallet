import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  placeholder: string;
  className?: string;
};

export function SearchBar({ placeholder, className }: SearchBarProps) {
  return (
    <div className={cn("glass-outline flex items-center gap-3 rounded-full px-4 py-3 text-white/70", className)}>
      <Search className="h-4 w-4" />
      <input
        type="search"
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
      />
    </div>
  );
}
