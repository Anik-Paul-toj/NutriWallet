import { cn } from "@/lib/utils";

type LoadingSkeletonProps = {
  variant?: "page" | "card" | "metric" | "table";
  className?: string;
};

export function LoadingSkeleton({ variant = "card", className }: LoadingSkeletonProps) {
  if (variant === "page") {
    return (
      <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8 animate-in fade-in duration-300">
        <div className="space-y-2">
          <div className="h-4 w-28 animate-pulse rounded-full bg-white/10" />
          <div className="h-8 w-64 animate-pulse rounded-2xl bg-white/10" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="h-32 animate-pulse rounded-[28px] bg-white/8" />
          <div className="h-32 animate-pulse rounded-[28px] bg-white/8" />
          <div className="h-32 animate-pulse rounded-[28px] bg-white/8" />
          <div className="h-32 animate-pulse rounded-[28px] bg-white/8" />
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="h-64 animate-pulse rounded-[28px] bg-white/8" />
          <div className="h-64 animate-pulse rounded-[28px] bg-white/8" />
        </div>
      </div>
    );
  }

  if (variant === "metric") {
    return (
      <div className="h-32 animate-pulse rounded-[28px] bg-white/8 border border-white/5 p-5 space-y-3">
        <div className="h-4 w-24 rounded-full bg-white/10" />
        <div className="h-7 w-32 rounded-xl bg-white/10" />
        <div className="h-3 w-20 rounded-full bg-white/10" />
      </div>
    );
  }

  return <div className={cn("animate-pulse rounded-[28px] bg-white/8 border border-white/5", className)} />;
}
