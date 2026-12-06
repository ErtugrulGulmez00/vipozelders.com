// Uygulama bu adresi yakalayıp oturumunu açar; yakalayamazsa (eski sürüm) kısa bir bilgi sayfası görünür.
export function GET() {
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pi Kampüs</title></head><body style="font-family:system-ui,sans-serif;padding:32px;text-align:center;color:#1e293b"><p>Hesabınız hazır.</p><p>Bu ekranı kapatıp kullanıcı adınız ve şifrenizle giriş yapabilirsiniz.</p></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
