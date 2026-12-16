import "server-only";
import { cookies } from "next/headers";
import { AUTH_COOKIE, isValidToken } from "./auth";

export async function isAdmin(): Promise<boolean> {
  const c = await cookies();
  return isValidToken(c.get(AUTH_COOKIE)?.value);
}
