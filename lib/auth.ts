// Works in both the Edge middleware and Node route handlers (Web Crypto).
export const AUTH_COOKIE = "lbs_auth";

export async function tokenFor(password: string): Promise<string> {
  const data = new TextEncoder().encode(`local-biz-scout:v1:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isValidToken(token: string | undefined): Promise<boolean> {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !token) return false;
  const expected = await tokenFor(pw);
  if (expected.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}
