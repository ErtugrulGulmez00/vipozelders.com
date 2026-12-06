import type { Metadata } from "next";
import { connection } from "next/server";
import { SectionTabs } from "@/components/center/section-tabs";
import { PlacementRobot } from "@/components/placement/robot";
import { requireCenter, requireCenterModule } from "@/server/center/context";

export const metadata: Metadata = { title: "YKS tercih robotu" };

export default async function KurumYKSRobotPage({ searchParams }: PageProps<"/kurum/yks-tercih">) {
  await connection();
  await requireCenterModule("yks-tercih");
  const ctx = await requireCenter("students.view");
  return (
    <>
      <SectionTabs ctx={ctx} group="tercih" active="yks" />
      <PlacementRobot exam="YKS" centerId={ctx.center.id} sp={await searchParams} basePath="/kurum/yks-tercih" />
    </>
  );
}
