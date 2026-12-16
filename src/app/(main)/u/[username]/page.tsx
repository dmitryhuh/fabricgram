"use client";

import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  EyeOff, Gift, MessageCircle, Pencil, Star, Wallet, UserCheck, UserPlus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useMe } from "@/components/MeContext";
import Avatar from "@/components/Avatar";
import PostCard from "@/components/PostCard";
import EmojiText from "@/components/EmojiText";
import NameBadges from "@/components/NameBadges";
import GiftModal from "@/components/GiftModal";
import GiftShop from "@/components/GiftShop";
import ProfileGifts from "@/components/ProfileGifts";
import { PINNED_SELECT, PinnedGift } from "@/lib/gifts";
import { usePostActions } from "@/lib/usePostActions";
import { formatBirth } from "@/lib/birthday";
import { fmtStars } from "@/lib/stars";
import { Badge, Post, RawPost, POST_SELECT, withLiked } from "@/lib/posts";
import { ProfileSkeleton } from "@/components/Skeleton";

type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  birth_date: string | null;
  badge: Badge | null;
  pinned: PinnedGift | null;
  birth_hidden: boolean;
};

const TILE =
  "flex max-w-28 flex-1 flex-col items-center gap-1 rounded-2xl border border-line bg-white px-2 py-2 text-[11px] font-semibold text-ink transition hover:bg-brand-soft active:scale-[0.97]";

function Action({ icon: Icon, label, onClick, href, className = "" }: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  href?: string;
  className?: string;
}) {
  const inner = <><Icon size={18} />{label}</>;
  const cls = `${TILE} ${className}`;
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="px-4 py-3"><div className="break-words text-[15px]">{children}</div><p className="text-xs text-muted">{label}</p></div>;
}

type Tab = "posts" | "reposts" | "saved" | "gifts";

