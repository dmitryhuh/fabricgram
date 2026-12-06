"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import AuthLayout from "@/components/AuthLayout";
import PasswordInput from "@/components/PasswordInput";

const MIN = 8;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [waited, setWaited] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) setReady(true);
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
    });
    const t = setTimeout(() => setWaited(true), 4000);
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < MIN) {
      setError(`Минимум ${MIN} символов`);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message.toLowerCase().includes("different") ? "Новый пароль совпадает со старым" : error.message);
      return;
    }
    router.push("/feed");
  }

  return (
    <AuthLayout title="Новый пароль">
      {ready ? (
        <form onSubmit={submit} className="space-y-4">
          <PasswordInput value={password} onChange={setPassword}
            placeholder={`Новый пароль (минимум ${MIN} символов)`} autoComplete="new-password" minLength={MIN} />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button disabled={busy} className="btn-primary w-full py-3">
            {busy ? "Сохраняем..." : "Сохранить пароль"}
          </button>
        </form>
      ) : (
        <div className="space-y-4 text-center text-muted">
          <p>{waited ? "Ссылка недействительна или устарела." : "Проверяем ссылку..."}</p>
          {waited && <Link href="/forgot-password" className="btn-ghost inline-block text-ink">Запросить новую</Link>}
        </div>
      )}
    </AuthLayout>
  );
}