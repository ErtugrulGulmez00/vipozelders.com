import { CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { moduleEnabled } from "@/lib/center/modules";
import type { CenterContext } from "@/server/center/context";
import { db } from "@/server/db";

// Yeni kurumun ilk kurulumu: Özet'in üstünde adım listesi; hepsi tamamlanınca kendiliğinden kaybolur.
// Yalnızca kurum sahibi ve müdür görür (personel ve ayar yetkisi olan).

type Step = { done: boolean; title: string; hint: string; href: string; cta: string };

export async function SetupChecklist({ ctx }: { ctx: CenterContext }) {
  if (ctx.center.kind === "COACH" || !ctx.can("staff.manage")) return null;
  const centerId = ctx.center.id;
  const dershane = ctx.center.kind === "DERSHANE";
  const [students, staff, groups, rooms, slots, etuds, guardians] = await Promise.all([
    db.centerStudent.count({ where: { centerId } }),
    db.centerMember.count({ where: { centerId, isActive: true } }),
    db.centerGroup.count({ where: { centerId } }),
    dershane ? db.centerRoom.count({ where: { centerId } }) : Promise.resolve(0),
    dershane ? db.centerScheduleSlot.count({ where: { centerId } }) : Promise.resolve(0),
    !dershane && moduleEnabled(ctx.center, "etutler") ? db.centerEtud.count({ where: { centerId } }) : Promise.resolve(0),
    db.centerGuardian.count({ where: { centerId } }),
  ]);
  const steps: Step[] = [
    { done: students > 0, title: "Öğrencileri ekleyin", hint: "Tek tek ya da Excel'den toplu aktarın.", href: students > 0 ? "/kurum/ogrenciler" : "/kurum/ogrenciler/yeni", cta: "Öğrenci ekle" },
    { done: guardians > 0, title: "Veli bilgilerini girin", hint: "Devamsızlık, duyuru ve ödeme bildirimleri veliye gider.", href: "/kurum/ogrenciler", cta: "Öğrencilere git" },
    { done: staff > 1, title: "Öğretmenleri ekleyin", hint: "Her öğretmen kendi kullanıcı adıyla girer, yalnızca yetkili olduğu bölümleri görür.", href: "/kurum/personel", cta: "Personel ekle" },
    ...(dershane
      ? [
          { done: groups > 0, title: "Sınıfları açın", hint: "Örn: 8-A LGS, 12 Sayısal; öğrencileri sınıflara yerleştirin.", href: "/kurum/siniflar", cta: "Sınıf aç" },
          { done: rooms > 0, title: "Derslikleri tanımlayın", hint: "Programda derslik listeden seçilir; çakışma ve kapasite uyarısı verilir.", href: "/kurum/derslikler", cta: "Derslik ekle" },
          { done: slots > 0, title: "Haftalık ders programını girin", hint: "Yoklama listeleri programdan her gün otomatik hazırlanır.", href: "/kurum/program", cta: "Programa git" },
        ]
      : moduleEnabled(ctx.center, "etutler")
        ? [{ done: etuds > 0, title: "İlk etüdü planlayın", hint: "Etüt yoklaması ve gelmeyenin velisine bildirim buradan çalışır.", href: "/kurum/etutler/yeni", cta: "Etüt planla" }]
        : []),
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const next = steps.find((s) => !s.done);
  return (
    <section className="mb-6 rounded-2xl border border-brand-200 bg-white p-5" aria-label="Kurulum adımları">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-slate-900">Paneli kurun</h2>
        <p className="text-sm text-slate-500">
          {doneCount} / {steps.length} adım tamam
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.round((doneCount / steps.length) * 100)}%` }} />
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map((s) => (
          <li key={s.title} className={`flex gap-3 rounded-xl border p-3 ${s === next ? "border-brand-300 bg-brand-50/50" : "border-slate-100"}`}>
            {s.done ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-label="Tamam" /> : <Circle className="mt-0.5 size-5 shrink-0 text-slate-300" aria-label="Yapılmadı" />}
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold ${s.done ? "text-slate-400 line-through" : "text-slate-900"}`}>{s.title}</p>
              {s.done ? null : (
                <>
                  <p className="mt-0.5 text-xs text-slate-500">{s.hint}</p>
                  <Link href={s.href} className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline">
                    {s.cta} →
                  </Link>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
