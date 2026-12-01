import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ensureSchema, getDb } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { getClientIp } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`login:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.resetSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getDb();

    const rows = (await sql`
      SELECT id, email, name, password_hash, created_at
      FROM users
      WHERE email = ${parsed.data.email}
      LIMIT 1
    `) as { id: string; email: string; name: string; password_hash: string; created_at: string }[];

    if (rows.length === 0) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const record = rows[0];
    const ok = await bcrypt.compare(parsed.data.password, record.password_hash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const user = { id: record.id, email: record.email, name: record.name };
    await setSessionCookie(user);

    return NextResponse.json({ user });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
