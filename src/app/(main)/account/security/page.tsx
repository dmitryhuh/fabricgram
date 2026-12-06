"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EditTabs, PageHead } from "@/components/AccountUi";
import PasswordInput from "@/components/PasswordInput";
import { supabase } from "@/lib/supabase/client";

const MIN = 8;
const LABEL = "text-xs font-semibold uppercase tracking-wide text-muted";

function ChangePassword() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    if (next.length < MIN) {
      setError(`Новый пароль: минимум ${MIN} символов`);
      return;
    }
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) {
      setBusy(false);
      setError("Войдите в аккаунт");
      return;
    }
    const { error: signErr } = await supabase.auth.signInWithPassword({ email: user.email, password: cur });
    if (signErr) {
      setBusy(false);
      setError("Неверный текущий пароль");
      return;
    }
    const { error: upErr } = await supabase.auth.updateUser({ password: next });
    setBusy(false);
    if (upErr) {
      setError(upErr.message.toLowerCase().includes("different") ? "Новый пароль совпадает со старым" : upErr.message);
      return;
    }
    setCur("");
    setNext("");
    setOk("Пароль изменён");
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-line bg-white p-4">
      <h2 className={LABEL}>Смена пароля</h2>
      <PasswordInput value={cur} onChange={setCur} placeholder="Текущий пароль" autoComplete="current-password" />
      <PasswordInput value={next} onChange={setNext} placeholder={`Новый пароль (минимум ${MIN} символов)`}
        autoComplete="new-password" minLength={MIN} />
      {error && <p className="text-sm text-red-500">{error}</p>}
      {ok && <p className="text-sm text-green-600">{ok}</p>}
      <button disabled={busy} className="btn-primary w-full py-3">{busy ? "Сохраняем..." : "Сменить пароль"}</button>
    </form>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setBusy(false);
      setError("Войдите в аккаунт");
      return;
    }
    const res = await fetch("/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ password: pass }),
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      setError(result.error ?? "Не удалось удалить аккаунт");
      return;
    }
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <section className="space-y-3 rounded-xl border border-line bg-white p-4">
      <h2 className={LABEL}>Удаление аккаунта</h2>
      <p className="text-sm text-muted">
        Профиль, посты, комментарии, сообщения и подарки будут удалены без возможности восстановления.
      </p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-ghost !text-red-600">Удалить аккаунт</button>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <PasswordInput value={pass} onChange={setPass} placeholder="Введите пароль для подтверждения" autoComplete="current-password" />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setOpen(false); setPass(""); setError(""); }} className="btn-ghost">Отмена</button>
            <button disabled={busy || !pass} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50">
              {busy ? "Удаляем..." : "Удалить навсегда"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function SecurityPage() {
  return (
    <div className="space-y-4">
      <PageHead title="Безопасность" />
      <EditTabs />
      <ChangePassword />
      <DeleteAccount />
    </div>
  );
}