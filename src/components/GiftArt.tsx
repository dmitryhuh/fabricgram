"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Gift } from "lucide-react";
import type { AnimationItem } from "lottie-web";
import { GiftBackdrop, GiftModel, GiftPattern, giftUrl } from "@/lib/gifts";
import { PATTERN_POINTS } from "@/lib/giftPatterns";

async function loadLottie() {
  return (await import("lottie-web/build/player/lottie_light")).default;
}

// JSON анимации скачивается один раз; в кэше не больше 24 файлов
const dataCache = new Map<string, Promise<unknown>>();
function getData(path: string): Promise<unknown> {
  const hit = dataCache.get(path);
  if (hit) {
    dataCache.delete(path);
    dataCache.set(path, hit);
    return hit;
  }
  const p = fetch(giftUrl(path)).then((r) => {
    if (!r.ok) throw new Error(`${r.status}`);
    return r.json();
  });
  p.catch(() => dataCache.delete(path));
  dataCache.set(path, p);
  if (dataCache.size > 24) dataCache.delete(dataCache.keys().next().value as string);
  return p;
}

// Снимки первого кадра для моделей без PNG: делаются по одному, хранится не больше 60
const snapshots = new Map<string, string>();
let queue: Promise<unknown> = Promise.resolve();

function remember(path: string, url: string) {
  snapshots.set(path, url);
  if (snapshots.size > 60) snapshots.delete(snapshots.keys().next().value as string);
}

function snapshot(path: string): Promise<string | null> {
  const hit = snapshots.get(path);
  if (hit) return Promise.resolve(hit);
  const job = queue.then(async (): Promise<string | null> => {
    const again = snapshots.get(path);
    if (again) return again;
    const [lottie, data] = await Promise.all([loadLottie(), getData(path)]);
    const host = document.createElement("div");
    host.style.cssText =
      "position:fixed;left:-9999px;top:0;width:256px;height:256px;pointer-events:none";
    document.body.appendChild(host);
    let anim: AnimationItem | undefined;
    try {
      const a = lottie.loadAnimation({
        container: host,
        renderer: "svg",
        loop: false,
        autoplay: false,
        animationData: structuredClone(data),
      });
      anim = a;
      await new Promise<void>((resolve, reject) => {
        if (a.isLoaded) return resolve();
        a.addEventListener("DOMLoaded", () => resolve());
        a.addEventListener("data_failed", () => reject(new Error("data_failed")));
        setTimeout(() => reject(new Error("timeout")), 8000);
      });
      a.goToAndStop(0, true);
      const svg = host.querySelector("svg");
      if (!svg) return null;
      const url =
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(svg));
      remember(path, url);
      return url;
    } finally {
      anim?.destroy();
      host.remove();
    }
  });
  queue = job.catch(() => null);
  return job.catch((e) => {
    console.warn("[GiftArt] не удалось сделать снимок", path, e);
    return null;
  });
}

// Узор: PNG красится в цвет узора фона (как в Telegram)
function PatternLayer({ backdrop, pattern }: { backdrop: GiftBackdrop; pattern: GiftPattern }) {
  const id = "pm" + useId().replace(/[^a-zA-Z0-9]/g, "");
  if (!pattern.png_path) return null;
  const href = giftUrl(pattern.png_path);
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <mask id={id} style={{ maskType: "alpha" }}>
          {PATTERN_POINTS.map((p, i) => (
            <image
              key={i}
              href={href}
              x={-p.s / 2}
              y={-p.s / 2}
              width={p.s}
              height={p.s}
              opacity={p.o}
              transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}
            />
          ))}
        </mask>
      </defs>
      <rect width="100" height="100" fill={backdrop.pattern_color} mask={`url(#${id})`} />
    </svg>
  );
}

type Props = {
  model: GiftModel | null;
  backdrop?: GiftBackdrop | null;
  pattern?: GiftPattern | null;
  animate?: boolean; // живая анимация
  loop?: boolean; // по умолчанию играет один раз
  onDone?: () => void; // анимация доиграла или не загрузилась
  className?: string;
};

