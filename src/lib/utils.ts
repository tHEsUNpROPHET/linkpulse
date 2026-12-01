import crypto from "crypto";

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const RESERVED_SLUGS = new Set([
  "api",
  "dashboard",
  "links",
  "stats",
  "login",
  "register",
  "signup",
  "signin",
  "auth",
  "health",
  "r",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function generateSlug(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

export function generateId(prefix = ""): string {
  const rand = crypto.randomBytes(9).toString("base64url");
  return prefix ? `${prefix}_${rand}` : rand;
}

export function validateCustomSlug(slug: string): { valid: boolean; error?: string; normalized?: string } {
  const trimmed = slug.trim();
  if (trimmed.length < 3 || trimmed.length > 40) {
    return { valid: false, error: "Custom alias must be between 3 and 40 characters." };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return { valid: false, error: "Custom alias can only contain letters, numbers, hyphens, and underscores." };
  }
  if (RESERVED_SLUGS.has(trimmed.toLowerCase())) {
    return { valid: false, error: `"${trimmed}" is a reserved route. Please choose another alias.` };
  }
  return { valid: true, normalized: trimmed };
}

export function normalizeAndValidateUrl(raw: string): { valid: boolean; url?: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter a destination URL." };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, error: "Only http:// and https:// URLs are supported." };
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      if (parsed.hostname !== "localhost") {
        return { valid: false, error: "Please enter a valid domain name." };
      }
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: "Please enter a valid URL (e.g. https://example.com)." };
  }
}

export function parseUserAgent(ua: string | null): {
  deviceType: string;
  browser: string;
  os: string;
} {
  const value = (ua || "").toLowerCase();

  let deviceType = "Desktop";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(value)) {
    deviceType = "Tablet";
  } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(value)) {
    deviceType = "Mobile";
  }

  let browser = "Other";
  if (value.includes("edg/")) browser = "Edge";
  else if (value.includes("opr/") || value.includes("opera")) browser = "Opera";
  else if (value.includes("chrome/") && !value.includes("edg/")) browser = "Chrome";
  else if (value.includes("firefox/")) browser = "Firefox";
  else if (value.includes("safari/") && !value.includes("chrome/")) browser = "Safari";

  let os = "Other";
  if (value.includes("windows")) os = "Windows";
  else if (value.includes("iphone") || value.includes("ipad")) os = "iOS";
  else if (value.includes("android")) os = "Android";
  else if (value.includes("mac os") || value.includes("macintosh")) os = "macOS";
  else if (value.includes("linux")) os = "Linux";

  return { deviceType, browser, os };
}

export function parseReferrer(referer: string | null): string {
  if (!referer) return "Direct";
  try {
    const parsed = new URL(referer);
    return parsed.hostname.replace(/^www\./, "") || "Direct";
  } catch {
    return "Direct";
  }
}

export function formatCountryName(code: string | null): string {
  if (!code || code === "Unknown") return "Unknown";
  const upper = code.trim().toUpperCase();
  if (upper.length !== 2) return code;
  try {
    const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(upper) || upper;
  } catch {
    return upper;
  }
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headers.get("x-real-ip") || "unknown";
}
