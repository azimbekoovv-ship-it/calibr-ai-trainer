import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb, isDatabaseConfigured, schema } from "@/db";

export const SESSION_COOKIE_NAME = "calibr_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getJwtSecret(): Uint8Array {
  const raw =
    process.env.AUTH_SECRET?.trim() ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "calibr-local-dev-secret-change-me-in-production-32chars");
  if (!raw) {
    throw new Error("AUTH_SECRET must be set in production environment.");
  }
  return new TextEncoder().encode(raw);
}

export async function signSessionToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = await signSessionToken(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export type PublicUser = {
  id: string;
  email: string | null;
  name: string;
  isGuest: boolean;
  roleGoal: string | null;
  adaptiveEnabled: boolean;
  adaptiveSalesLevel: string;
  adaptiveInterviewLevel: string;
  speechLang: string;
  preferredTheme: string;
  telegramLinked: boolean;
  telegramUsername: string | null;
  telegramLinkCode: string | null;
};

export function toPublicUser(row: typeof schema.users.$inferSelect): PublicUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    isGuest: row.isGuest,
    roleGoal: row.roleGoal,
    adaptiveEnabled: row.adaptiveEnabled,
    adaptiveSalesLevel: row.adaptiveSalesLevel,
    adaptiveInterviewLevel: row.adaptiveInterviewLevel,
    speechLang: row.speechLang,
    preferredTheme: row.preferredTheme,
    telegramLinked: Boolean(row.telegramChatId),
    telegramUsername: row.telegramUsername,
    telegramLinkCode: row.telegramLinkCode,
  };
}

export function generateTelegramLinkCode(): string {
  return `LINK-${nanoid(6).toUpperCase()}`;
}

export async function getCurrentUser(): Promise<typeof schema.users.$inferSelect | null> {
  if (!isDatabaseConfigured()) return null;

  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const userId = await verifySessionToken(token);
  if (!userId) return null;

  const db = getDb();
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  return rows[0] ?? null;
}

/**
 * Returns the authenticated user or seamlessly provisions a persisted guest account
 * so visitors can train and save progress immediately without registration friction.
 */
export async function getOrCreateCurrentUser(): Promise<typeof schema.users.$inferSelect> {
  const existing = await getCurrentUser();
  if (existing) return existing;

  const db = getDb();
  const linkCode = generateTelegramLinkCode();
  const [guest] = await db
    .insert(schema.users)
    .values({
      name: "Гость",
      isGuest: true,
      telegramLinkCode: linkCode,
    })
    .returning();

  await setSessionCookie(guest.id);
  return guest;
}
