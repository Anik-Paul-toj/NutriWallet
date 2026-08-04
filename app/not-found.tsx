import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="glass-card max-w-lg rounded-[28px] p-8 text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-white/60">404</p>
        <h1 className="mt-4 font-display text-3xl font-semibold text-balance">This nutrition lane is offline.</h1>
        <p className="mt-3 text-sm text-white/70">The page you requested does not exist in NutriWallet.</p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-black transition hover:scale-[1.02]"
        >
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