export default function GiftArt({
  model,
  backdrop = null,
  pattern = null,
  animate = false,
  loop = false,
  onDone,
  className = "",
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  const [readyPath, setReadyPath] = useState<string | null>(null);
  const [snapState, setSnapState] = useState<{ path: string; url: string } | null>(null);
  const [snapFailed, setSnapFailed] = useState<string | null>(null);
  const [liveFailed, setLiveFailed] = useState<string | null>(null);
  

  useEffect(() => {
    doneRef.current = onDone;
  });

  const path = model?.lottie_path ?? null;
  const png = model?.png_path ?? null;
  const snap = path
    ? snapshots.get(path) ?? (snapState?.path === path ? snapState.url : null)
    : null;
  const needSnap = !animate && !png && !!path && !snap && snapFailed !== path;

  // снимок делаем только когда карточка попала на экран
  useEffect(() => {
    if (!needSnap || !path || !root.current) return;
    let off = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        snapshot(path).then((url) => {
          if (off) return;
          if (url) setSnapState({ path, url });
          else setSnapFailed(path);
        });
      },
      { rootMargin: "200px" }
    );
    io.observe(root.current);
    return () => {
      off = true;
      io.disconnect();
    };
  }, [needSnap, path]);

  // живая анимация через SVG-рендерер; вне экрана и на скрытой вкладке стоит на паузе
  useEffect(() => {
    const host = live.current;
    if (!animate || !path || !host) return;
    let dead = false;
    let finished = false;
    let anim = null as AnimationItem | null;
    let io = null as IntersectionObserver | null;

    const fail = (why: unknown) => {
      console.warn("[GiftArt] анимация не загрузилась", path, why);
      if (!dead) setLiveFailed(path);
      doneRef.current?.();
    };
    const onVis = () => {
      if (!anim || finished) return;
      if (document.hidden) anim.pause();
      else anim.play();
    };

    Promise.all([loadLottie(), getData(path)])
      .then(([lottie, data]) => {
        if (dead) return;
        host.replaceChildren();
        const item = lottie.loadAnimation({
          container: host,
          renderer: "svg",
          loop,
          autoplay: true,
          animationData: structuredClone(data),
          rendererSettings: {
            progressiveLoad: true,
            hideOnTransparent: true,
            preserveAspectRatio: "xMidYMid meet",
          },
        });
        anim = item;
        item.setSubframe(false);
        if (item.isLoaded) setReadyPath(path);
        else item.addEventListener("DOMLoaded", () => !dead && setReadyPath(path));
        item.addEventListener("complete", () => {
          finished = true;
          doneRef.current?.();
        });
        item.addEventListener("data_failed", () => fail("data_failed"));

        io = new IntersectionObserver((entries) => {
          if (!anim || finished) return;
          if (entries[0].isIntersecting) anim.play();
          else anim.pause();
        });
        io.observe(host);
        document.addEventListener("visibilitychange", onVis);
      })
      .catch(fail);

    return () => {
      dead = true;
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      anim?.destroy();
    };
  }, [animate, path, loop]);

  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), {
      rootMargin: "200px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const still = png ? giftUrl(png) : snap;
  const showStill = !!still && !(animate && readyPath === path);
  const failed = !!path && !still && (snapFailed === path || liveFailed === path);

  const bg = backdrop
    ? `radial-gradient(circle at 50% 40%, ${backdrop.center_color}, ${backdrop.edge_color})`
    : "linear-gradient(135deg, #EFEFF1, #E4E4E7)";

  return (
    <div
      ref={root}
      className={`relative aspect-square overflow-hidden rounded-xl ${className}`}
      style={{ background: bg }}
    >
      {backdrop && pattern && <PatternLayer backdrop={backdrop} pattern={pattern} />}
      {showStill && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={still}
          alt={model?.name ?? ""}
          draggable={false}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain p-3"
        />
      )}
      {animate && <div ref={live} className="absolute inset-0 p-3" />}
      {failed && (
        <div
          className="absolute inset-0 grid place-items-center opacity-40"
          style={{ color: backdrop?.text_color ?? "#71717A" }}
          title={model?.name}
        >
          <Gift size={32} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}