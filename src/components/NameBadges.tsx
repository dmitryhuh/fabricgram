"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BadgeCheck } from "lucide-react";
import { PinnedGift, giftUrl } from "@/lib/gifts";
import type { Badge } from "@/lib/posts";

type Props = {
  badge?: Badge | null;
  gift?: PinnedGift | null;
  size?: number;
  onGift?: (giftId: string) => void;
  info?: boolean; // окно под галочкой по нажатию: только в профиле
};

const INFO: Record<Badge, { color: string; title: string; text: string }> = {
  staff: {
    color: "fill-ink",
    title: "Чёрная галочка",
    text: "Сотрудник или партнёр Fabricgram.",
  },
  official: {
    color: "fill-sky-500",
    title: "Синяя галочка",
    text: "Аккаунт подтверждён администрацией.",
  },
};

const WIDTH = 256;

export default function NameBadges({ badge = null, gift = null, size = 18, onGift, info = false }: Props) {
  const [pos, setPos] = useState<{ top: number; left: number; arrow: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const png = (gift?.model ?? gift?.collection?.base)?.png_path ?? null;
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    function onDown(e: PointerEvent) {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  if (!badge && !(gift && png)) return null;
  const meta = badge ? INFO[badge] : null;

  function toggle() {
    if (open) {
      setPos(null);
      return;
    }
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - WIDTH / 2), window.innerWidth - WIDTH - 8);
    setPos({ top: r.bottom + 10, left, arrow: r.left + r.width / 2 - left });
  }

  const img = png && (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={giftUrl(png)}
      alt=""
      draggable={false}
      className="object-contain"
      style={{ width: size + 4, height: size + 4 }}
    />
  );

  const icon = meta && <BadgeCheck size={size} className={`${meta.color} text-white`} />;

  return (
    <span className="inline-flex shrink-0 items-center gap-1 align-middle">
      {meta &&
        (info ? (
          <button
            ref={btnRef}
            type="button"
            aria-expanded={open}
            aria-label={meta.title}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggle();
            }}
          >
            {icon}
          </button>
        ) : (
          <span aria-label={meta.title}>{icon}</span>
        ))}

      {gift &&
        img &&
        (onGift ? (
          <button type="button" onClick={() => onGift(gift.id)} aria-label="Открыть подарок">
            {img}
          </button>
        ) : (
          img
        ))}

      {pos &&
        meta &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            style={{ top: pos.top, left: pos.left, width: WIDTH }}
            className="modal-in fixed z-[95] rounded-xl border border-line bg-white px-4 pb-4 pt-5 text-center text-sm font-normal text-ink shadow-lg"
          >
            <span
              aria-hidden
              style={{ left: pos.arrow - 6 }}
              className="absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-line bg-white"
            />
            <BadgeCheck size={44} className={`mx-auto ${meta.color} text-white`} />
            <p className="mt-2 text-base font-semibold">{meta.title}</p>
            <p className="mt-1 text-muted">{meta.text}</p>
          </div>,
          document.body
        )}
    </span>
  );
}