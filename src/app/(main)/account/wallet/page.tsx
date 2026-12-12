"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Gift,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Astroid,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useMe } from "@/components/MeContext";
import Avatar from "@/components/Avatar";
import GiftSheet from "@/components/GiftSheet";
import Spinner from "@/components/Spinner";
import { clock, dayLabel } from "@/lib/messages";
import { USERNAME_RE } from "@/lib/username";
import { MAX_STARS, StarTx, TX_SELECT, fmtStars, starsError, txTitle } from "@/lib/stars";

const KIND_ICON: Record<StarTx["kind"], LucideIcon> = {
  grant: ShieldCheck,
  revoke: ShieldCheck,
  transfer_in: ArrowDownLeft,
  transfer_out: ArrowUpRight,
  gift_purchase: Gift,
  gift_upgrade: Sparkles,
};

const LABEL = "text-xs font-semibold uppercase tracking-wide text-muted";

type Found = {
  name: string;
  profile: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

export default function WalletPage() {
  const { me } = useMe();
  const [balance, setBalance] = useState<number | null>(null);
  const [history, setHistory] = useState<StarTx[] | null>(null);
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const load = useCallback(async () => {
    const [w, h] = await Promise.all([
      supabase.from("wallets").select("balance").eq("user_id", me.id).maybeSingle(),
      supabase
        .from("star_transactions")
        .select(TX_SELECT)
        .eq("user_id", me.id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    setBalance(w.data?.balance ?? 0);
    setHistory((h.data ?? []) as unknown as StarTx[]);
  }, [me.id]);

  useEffect(() => {
    load();
  }, [load]);

  // проверяем получателя, пока вводят юзернейм
  useEffect(() => {
    if (!USERNAME_RE.test(to)) return;
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from("profiles")
        .select("username, display_name, avatar_url")
        .eq("username", to)
        .maybeSingle();
      setFound({ name: to, profile: data });
    }, 300);
    return () => clearTimeout(t);
  }, [to]);

  const recipient = found?.name === to ? found : null;
  const n = Number(amount);
  const validAmount = Number.isInteger(n) && n >= 1 && n <= MAX_STARS;
  const notEnough = validAmount && balance !== null && n > balance;
  const canSend = !busy && !!to && validAmount && !notEnough && recipient?.profile !== null;

  const groups = useMemo(() => {
    const out: { title: string; rows: StarTx[] }[] = [];
    for (const t of history ?? []) {
      const title = dayLabel(t.created_at);
      const last = out[out.length - 1];
      if (last && last.title === title) last.rows.push(t);
      else out.push({ title, rows: [t] });
    }
    return out;
  }, [history]);

  function openSheet() {
    setError("");
    setOk("");
    setOpen(true);
  }

  function closeSheet() {
    setOpen(false);
    setTo("");
    setAmount("");
    setNote("");
    setFound(null);
    setError("");
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    setError("");
    setBusy(true);
    const { error } = await supabase.rpc("transfer_stars", {
      p_username: to,
      p_amount: n,
      p_note: note.trim() || null,
    });
    setBusy(false);
    if (error) {
      setError(starsError(error.message));
      return;
    }
    setOk(`Отправлено ${fmtStars(n)} ★ пользователю @${to}`);
    closeSheet();
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/account"
          aria-label="Назад"
          className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-brand-soft hover:text-ink"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-xl font-bold">Кошелёк</h1>
      </div>


      <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#292929] via-[#202020] to-[#151515] p-6 text-white shadow-[0_12px_35px_rgba(0,0,0,0.16)]">


        {/* Звёздный узор банковской карты */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          {[
            ["left-[4%] top-[15%]", 9, -15, 0.07],
            ["left-[11%] top-[65%]", 15, 22, 0.055],
            ["left-[17%] top-[35%]", 7, 40, 0.08],
            ["left-[23%] top-[82%]", 11, -25, 0.06],
            ["left-[29%] top-[12%]", 19, 18, 0.055],
            ["left-[34%] top-[55%]", 8, 65, 0.075],
            ["left-[39%] top-[28%]", 13, -35, 0.06],
            ["left-[44%] top-[88%]", 7, 12, 0.08],
            ["left-[49%] top-[10%]", 11, 50, 0.06],
            ["left-[54%] top-[68%]", 17, -18, 0.05],
            ["left-[59%] top-[39%]", 8, 30, 0.08],
            ["left-[64%] top-[17%]", 14, -50, 0.055],
            ["left-[69%] top-[82%]", 9, 15, 0.07],
            ["left-[74%] top-[49%]", 20, 35, 0.05],
            ["left-[79%] top-[12%]", 8, -20, 0.08],
            ["left-[84%] top-[72%]", 13, 55, 0.06],
            ["left-[89%] top-[34%]", 10, -40, 0.07],
            ["left-[94%] top-[85%]", 17, 25, 0.05],
            ["left-[7%] top-[43%]", 6, 70, 0.08],
            ["left-[21%] top-[55%]", 8, -60, 0.07],
            ["left-[32%] top-[72%]", 6, 35, 0.09],
            ["left-[47%] top-[43%]", 10, -15, 0.06],
            ["left-[57%] top-[25%]", 6, 45, 0.08],
            ["left-[72%] top-[8%]", 7, -30, 0.07],
            ["left-[86%] top-[52%]", 6, 60, 0.08],
            ["left-[96%] top-[15%]", 9, -45, 0.06],
          ].map(([position, size, rotation, opacity], i) => (
            <Star
              key={i}
              size={size as number}
              strokeWidth={1.5}
              className={`absolute ${position} text-white`}
              style={{
                transform: `rotate(${rotation}deg)`,
                opacity: opacity as number,
              }}
            />
          ))}
        </div>

        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
            FabricStars
          </p>

          <p className="mt-3 flex items-center gap-3 text-4xl font-bold tracking-tight">
            <Astroid size={30} className="fill-amber-400 text-amber-400" />
            {balance === null ? (
              <span className="h-9 w-28 animate-pulse rounded bg-white/15" />
            ) : (
              fmtStars(balance)
            )}
          </p>

          <button
            onClick={openSheet}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#202020] shadow-sm transition hover:bg-white/90 active:scale-[0.97]"
          >
            <Send size={16} />
            Перевести
          </button>
        </div>
      </section>


      {ok && (
        <p className="rounded-xl border border-line bg-white px-4 py-3 text-center text-sm text-green-600">
          {ok}
        </p>
      )}

      <h2 className={`${LABEL} px-1 pt-2`}>История</h2>

      {history === null && (
        <div className="space-y-px overflow-hidden rounded-xl border border-line bg-white">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-line" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/2 animate-pulse rounded bg-line" />
                <div className="h-3 w-1/4 animate-pulse rounded bg-line" />
              </div>
            </div>
          ))}
        </div>
      )}

      {history !== null && history.length === 0 && (
        <p className="py-6 text-center text-muted">Операций пока нет.</p>
      )}

      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="mb-1 px-1 text-xs text-muted">{g.title}</h3>
          <div className="overflow-hidden rounded-xl border border-line bg-white">
            {g.rows.map((t) => {
              const Icon = KIND_ICON[t.kind];
              return (
                <div
                  key={t.id}
                  className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-muted">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px]">{txTitle(t)}</p>
                    <p className="truncate text-xs text-muted">
                      {clock(t.created_at)}
                      {t.note && ` · ${t.note}`}
                    </p>
                  </div>
                  <b className={t.amount > 0 ? "text-green-600" : "text-ink"}>
                    {t.amount > 0 ? "+" : "−"}
                    {fmtStars(Math.abs(t.amount))} ★
                  </b>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {open && (
        <GiftSheet onClose={closeSheet}>
          <form onSubmit={send} className="space-y-3 p-4">
            <h2 className="pr-10 text-lg font-bold">Перевод звёзд</h2>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">@</span>
              <input
                className="input pl-9"
                placeholder="Юзернейм получателя"
                maxLength={20}
                autoFocus
                value={to}
                onChange={(e) => setTo(e.target.value.toLowerCase().replace(/[\s@]/g, ""))}
                required
              />
            </div>

            {recipient &&
              (recipient.profile ? (
                <div className="flex items-center gap-3 rounded-xl bg-brand-soft p-2.5">
                  <Avatar
                    url={recipient.profile.avatar_url}
                    name={recipient.profile.display_name || recipient.profile.username}
                    size={36}
                  />
                  <p className="min-w-0 truncate font-semibold">
                    {recipient.profile.display_name || recipient.profile.username}
                  </p>
                </div>
              ) : (
                <p className="px-1 text-xs text-red-500">Пользователь не найден</p>
              ))}

            <input
              className="input"
              inputMode="numeric"
              placeholder="Сколько звёзд"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 10))}
              required
            />
            {validAmount && balance !== null && (
              <p className={`px-1 text-xs ${notEnough ? "text-red-500" : "text-muted"}`}>
                {notEnough
                  ? "Недостаточно звёзд"
                  : `После перевода останется ${fmtStars(balance - n)} ★`}
              </p>
            )}

            <input
              className="input"
              placeholder="Комментарий (необязательно)"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            {error && <p className="text-sm text-red-500">{error}</p>}

            <button
              disabled={!canSend}
              className="btn-primary flex w-full items-center justify-center gap-2 py-3"
            >
              {busy && <Spinner />}
              {busy ? "Отправляем..." : "Отправить"}
            </button>
            <p className="text-center text-xs text-muted">Перевод нельзя отменить.</p>
          </form>
        </GiftSheet>
      )}
    </div>
  );
}