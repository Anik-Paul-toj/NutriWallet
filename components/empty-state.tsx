import { Button } from "@/components/button";

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
};

export function EmptyState({ title, description, actionLabel }: EmptyStateProps) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-[28px] px-6 py-16 text-center">
      <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500/40 to-cyan-400/20" />
      <h3 className="mt-5 text-xl font-semibold text-white">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-6 text-white/70">{description}</p>
      {actionLabel ? <Button className="mt-6">{actionLabel}</Button> : null}
    </div>
  );
}
