import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/server/auth/current-user";
import { issueUserToken } from "@/server/auth/tokens";
import { appUrl } from "@/server/email";

/**
 * Uygulamanın web görünümünde (iOS'ta kayıt sayfası) kayıt olup web oturumu açılan kişiyi uygulamaya devreder:
 * tek kullanımlık anahtar üretip /uygulama-giris?t=… adresine yönlendirir; uygulama bu adresi yakalar ve
 * POST /api/mobil/v1/oturum/devral ile kendi oturumunu açar. Yalnızca uygulamanın web görünümünden çağrılır.
 */
export async function GET(request: NextRequest) {
  if (!(request.headers.get("user-agent") ?? "").includes("PiKampusApp")) return NextResponse.redirect(appUrl("/"), 303);
  const user = await getCurrentUser();
  if (!user || user.role === "ADMIN") return NextResponse.redirect(appUrl("/giris"), 303);
  const token = await issueUserToken(user.id, "MOBILE_APP_HANDOFF");
  return NextResponse.redirect(appUrl(`/uygulama-giris?${new URLSearchParams({ t: token })}`), 303);
}
