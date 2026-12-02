import { BookMarked, BookOpenCheck, CalendarHeart, Crown, LayoutDashboard, School, University, UserCog, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CoachPlanBanner } from "@/components/koc/plan-banner";
import { SidebarUpgrade } from "@/components/koc/premium";
import { OVER_LIMIT_GRACE_DAYS } from "@/server/koc-promo";
import { coachFeatureOpen, parseCoachTiers } from "@/lib/pi-koc";
import { getSiteSettings } from "@/server/site";
import { KocShell } from "@/components/koc/koc-shell";
import type { PanelNavItem } from "@/components/panel/nav-links";
import { notificationScope, notificationScopeWhere, sideSwitches } from "@/lib/sides";
import { isIosAppRequest } from "@/server/app-client";
import { requireCenter } from "@/server/center/context";
import { db } from "@/server/db";
import { sideFacts } from "@/server/sides";

export const instant = false;

export const metadata: Metadata = { title: { template: "%s · Pi Koç", default: "Pi Koç" } };

// Pi Koç: bireysel koçun kendi paneli. Kurum hesabı buraya girerse kurum paneline döner.
export default async function KocLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireCenter();
  // Hem kurum hem Pi Koç üyesi olan kişi (ör. kurumda da çalışan öğretmen): Pi Koç hesabına geçilir
  if (ctx.center.kind !== "COACH") redirect(ctx.memberships.some((m) => m.coach) ? "/panel-sec?taraf=koc" : "/kurum");
  const facts = await sideFacts(ctx.user.id, ctx.user.role);
  const [unread, active] = await Promise.all([
    db.notification.count({ where: { userId: ctx.user.id, readAt: null, ...notificationScopeWhere(notificationScope(facts, "kurum")) } }),
    db.centerStudent.count({ where: { centerId: ctx.center.id, status: "ACTIVE" } }),
  ]);
  const freePlan = Boolean(ctx.coach && !ctx.coach.paid);
  // iOS uygulamasında paket menüsü, yükseltme kutusu ve paket uyarısı yok (App Store 3.1.1)
  const iosApp = await isIosAppRequest();
  const now = new Date();
  const overLimitDaysLeft = ctx.center.overLimitSince ? Math.max(0, Math.ceil((ctx.center.overLimitSince.getTime() + OVER_LIMIT_GRACE_DAYS * 86_400_000 - now.getTime()) / 86_400_000)) : null;
  const nextTier = freePlan ? (parseCoachTiers((await getSiteSettings()).piKocTiers)[0] ?? null) : null;
  // Menü sade: kilitli özellikler ayrı listede gösterilmez (sayfalarında tanıtım kutusu var, altta yükseltme kutusu)
  const nav: PanelNavItem[] = [
    { href: "/koc", label: "Genel bakış", icon: <LayoutDashboard />, exact: true },
    { href: "/koc/ogrenciler", label: "Öğrencilerim", icon: <Users /> },
    { href: "/koc/hafta", label: "Haftalık görüşmeler", icon: <CalendarHeart /> },
    { href: "/koc/denemeler", label: "Denemeler", icon: <BookOpenCheck /> },
    { href: "/koc/kaynaklar", label: "Kaynak kütüphanesi", icon: <BookMarked /> },
    // Tercih robotu ücretsiz pakette de açık (arama); öğrenci listesi ücretli
    { href: "/koc/lgs-tercih", label: "LGS tercih robotu", icon: <School /> },
    { href: "/koc/yks-tercih", label: "YKS tercih robotu", icon: <University /> },
    { href: "/koc/tahsilat", label: "Tahsilat", icon: <Wallet />, locked: !coachFeatureOpen(ctx.coach, "fees") },
    ...(iosApp ? [] : [{ href: "/koc/abonelik", label: "Paketler", icon: <Crown />, accent: true, tag: freePlan ? "Yükselt" : undefined }]),
    { href: "/koc/hesap", label: "Hesap", icon: <UserCog />, also: ["/koc/bildirimler"] },
  ];
  return (
    <KocShell user={ctx.user} nav={nav} switchLinks={sideSwitches(facts, "koc")} unread={unread} usage={{ active, limit: ctx.center.studentLimit }} banner={ctx.coach ? <CoachPlanBanner plan={ctx.coach} active={active} overLimitDaysLeft={overLimitDaysLeft} iosApp={iosApp} /> : null} upgrade={freePlan && !iosApp ? <SidebarUpgrade next={nextTier} /> : undefined}>
      {children}
    </KocShell>
  );
}
