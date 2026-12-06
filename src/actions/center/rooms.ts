"use server";

import { refresh } from "next/cache";
import { success, type ActionState } from "@/lib/action-state";
import { centerAction, centerAudit } from "@/server/center/context";
import { guard, int, opt, requiredText, str } from "@/server/center/form";
import { deleteRoom, roomOverview, saveRoom } from "@/server/center/rooms";

// Derslikler.

export async function saveRoomAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await centerAction("groups.manage", { section: "derslikler" });
  if (!auth.ok) return auth.state;
  return guard(async () => {
    const roomId = opt(formData, "roomId");
    const capacity = int(formData, "capacity", 0, 0, 1000);
    const room = await saveRoom(auth.ctx, roomId, {
      name: requiredText(formData, "name", "Derslik adı", 1, 40),
      capacity: capacity || null,
      note: opt(formData, "note", 200),
    });
    await centerAudit(auth.ctx, roomId ? "room.update" : "room.create", "CenterRoom", room.id);
    refresh();
    return success(roomId ? "Derslik güncellendi." : "Derslik eklendi.");
  });
}

export async function deleteRoomAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await centerAction("groups.manage", { section: "derslikler" });
  if (!auth.ok) return auth.state;
  return guard(async () => {
    const roomId = str(formData, "roomId");
    await deleteRoom(auth.ctx, roomId);
    await centerAudit(auth.ctx, "room.delete", "CenterRoom", roomId);
    refresh();
    return success("Derslik silindi (programdaki ders saatleri değişmez).");
  });
}

/** Programda adı geçen ama kayıtlı olmayan derslikleri kaydeder (tek ad ya da hepsi). */
export async function registerRoomsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await centerAction("groups.manage", { section: "derslikler" });
  if (!auth.ok) return auth.state;
  return guard(async () => {
    const only = opt(formData, "name", 40);
    const { rooms } = await roomOverview(auth.ctx.center.id);
    const names = rooms.filter((r) => !r.id && (!only || r.name === only)).map((r) => r.name);
    for (const name of names) {
      const room = await saveRoom(auth.ctx, null, { name, capacity: null, note: null });
      await centerAudit(auth.ctx, "room.create", "CenterRoom", room.id);
    }
    refresh();
    return success(names.length === 1 ? `${names[0]} kaydedildi; kapasitesini yazabilirsiniz.` : `${names.length} derslik kaydedildi.`);
  });
}
