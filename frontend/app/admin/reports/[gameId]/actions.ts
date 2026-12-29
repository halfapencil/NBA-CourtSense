"use server";
import { revalidatePath } from "next/cache";
import { sql, requireAdmin } from "@/lib/admin";
import type { Teams } from "./Editor";

export async function saveReport(gameId: string, teams: Teams, status: "draft" | "published") {
  await requireAdmin();
  if (status !== "draft" && status !== "published") throw new Error("Bad status");

  // Keep only the fields we expect, and drop empty blocks when publishing
  const clean = Object.fromEntries(
    Object.entries(teams).map(([abbr, t]) => [abbr, {
      summary: String(t.summary),
      blocks: t.blocks
        .filter((b) => status === "draft" || b.text.trim())
        .map((b) => ({ player_id: b.player_id, name: String(b.name), text: String(b.text) })),
    }])
  );

  const rows = await sql`
    update matchup_reports
    set final_report = ${sql.json({ teams: clean } as any)}, status = ${status}, reviewed_at = now()
    where game_id::text = ${gameId}
    returning game_id`;
  if (rows.length === 0) throw new Error("Report not found");
  revalidatePath("/admin/reports");
}
