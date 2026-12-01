import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ensureSchema, getDb, type DbUser } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { generateId, getClientIp } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rl.resetSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getDb();

    const existing = (await sql`
      SELECT id FROM users WHERE email = ${parsed.data.email} LIMIT 1
    `) as { id: string }[];

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in instead." },
        { status: 409 }
      );
    }

    const id = generateId("usr");
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const inserted = (await sql`
      INSERT INTO users (id, email, name, password_hash)
      VALUES (${id}, ${parsed.data.email}, ${parsed.data.name}, ${passwordHash})
      RETURNING id, email, name, created_at
    `) as DbUser[];

    const user = inserted[0];
    await setSessionCookie({ id: user.id, email: user.email, name: user.name });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}
