"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-6 text-center">
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Что-то пошло не так</h1>
        <p className="text-muted">Страница не загрузилась. Попробуйте ещё раз.</p>
        <button onClick={reset} className="btn-primary">
          Повторить
        </button>
      </div>
    </main>
  );
}
