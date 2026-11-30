import "server-only";
import { headers } from "next/headers";

/**
 * İstek Pi Kampüs mobil uygulamasının WebView'ından mı geliyor (user-agent'ta "PiKampusApp")? Uygulama içinde dijital
 * paket satışı ve satışa yönlendirme (fiyat, "satın al", havale bilgisi) gösterilmez: Google Play ödeme politikası.
 */
export async function isAppRequest(): Promise<boolean> {
  return /PiKampusApp/.test((await headers()).get("user-agent") ?? "");
}

/**
 * iOS uygulaması (iPhone; iPad WebView'ı masaüstü gibi görünür, bu yüzden "Android değil" diye bakılır). App Store 3.1.1:
 * uygulama içinde kodla paket/özellik açılmaz; kod kutusu ve "Paket kodu gir" iOS'ta gizlenir, kod sitede girilir.
 */
export async function isIosAppRequest(): Promise<boolean> {
  const agent = (await headers()).get("user-agent") ?? "";
  return /PiKampusApp/.test(agent) && !/Android/i.test(agent);
}
