import Link from "next/link";
import Logo from "@/components/Logo";
import { LEGAL_LINKS, UPDATED } from "@/lib/legal";

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="pt-2 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export const P = ({ children }: { children: React.ReactNode }) => <p>{children}</p>;

export const UL = ({ items }: { items: React.ReactNode[] }) => (
  <ul className="list-disc space-y-1 pl-5">
    {items.map((it, i) => (
      <li key={i}>{it}</li>
    ))}
  </ul>
);

export default function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas px-4 py-8 text-ink">
      <div className="mx-auto max-w-2xl space-y-5">
        <Link href="/" className="flex justify-center" aria-label="На главную">
          <Logo size={40} />
        </Link>
        <article className="space-y-3 rounded-xl border border-line bg-white p-6 text-[15px] leading-relaxed">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted">Последнее обновление: {UPDATED}</p>
          {children}
        </article>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-ink hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}