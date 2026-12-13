"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Pencil, Reply, Trash2 } from "lucide-react";

type Props = {
  x: number;
  y: number;
  mine: boolean;
  canCopy: boolean;
  onReply: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

const ITEM =
  "flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-[15px] transition hover:bg-brand-soft active:bg-brand-soft";

export default function MessageMenu({
  x,
  y,
  mine,
  canCopy,
  onReply,
  onCopy,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const born = useRef(Date.now());
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [confirm, setConfirm] = useState(false);

  // ставим рядом с местом нажатия, но не за край экрана
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - h - 8));
    setPos({ left, top });
  }, [x, y, confirm]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);

  // после долгого нажатия палец ещё на экране: не закрываем меню случайным кликом
  function closeFromOverlay() {
    if (Date.now() - born.current < 350) return;
    onClose();
  }

  return createPortal(
    <div
      onClick={closeFromOverlay}
      onContextMenu={(e) => {
        e.preventDefault();
        closeFromOverlay();
      }}
      className="fixed inset-0 z-[95] bg-black/20 md:bg-transparent"
    >
      <div
        ref={boxRef}
        role="menu"
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          left: pos?.left ?? 0,
          top: pos?.top ?? 0,
          visibility: pos ? "visible" : "hidden",
        }}
        className="menu-in fixed w-60 overflow-hidden rounded-2xl border border-line bg-white/95 py-1 shadow-xl backdrop-blur"
      >
        {confirm ? (
          <div className="p-3">
            <p className="font-semibold">Удалить сообщение?</p>
            <p className="mt-0.5 text-sm text-muted">Оно исчезнет у обоих собеседников.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirm(false)} className="btn-ghost">
                Отмена
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Удалить
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" role="menuitem" onClick={onReply} className={ITEM}>
              <Reply size={18} className="text-muted" /> Ответить
            </button>
            {canCopy && (
              <button type="button" role="menuitem" onClick={onCopy} className={ITEM}>
                <Copy size={18} className="text-muted" /> Копировать текст
              </button>
            )}
            {mine && (
              <>
                {canCopy && (
                  <button type="button" role="menuitem" onClick={onEdit} className={ITEM}>
                    <Pencil size={18} className="text-muted" /> Изменить
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setConfirm(true)}
                  className={`${ITEM} text-red-600`}
                >
                  <Trash2 size={18} /> Удалить
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}