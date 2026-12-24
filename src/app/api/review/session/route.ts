import { cookies } from "next/headers";
import {
  isOwner,
  REVIEW_COOKIE,
  reply,
  tokenLifetime,
} from "@/lib/reviewSession";

export const maxDuration = 100;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const maxAge = tokenLifetime(body?.token);
  if (!maxAge || !(await isOwner(body.token)))
    return reply(400, "The login did not work. Try again.");
  (await cookies()).set(REVIEW_COOKIE, body.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return reply(200, "Signed in");
}

export async function DELETE() {
  (await cookies()).delete(REVIEW_COOKIE);
  return reply(200, "Signed out");
}
