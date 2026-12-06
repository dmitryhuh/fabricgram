import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const BUCKETS = ["avatars", "covers", "post-images"];

export async function POST(req: Request) {
  let password: unknown;
  try {
    ({ password } = await req.json());
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || typeof password !== "string" || !password) {
    return NextResponse.json({ error: "Введите пароль" }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });

  const { data, error } = await admin.auth.getUser(token);
  const user = data.user;
  if (error || !user?.email) return NextResponse.json({ error: "Войдите в аккаунт" }, { status: 401 });

  const { error: pwErr } = await anon.auth.signInWithPassword({ email: user.email, password });
  if (pwErr) return NextResponse.json({ error: "Неверный пароль" }, { status: 403 });

  for (const bucket of BUCKETS) {
    try {
      const { data: files } = await admin.storage.from(bucket).list(user.id, { limit: 1000 });
      if (files?.length) await admin.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
    } catch {
      // не блокируем удаление аккаунта
    }
  }

  const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
  if (delErr) return NextResponse.json({ error: "Не удалось удалить аккаунт. Напишите в поддержку." }, { status: 500 });
  return NextResponse.json({ ok: true });
}