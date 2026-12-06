"use client";

import { useEffect, useRef, useState } from "react";
import { Flag } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

const REASONS = [
  ["spam", "Спам или реклама"],
  ["abuse", "Оскорбления и травля"],
  ["illegal", "Запрещённый контент"],
  ["other", "Другое"],
] as const;

export default function ReportButton({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function send(reason: string) {
    setBusy(true);
    const { error } = await supabase.from("reports").insert({ post_id: postId, reason });
    setBusy(false);
    if (!error) setMsg("Жалоба отправлена. Спасибо.");
    else if (error.code === "23505") setMsg("Вы уже жаловались на этот пост.");
    else setMsg("Не удалось отправить. Попробуйте позже.");
  }

  return (
    <div ref={boxRef} className="relative ml-auto">
      <button
        type="button"
        aria-label="Пожаловаться"
        aria-expanded={open}
        onClick={() => {
          setMsg("");
          setOpen((o) => !o);
        }}
        className="inline-flex items-center rounded-full px-2.5 py-1.5 text-muted transition hover:bg-brand-soft hover:text-ink"
      >
        <Flag size={16} />
      </button>
      {open && (
        <div className="absolute bottom-full right-0 z-20 mb-2 w-60 rounded-xl border border-line bg-white p-1 text-[15px] shadow-lg">
          {msg ? (
            <p className="px-3 py-2 text-sm">{msg}</p>
          ) : (
            <>
              <p className="px-3 py-1.5 text-xs text-muted">Что не так с постом?</p>
              {REASONS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  disabled={busy}
                  onClick={() => send(key)}
                  className="block w-full rounded-lg px-3 py-2 text-left transition hover:bg-brand-soft disabled:opacity-50"
                >
                  {label}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
