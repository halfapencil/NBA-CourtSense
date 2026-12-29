import Link from "next/link";
import { notFound } from "next/navigation";
import { sql, requireAdmin } from "@/lib/admin";
import Editor, { type Teams } from "./Editor";

export const dynamic = "force-dynamic";

export default async function Report({ params }: { params: Promise<{ gameId: string }> }) {
  await requireAdmin();
  const { gameId } = await params;
  const [row] = await sql`
    select away_team, home_team, game_date::text as date, payload, report, final_report, status
    from matchup_reports where game_id::text = ${gameId}`;
  if (!row) notFound();

  const order: string[] = [row.away_team, row.home_team];
  const saved: Teams = row.final_report?.teams ?? {};
  const initial: Teams = Object.fromEntries(
    order.map((t) => [t, saved[t] ?? { summary: "", blocks: [] }])
  );

  return (
    <main className="mx-auto max-w-7xl p-6">
      <Link href="/admin/reports" className="underline">All games</Link>
      <h1 className="mt-2 text-2xl font-semibold">{row.away_team} at {row.home_team}, {row.date}</h1>
      <p className="text-sm opacity-75">Stats as of {row.payload.as_of}</p>
      <Editor gameId={gameId} order={order} initial={initial} initialStatus={row.status}
        payload={row.payload} report={row.report} />
    </main>
  );
}
