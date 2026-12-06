import Logo from "@/components/Logo";
import Link from "next/link";
import { LEGAL_LINKS } from "@/lib/legal";

export default function AuthLayout({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen grid place-items-center bg-canvas p-4 text-ink">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8">
        <div className="mb-6 flex justify-center">
          <Logo size={48} />
        </div>
        {title && <h1 className="mb-6 text-center text-xl font-bold">{title}</h1>}
        {children}
      </div>
      <nav className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-ink hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
