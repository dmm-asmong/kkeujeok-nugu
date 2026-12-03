import { handle, ip, limit, requireAdmin } from "@/lib/http";

// Lets the /host page verify the owner's key before showing the room form.
export async function POST(req: Request) {
  return handle(async () => {
    limit(`admin:${ip(req)}`, 20, 10 * 60_000);
    requireAdmin(req);
    return { ok: true };
  });
}