async function fromJoin(data: unknown, myId: string, markRepost = false): Promise<Post[]> {
  const rows = ((data ?? []) as { created_at: string; post: RawPost | null }[]).filter(
    (r): r is { created_at: string; post: RawPost } => !!r.post
  );
  const posts = await withLiked(rows.map((r) => r.post), myId);
  return markRepost ? posts.map((p, i) => ({ ...p, repost_at: rows[i].created_at })) : posts;
}

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const router = useRouter();
  const { me, online } = useMe();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [reposts, setReposts] = useState<Post[]>([]);
  const [saved, setSaved] = useState<Post[]>([]);
  const [tab, setTab] = useState<Tab>("posts");
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [postsTotal, setPostsTotal] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [aliases, setAliases] = useState<string[]>([]);
  const [giftOpen, setGiftOpen] = useState<string | null>(null);
  const [shop, setShop] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data: raw, error: profErr } = await supabase
      .from("profiles")
      .select(`id, username, display_name, avatar_url, cover_url, bio, birth_date, badge, birth_hidden, ${PINNED_SELECT}`)
      .eq("username", username)
      .maybeSingle();

    const p = raw as unknown as Profile | null;

    if (profErr) {
      setError(profErr.message);
      return;
    }

    if (!p) {
      const { data: al } = await supabase
        .from("profile_aliases")
        .select("profiles!user_id(username)")
        .eq("alias", username)
        .maybeSingle();

      const owner = (al as unknown as { profiles: { username: string } | null } | null)?.profiles?.username;

      if (owner) {
        setProfile(null);
        router.replace(`/u/${owner}`);
        return;
      }

      setNotFound(true);
      return;
    }

    setNotFound(false);
    setProfile(p);

    const mine = p.id === me.id;
    const [a, b, c, d, e, f, g, h] = await Promise.all([
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", p.id),
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", p.id),
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", me.id).eq("following_id", p.id),
      supabase.from("posts").select(POST_SELECT).eq("author_id", p.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("reposts").select(`created_at, post:posts(${POST_SELECT})`).eq("user_id", p.id).order("created_at", { ascending: false }).limit(50),
      mine
        ? supabase.from("bookmarks").select(`created_at, post:posts(${POST_SELECT})`).eq("user_id", me.id).order("created_at", { ascending: false }).limit(50)
        : Promise.resolve({ data: [] }),
      supabase.from("profile_aliases").select("alias").eq("user_id", p.id).order("created_at"),
      supabase.from("posts").select("*", { count: "exact", head: true }).eq("author_id", p.id),
    ]);

    setAliases((g.data ?? []).map((r) => r.alias));
    setFollowers(a.count ?? 0);
    setFollowing(b.count ?? 0);
    setPostsTotal(h.count ?? 0);
    setIsFollowing((c.count ?? 0) > 0);
    setPosts(await withLiked((d.data ?? []) as unknown as RawPost[], me.id));
    setReposts(await fromJoin(e.data, me.id, true));
    setSaved(await fromJoin(f.data, me.id));
  }, [username, me.id, router]);

  useEffect(() => {
    load();
  }, [load]);

  const profileId = profile?.id;

  useEffect(() => {
    if (!profileId || profileId !== me.id) return;
    supabase.from("wallets").select("balance").eq("user_id", me.id).maybeSingle()
      .then(({ data }) => setBalance(data?.balance ?? 0));
  }, [profileId, me.id]);

  const setAll: Dispatch<SetStateAction<Post[]>> = useCallback((action) => {
    const apply = (prev: Post[]) => typeof action === "function" ? action(prev) : action;
    setPosts(apply);
    setReposts(apply);
    setSaved(apply);
  }, []);

  const { toggleLike, toggleRepost, toggleBookmark, removePost, editPost } =
    usePostActions(me.id, setAll, load, setError);

  async function repost(p: Post) {
    await toggleRepost(p);
    load();
  }

  async function bookmark(p: Post) {
    await toggleBookmark(p);
    load();
  }

  async function toggleFollow() {
    if (!profile) return;

    if (isFollowing) {
      setIsFollowing(false);
      setFollowers((n) => n - 1);
      const { error } = await supabase.from("follows").delete()
        .eq("follower_id", me.id).eq("following_id", profile.id);
      if (error) load();
    } else {
      setIsFollowing(true);
      setFollowers((n) => n + 1);
      const { error } = await supabase.from("follows").insert({
        follower_id: me.id,
        following_id: profile.id,
      });
      if (error) load();
    }
  }

  async function openChat() {
    if (!profile) return;
    const { data, error } = await supabase.rpc("open_conversation", { other: profile.id });

    if (error || !data) {
      setError(error?.message ?? "Не удалось открыть чат");
      return;
    }

    router.push(`/messages/${data}`);
  }

  if (notFound) return <p className="py-16 text-center text-muted">Такого пользователя нет.</p>;
  if (!profile) return error ? <p className="py-16 text-center text-muted">{error}</p> : <ProfileSkeleton />;

  const isMe = profile.id === me.id;
  const name = profile.display_name || profile.username;
  const isOnline = online.has(profile.id);
  const cover = profile.cover_url;

  const tabs: { key: Tab; label: string }[] = [
    { key: "posts", label: "Публикации" },
    { key: "reposts", label: "Репосты" },
    ...(isMe ? [{ key: "saved" as Tab, label: "Избранное" }] : []),
    { key: "gifts", label: "Подарки" },
  ];

  const current = tab === "saved" && !isMe ? "posts" : tab;
  const list = current === "posts" ? posts : current === "reposts" ? reposts : current === "saved" ? saved : [];
  const emptyText = current === "posts" ? "Публикаций пока нет." : current === "reposts" ? "Репостов пока нет." : "Здесь будут посты, которые вы сохраните.";

  const statusColor = isOnline
    ? cover ? "text-green-300" : "text-green-600"
    : cover ? "text-white/75" : "text-muted";

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <section className="relative overflow-hidden rounded-xl border border-line bg-white">
          {cover && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/15" />
            </>
          )}

          <div className={`relative px-4 pb-6 pt-8 text-center ${cover ? "text-white" : "text-ink"}`}>
            <div className="mx-auto w-fit">
              <Avatar url={profile.avatar_url} name={name} size={144} />
            </div>

            <h1 className="mt-3 flex min-w-0 items-center justify-center gap-2 text-2xl font-bold">
              <span className="min-w-0 truncate"><EmojiText text={name} /></span>
              <NameBadges badge={profile.badge} gift={profile.pinned} size={22} onGift={setGiftOpen} info />
            </h1>

            <p className={`mt-0.5 text-sm ${statusColor}`}>{isOnline ? "в сети" : "не в сети"}</p>

            <p className={`mt-2 text-sm ${cover ? "text-white/80" : "text-muted"}`}>
              <Link href={`/u/${profile.username}/follows?tab=followers`} className="hover:underline">
                <b className={cover ? "text-white" : "text-ink"}>{followers}</b> подписчиков
              </Link>
              {" · "}
              <Link href={`/u/${profile.username}/follows?tab=following`} className="hover:underline">
                <b className={cover ? "text-white" : "text-ink"}>{following}</b> подписок
              </Link>
              {" · "}
              <b className={cover ? "text-white" : "text-ink"}>{postsTotal}</b> постов
            </p>

            <div className="mx-auto mt-5 flex w-full max-w-[440px] flex-wrap justify-center gap-2">
              {isMe ? (
                <>
                  <Action href="/account/info" icon={Pencil} label="Изменить" />
                  <Action icon={Gift} label="Подарки" onClick={() => setShop(true)} />
                  <Action href="/account/wallet" icon={Wallet} label="Кошелёк" className="md:hidden" />
                </>
              ) : (
                <>
                  <Action icon={MessageCircle} label="Написать" onClick={openChat} />
                  <Action icon={isFollowing ? UserCheck : UserPlus} label={isFollowing ? "Вы подписаны" : "Подписаться"} onClick={toggleFollow} />
                  <Action icon={Gift} label="Подарок" onClick={() => setShop(true)} />
                </>
              )}
            </div>

            {isMe && (
              <div className="mt-4 flex justify-center">
                <Link
                  href="/account/wallet"
                  aria-label="Кошелёк"
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-brand-soft active:scale-[0.97]"
                >
                  <span className="text-muted">Баланс:</span>
                  <Star size={15} className="fill-amber-400 text-amber-400" />
                  {balance === null ? (
                    <span className="inline-block h-4 w-10 animate-pulse rounded bg-line" />
                  ) : (
                    fmtStars(balance)
                  )}
                </Link>
              </div>
            )}
          </div>
        </section>

        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          <InfoRow label="Имя пользователя">
            @{profile.username}
              {aliases.length > 0 && (
                <div className="mt-0.5 text-sm text-muted">
                  а также:{" "}
                  <span className="text-ink">
                    {aliases.map((a) => `@${a}`).join(", ")}
                  </span>
                </div>
              )}
          </InfoRow>

          {profile.bio && (
            <InfoRow label="О себе">
              <span className="whitespace-pre-wrap"><EmojiText text={profile.bio} /></span>
            </InfoRow>
          )}

          {profile.birth_date && (isMe || !profile.birth_hidden) && (
            <InfoRow label="Дата рождения">
              {formatBirth(profile.birth_date)}
              {isMe && profile.birth_hidden && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-muted">
                  <EyeOff size={12} /> скрыто
                </span>
              )}
            </InfoRow>
          )}
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>

      <div className="flex border-b border-line sm:justify-center">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`-mb-px inline-flex min-w-0 flex-1 items-center justify-center gap-1 border-b-2 px-1 py-2.5 text-[13px] font-medium transition sm:flex-none sm:px-5 sm:text-sm ${
              current === t.key ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
            }`}>
            <span className="truncate">{t.label}</span>
            {t.key === "saved" && <EyeOff size={14} className="shrink-0" />}
          </button>
        ))}
      </div>

      {current === "saved" && (
        <p className="flex items-center justify-center gap-1.5 text-sm text-muted">
          <EyeOff size={15} /> Видно только вам
        </p>
      )}

      {current === "gifts" && (
        <ProfileGifts profileId={profile.id} username={profile.username} name={name}
          avatarUrl={profile.avatar_url} isMe={isMe} onChanged={load} />
      )}

      {current !== "gifts" && list.length === 0 && (
        <p className="py-8 text-center text-muted">{emptyText}</p>
      )}

      {list.map((post) => (
        <PostCard key={`${current}-${post.id}`} post={post} myId={me.id}
          onLike={toggleLike} onRepost={repost} onBookmark={bookmark}
          onDelete={removePost} onEdit={editPost} />
      ))}

      {giftOpen && (
        <GiftModal giftId={giftOpen} onClose={() => setGiftOpen(null)} onChanged={load} />
      )}

      {shop && (
        <GiftShop recipient={isMe ? null : {
          username: profile.username,
          name,
          avatar: profile.avatar_url,
        }}
          onClose={() => setShop(false)}
          onBought={(id) => {
            setShop(false);
            load();
            setGiftOpen(id);
          }} />
      )}
    </div>
  );
}