import { z } from "zod";
import { recordError } from "@/server/errors";
import { json, readBody } from "@/server/mobile/http";
import { withUser } from "@/server/mobile/route";

/**
 * Uygulama push bildirimlerini kuramadığında nedenini bildirir (ör. iOS'ta Firebase ayarı eksik, APNs anahtarı gelmedi).
 * Yönetim → Hatalar'da "mobile" kaynağıyla görünür; aynı neden tek satırda toplanır. Gizli değer gönderilmez.
 */
export const POST = withUser(
  async ({ request, user }) => {
    const input = await readBody(request, z.object({ platform: z.enum(["android", "ios"]), stage: z.string().trim().max(60), message: z.string().trim().max(500) }));
    await recordError({ error: new Error(`Bildirim kurulumu (${input.platform}) · ${input.stage}: ${input.message}`), source: "mobile", routePath: "/api/mobil/v1/cihazlar/tani", path: `kullanıcı ${user.id}`, method: "POST" });
    return json({ ok: true });
  },
  { allowPasswordChange: true, allowCenter: true },
);
