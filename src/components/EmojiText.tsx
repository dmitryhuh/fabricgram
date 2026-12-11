// ПУТЬ: src/components/EmojiText.tsx
"use client";

import { useState } from "react";
import type { ReactNode } from "react";

// Картинки эмодзи Apple из пакета emoji-datasource-apple.
// Эмодзи панели лежат у нас в /public/emoji, редкие подгружаются с jsDelivr (версия зафиксирована).
// Сами изображения принадлежат Apple.
const LOCAL = "/emoji";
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

// заранее кладёт картинки в кэш браузера; повторные вызовы для тех же эмодзи ничего не делают
const warmed = new Set<string>();
export function preloadEmoji(chars: string[]) {
  for (const c of chars) {
    for (const name of candidates(c)) {
      const url = `${LOCAL}/${name}.png`;
      if (warmed.has(url)) continue;
      warmed.add(url);
      const img = new Image();
      img.decoding = "async";
      img.src = url;
    }
  }
}

export function Emoji({ char, className }: { char: string; className?: string }) {
  const [i, setI] = useState(0);
  const names = candidates(char);
  // сначала свои файлы, затем CDN для редких эмодзи, затем обычный системный символ
  const urls = [
    ...names.map((n) => `${LOCAL}/${n}.png`),
    ...names.map((n) => `${CDN}/${n}.png`),
  ];
  if (i >= urls.length) return <>{char}</>;
  return (
    <img
      src={urls[i]}
      alt={char}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setI(i + 1)}
      className={className ?? "inline-block h-[1.25em] w-[1.25em] align-[-0.25em]"}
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