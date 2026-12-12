// ПУТЬ: src/components/EmojiText.tsx
"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { SPRITE_COLS, SPRITE_INDEX, SPRITE_ROWS } from "@/lib/emojiSprite";

// Эмодзи Apple из пакета emoji-datasource-apple. Самые частые лежат в одном спрайте
// /emoji-sprite.webp, редкие подгружаются с jsDelivr (версия зафиксирована).
// Сами изображения принадлежат Apple.
const SPRITE = "/emoji-sprite.webp";
const CDN = "https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64";

// флаги, клавиши (1️⃣) и обычные эмодзи, включая составные через ZWJ и с цветом кожи.
// Строим через RegExp, а не литерал, чтобы не зависеть от целевой версии JS в tsconfig.
const EMOJI_RE = new RegExp(
  "(?:\\p{Regional_Indicator}{2})|(?:[#*0-9]\\uFE0F?\\u20E3)|" +
    "(?:\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?" +
    "(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*)",
  "gu"
);

function codes(char: string) {
  return Array.from(char).map((c) => (c.codePointAt(0) ?? 0).toString(16).padStart(4, "0"));
}

// имя файла: сначала как есть, затем без селектора вариации FE0F (у части эмодзи файл назван так)
function candidates(char: string): string[] {
  const full = codes(char);
  const bare = full.filter((c) => c !== "fe0f");
  const list = [full.join("-")];
  if (bare.length !== full.length && bare.length > 0) list.push(bare.join("-"));
  return list;
}

// спрайт грузится один раз при старте приложения и дальше лежит в кэше браузера
if (typeof window !== "undefined") {
  const img = new Image();
  img.decoding = "async";
  img.src = SPRITE;
}

// оставлено для совместимости: спрайт уже предзагружен выше
export function preloadEmoji(chars: string[]) {
  void chars;
}

function spriteIndex(char: string): number | undefined {
  for (const name of candidates(char)) {
    const i = SPRITE_INDEX[name];
    if (i !== undefined) return i;
  }
  return undefined;
}

const DEFAULT_CLASS = "inline-block h-[1.25em] w-[1.25em] align-[-0.25em]";

export function Emoji({ char, className }: { char: string; className?: string }) {
  const [i, setI] = useState(0);
  const idx = spriteIndex(char);

  // есть в спрайте: рисуем фоном, без отдельной загрузки и мерцания
  if (idx !== undefined) {
    const col = idx % SPRITE_COLS;
    const row = Math.floor(idx / SPRITE_COLS);
    return (
      <span
        role="img"
        aria-label={char}
        className={className ?? DEFAULT_CLASS}
        style={{
          display: "inline-block",
          backgroundImage: `url(${SPRITE})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${SPRITE_COLS * 100}% ${SPRITE_ROWS * 100}%`,
          backgroundPosition: `${(col / (SPRITE_COLS - 1)) * 100}% ${(row / (SPRITE_ROWS - 1)) * 100}%`,
        }}
      />
    );
  }

  // редкое эмодзи: картинка с CDN, при ошибке обычный системный символ
  const urls = candidates(char).map((n) => `${CDN}/${n}.png`);
  if (i >= urls.length) return <>{char}</>;
  return (
    <img
      src={urls[i]}
      alt={char}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setI(i + 1)}
      className={className ?? DEFAULT_CLASS}
    />
  );
}

// сколько эмодзи в сообщении, если в нём только они (1–3), иначе 0
export function bigEmojiCount(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  const found = t.match(EMOJI_RE) ?? [];
  if (found.length === 0 || found.length > 3) return 0;
  return found.join("") === t.replace(/\s/g, "") ? found.length : 0;
}

// текст, в котором эмодзи заменены на картинки Apple
export default function EmojiText({
  text,
  emojiClassName,
}: {
  text: string;
  emojiClassName?: string;
}) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(EMOJI_RE)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(<Emoji key={at} char={m[0]} className={emojiClassName} />);
    last = at + m[0].length;
  }
  if (parts.length === 0) return <>{text}</>;
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}