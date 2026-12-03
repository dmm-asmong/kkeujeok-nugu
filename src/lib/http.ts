import { NextResponse } from "next/server";
import { GameError } from "./game";
import { timingSafeEqual } from "node:crypto";
import { CODE_RE, rateLimit, sha256 } from "./util";

export function ip(req: Request) {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function checkCode(raw: string): string {
  const code = String(raw ?? "").toUpperCase();
  if (!CODE_RE.test(code)) throw new GameError(404, "방 코드를 다시 확인해 주세요");
  return code;
}

export function limit(key: string, n: number, ms: number) {
  if (!rateLimit(key, n, ms)) throw new GameError(429, "요청이 너무 많아요. 잠깐 뒤에 다시 해 주세요");
}

export async function body<T>(req: Request, maxBytes = 70000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new GameError(413, "보낸 내용이 너무 커요");
  try {
    return JSON.parse(text || "{}") as T;
  } catch {
    throw new GameError(400, "잘못된 요청이에요");
  }
}

export async function handle(fn: () => Promise<unknown>) {
  try {
    return json(await fn());
  } catch (e) {
    if (e instanceof GameError) return json({ error: e.message, ...e.extra }, e.status);
    console.error(e);
    return json({ error: "서버가 잠깐 삐끗했어요. 다시 해 주세요" }, 500);
  }
}

export const playerAuth = (req: Request) => ({
  pid: req.headers.get("x-player-id") ?? "",
  token: req.headers.get("x-player-token") ?? "",
});

/**
 * Only the owner may create rooms: the request must carry the secret from the KN_ADMIN_KEY env var.
 * Not configured → refuse in production (fail closed); allowed only in local dev so `npm run dev` just works.
 */
export function requireAdmin(req: Request) {
  const want = process.env.KN_ADMIN_KEY;
  if (!want) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL)
      throw new GameError(503, "방 만들기 열쇠(KN_ADMIN_KEY)가 아직 설정되지 않았어요. 배포 환경변수에 추가한 뒤 다시 배포해 주세요.");
    return;
  }
  const got = req.headers.get("x-admin-key") ?? "";
  const a = Buffer.from(sha256(got), "hex");
  const b = Buffer.from(sha256(want), "hex");
  if (!timingSafeEqual(a, b)) throw new GameError(401, "방을 만들 수 있는 열쇠가 맞지 않아요");
}
