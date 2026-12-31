import type { ReactNode } from "react";
import Logo from "@/components/ui/Logo";

export default function AuthCard({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="grid flex-1 place-items-center bg-surface px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center"><Logo /></div>
        <div className="rounded-xl bg-white p-6 ring-1 ring-line sm:p-8">
          <h1 className="text-4xl leading-none text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
