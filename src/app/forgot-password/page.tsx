"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import AuthLayout from "@/components/AuthLayout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error && error.message.toLowerCase().includes("rate limit")) {
      setError("Слишком много попыток. Подождите немного.");
      return;
    }
    setSent(true); // ответ одинаковый для любой почты
  }

  return (
    <AuthLayout title="Восстановление пароля">
      {sent ? (
        <div className="space-y-4 text-center">
          <p>Если эта почта зарегистрирована, мы отправили на неё ссылку для смены пароля.</p>
          <p className="text-sm text-muted">Не пришло? Проверьте папку «Спам».</p>
          <Link href="/login" className="btn-ghost inline-block">Вернуться ко входу</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <input className="input" type="email" placeholder="Почта" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button disabled={busy} className="btn-primary w-full py-3">
            {busy ? "Отправляем..." : "Отправить ссылку"}
          </button>
          <p className="text-center text-sm text-muted">
            <Link href="/login" className="font-medium text-brand-strong">Назад ко входу</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}