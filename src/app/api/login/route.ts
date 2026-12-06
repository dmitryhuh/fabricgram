import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const WINDOW_MIN = 10;
const MAX_PER_LOGIN = 5;
const MAX_PER_IP = 30;

export async function POST(req: Request) {
  let body: { identifier?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }
  const { identifier, password } = body ?? {};

  if (typeof identifier !== "string" || typeof password !== "string" || !identifier.trim() || !password) {
    return NextResponse.json({ error: "Заполните все поля" }, { status: 400 });
  }
  if (identifier.length > 254 || password.length > 200) {
    return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });

  // если IP определить не удалось, общий лимит на «unknown» не ставим: он заблокировал бы всех сразу
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "";
  const loginKey = `login:${identifier.trim().toLowerCase()}`;
  const ipKey = ip ? `ip:${ip}` : null;
  const since = new Date(Date.now() - WINDOW_MIN * 60 * 1000).toISOString();

  async function countFails(key: string) {
    const { count } = await admin
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("key", key)
      .gte("created_at", since);
    return count ?? 0;
  }

  const [byLogin, byIp] = await Promise.all([
    countFails(loginKey),
    ipKey ? countFails(ipKey) : Promise.resolve(0),
  ]);
  if (byLogin >= MAX_PER_LOGIN || byIp >= MAX_PER_IP) {
    return NextResponse.json(
      { error: `Слишком много попыток. Попробуйте через ${WINDOW_MIN} минут.` },
      { status: 429 }
    );
  }

  const fail = async () => {
    await admin
      .from("login_attempts")
      .insert([{ key: loginKey }, ...(ipKey ? [{ key: ipKey }] : [])]);
    await admin
      .from("login_attempts")
      .delete()
      .lt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    // одно и то же сообщение, чтобы нельзя было угадывать существующие логины
    return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
  };

  let email = identifier.trim();

  if (!email.includes("@")) {
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("username", email.toLowerCase())
      .maybeSingle();
    if (!profile) return fail();

    const { data } = await admin.auth.admin.getUserById(profile.id);
    email = data.user?.email ?? "";
    if (!email) return fail();
  }

  const { data, error } = await anon.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.message.toLowerCase().includes("not confirmed")) {
      return NextResponse.json(
        { error: "Почта не подтверждена", needConfirm: true, email },
        { status: 403 }
      );
    }
    return fail();
  }

  if (!data.session) return fail();

  await admin.from("login_attempts").delete().eq("key", loginKey);

  return NextResponse.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
}
