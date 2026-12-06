import { z } from "zod";
import { consumeUserToken } from "@/server/auth/tokens";
import { db } from "@/server/db";
import { issueMobileSession } from "@/server/mobile/auth";
import { ApiError, json, readBody } from "@/server/mobile/http";
import { meJson } from "@/server/mobile/me";
import { publicRoute } from "@/server/mobile/route";

/** Web görünümünde kayıt olan kişi: GET /api/mobil/v1/web-devral'ın verdiği tek kullanımlık anahtarla uygulama oturumu → { token, user } */
export const POST = publicRoute(async ({ request }) => {
  const input = await readBody(request, z.object({ token: z.string().trim().min(10).max(200), deviceName: z.string().max(120).optional() }));
  const userId = await consumeUserToken(input.token, "MOBILE_APP_HANDOFF");
  if (!userId) throw new ApiError(401, "INVALID_TOKEN", "Bağlantının süresi doldu. Kullanıcı adınız ve şifrenizle giriş yapın.");
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, status: true, role: true } });
  if (user.status !== "ACTIVE") throw new ApiError(403, "ACCOUNT_SUSPENDED", "Hesabınız askıya alınmış. Destek ekibimizle iletişime geçin.");
  if (user.role === "ADMIN") throw new ApiError(403, "ADMIN_NOT_SUPPORTED", "Yönetici hesabı mobil uygulamada kullanılamaz; web panelini kullanın.");
  const token = await issueMobileSession(user.id, request, input.deviceName);
  return json({ token, user: await meJson(user.id) });
});
