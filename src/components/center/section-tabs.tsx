import { Tabs } from "@/components/center/center-ui";
import { moduleEnabled } from "@/lib/center/modules";
import type { CenterContext } from "@/server/center/context";

// Menüde tek başlık altında toplanan yakın bölümler sayfanın üstünde sekme olarak görünür.
type Group = "ogrenciler" | "kocluk" | "iletisim" | "tercih" | "program" | "yoklama";

type Tab = { key: string; label: string; href: string };

function tabsFor(ctx: CenterContext, group: Group): Tab[] {
  switch (group) {
    case "ogrenciler":
      return [
        { key: "ogrenciler", label: "Öğrenci listesi", href: "/kurum/ogrenciler" },
        { key: "siniflar", label: "Sınıflar ve gruplar", href: "/kurum/siniflar" },
      ];
    case "kocluk":
      return [
        ...(ctx.can("coaching.manage") && moduleEnabled(ctx.center, "kocluk") ? [{ key: "kocluk", label: "Koç görüşmeleri", href: "/kurum/kocluk" }] : []),
        ...(ctx.can("resources.manage") && moduleEnabled(ctx.center, "kaynaklar") ? [{ key: "kaynaklar", label: "Kaynaklar ve kitaplar", href: "/kurum/kaynaklar" }] : []),
      ];
    case "tercih":
      return [
        ...(moduleEnabled(ctx.center, "lgs-tercih") ? [{ key: "lgs", label: "LGS", href: "/kurum/lgs-tercih" }] : []),
        ...(moduleEnabled(ctx.center, "yks-tercih") ? [{ key: "yks", label: "YKS", href: "/kurum/yks-tercih" }] : []),
      ];
    case "program":
      return [
        { key: "program", label: "Haftalık program", href: "/kurum/program" },
        { key: "derslikler", label: "Derslikler", href: "/kurum/derslikler" },
      ];
    case "yoklama":
      return [
        ...(ctx.can("attendance.take") ? [{ key: "yoklama", label: "Sınıf yoklaması", href: "/kurum/yoklama" }] : []),
        ...(moduleEnabled(ctx.center, "sinif-defteri") ? [{ key: "sinif-defteri", label: "Sınıf defteri", href: "/kurum/sinif-defteri" }] : []),
      ];
    default:
      return [
        { key: "duyurular", label: "Duyurular", href: "/kurum/duyurular" },
        { key: "mesajlar", label: "Gönderilen mesajlar", href: "/kurum/mesajlar" },
      ];
  }
}

export function SectionTabs({ ctx, group, active }: { ctx: CenterContext; group: Group; active: string }) {
  const tabs = tabsFor(ctx, group);
  if (tabs.length < 2) return null;
  return <Tabs tabs={tabs} active={active} />;
}
