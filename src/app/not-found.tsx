import Link from "next/link";
import Logo from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-6 text-center">
      <div className="space-y-4">
        <Logo size={40} />
        <h1 className="text-xl font-bold">Страница не найдена</h1>
        <p className="text-muted">Ссылка устарела или адрес введён с ошибкой.</p>
        <Link href="/feed" className="btn-primary inline-block">
          В ленту
        </Link>
      </div>
    </main>
  );
}
