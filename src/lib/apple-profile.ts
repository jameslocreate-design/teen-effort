import type { User } from "@supabase/supabase-js";

export const APPLE_FALLBACK_NAME = "Friend";
export function isAppleUser(user: Pick<User, "app_metadata" | "identities"> | null) {
  return user?.app_metadata?.provider === "apple" || user?.identities?.some((identity) => identity.provider === "apple") === true;
}
export function needsNameStep(hasName: boolean, provider: string) {
  return !hasName && provider !== "apple";
}
const clean = (value: unknown) => (typeof value === "string" ? value.trim() : "");
export function appleNames(user: Pick<User, "user_metadata">, givenName?: string | null, familyName?: string | null) {
  const meta = user.user_metadata ?? {};
  const given = clean(givenName) || clean(meta.given_name);
  const family = clean(familyName) || clean(meta.family_name);
  const metaFull = clean(meta.full_name) || clean(meta.name);
  const full = [given, family].filter(Boolean).join(" ") || (metaFull && metaFull !== "Apple user" ? metaFull : "") || APPLE_FALLBACK_NAME;
  return { full_name: full, given_name: given, family_name: family };
}

// Auth events fire inside signInWithIdToken, before the native caller can save Apple's one-time name.
let pending: Promise<void> | null = null;
export function beginAppleHandoff() {
  let release = () => {};
  pending = new Promise<void>((resolve) => { release = resolve; });
  return () => { release(); pending = null; };
}
export async function waitForAppleHandoff() { await pending; }