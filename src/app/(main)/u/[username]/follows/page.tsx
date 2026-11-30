"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useMe } from "@/components/MeContext";
import Avatar from "@/components/Avatar";
import NameBadges from "@/components/NameBadges";
import type { Badge } from "@/lib/posts";

type Tab = "followers" | "following";
type Row = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  badge: Badge | null;
  at: string;
};

const PAGE = 30;

export default function FollowsPage() {
  const { username } = useParams<{ username: string }>();
  const params = useSearchParams();
  const { me } = useMe();

  const [tab, setTab] = useState<Tab>(params.get("tab") === "following" ? "following" : "followers");
  const [owner, setOwner] = useState<{ id: string; name: string } | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("profiles")
      .select("id, username, display_name")
      .eq("username", username)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) setNotFound(true);
        else setOwner({ id: data.id, name: data.display_name || data.username });
      });
  }, [username]);

  const fetchPage = useCallback(
    async (before?: string) => {
      if (!owner) return null;
      const col = tab === "followers" ? "following_id" : "follower_id";
      const other = tab === "followers" ? "follower_id" : "following_id";

      let q = supabase
        .from("follows")
        .select("created_at, follower_id, following_id")
        .eq(col, owner.id)
        .order("created_at", { ascending: false })
        .limit(PAGE);
      if (before) q = q.lt("created_at", before);

      const { data: f, error: fErr } = await q;
      if (fErr) {
        setError(fErr.message);
        return null;
      }
      const links = (f ?? []) as unknown as Record<string, string>[];
      const ids = links.map((r) => r[other]);
      if (ids.length === 0) return { list: [] as Row[], more: false, followed: new Set<string>() };

      const [p, m] = await Promise.all([
        supabase.from("profiles").select("id, username, display_name, avatar_url, badge").in("id", ids),
        supabase.from("follows").select("following_id").eq("follower_id", me.id).in("following_id", ids),
      ]);
      const byId = new Map((p.data ?? []).map((x) => [x.id as string, x]));
      const list: Row[] = links.flatMap((r) => {
        const x = byId.get(r[other]);
        return x ? [{ ...(x as Omit<Row, "at">), at: r.created_at }] : [];
      });
      return {
        list,
        more: links.length === PAGE,
        followed: new Set((m.data ?? []).map((x) => x.following_id as string)),
      };
    },
    [owner, tab, me.id]
  );

  useEffect(() => {
    let off = false;
    fetchPage().then((res) => {
      if (off) return;
      if (res) {
        setRows(res.list);
        setMine(res.followed);
        setHasMore(res.more);
        setError("");
      }
      setLoading(false);
    });
    return () => {
      off = true;
    };
  }, [fetchPage]);

  async function loadMore() {
    const last = rows[rows.length - 1];
    if (!last) return;
    setLoadingMore(true);
    const res = await fetchPage(last.at);
    if (res) {
      setRows((prev) => [...prev, ...res.list.filter((r) => !prev.some((p) => p.id === r.id))]);
      setMine((prev) => new Set([...prev, ...res.followed]));
      setHasMore(res.more);
    }
    setLoadingMore(false);
  }

  async function toggle(id: string) {
    const on = mine.has(id);
    const flip = (v: boolean) =>
      setMine((prev) => {
        const next = new Set(prev);
        if (v) next.add(id);
        else next.delete(id);
        return next;
      });
    flip(!on);
    const { error } = on
      ? await supabase.from("follows").delete().eq("follower_id", me.id).eq("following_id", id)
      : await supabase.from("follows").insert({ follower_id: me.id, following_id: id });
    if (error) flip(on);
  }

  if (notFound) return <p className="py-16 text-center text-muted">Такого пользователя нет.</p>;

  return (
    <div className="space-y-4">
      <div className="flex min-w-0 items-center gap-2">
        <Link
          href={`/u/${username}`}
          aria-label="Назад"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-brand-soft hover:text-ink"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="min-w-0 truncate text-xl font-bold">{owner?.name ?? "…"}</h1>
      </div>

      <div className="flex border-b border-line">
        {(
          [
            ["followers", "Подписчики"],
            ["following", "Подписки"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              if (key === tab) return;
              setLoading(true);
              setRows([]);
              setTab(key);
            }}
            className={`-mb-px flex-1 border-b-2 py-2.5 text-sm font-medium transition ${
              tab === key ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      {loading && <p className="py-8 text-center text-muted">Загрузка...</p>}
      {!loading && rows.length === 0 && (
        <p className="py-10 text-center text-muted">
          {tab === "followers" ? "Подписчиков пока нет." : "Подписок пока нет."}
        </p>
      )}

      {rows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          {rows.map((r) => {
            const name = r.display_name || r.username;
            const self = r.id === me.id;
            return (
              <div
                key={r.id}
                className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
              >
                <Link href={`/u/${r.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar url={r.avatar_url} name={name} size={44} />
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-1">
                      <p className="truncate font-semibold">{name}</p>
                      <NameBadges badge={r.badge} size={16} />
                    </div>
                    <p className="truncate text-sm text-muted">@{r.username}</p>
                  </div>
                </Link>
                {!self && (
                  <button
                    onClick={() => toggle(r.id)}
                    className={`${mine.has(r.id) ? "btn-ghost" : "btn-primary"} shrink-0 !px-3 !py-1.5 text-sm`}
                  >
                    {mine.has(r.id) ? "Вы подписаны" : "Подписаться"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hasMore && (
        <button onClick={loadMore} disabled={loadingMore} className="btn-ghost mx-auto block disabled:opacity-50">
          {loadingMore ? "Загружаем..." : "Показать ещё"}
        </button>
      )}
    </div>
  );
}