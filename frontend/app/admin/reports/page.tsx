import Link from "next/link";
import { sql, requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

type Game = {
  id: string;
  date: string;
  away_team: string;
  home_team: string;
  status: string;
  newer: boolean;
};

export default async function Reports() {
  await requireAdmin();
  const games = await sql<Game[]>`
    select game_id::text as id, game_date::text as date, away_team, home_team, status,
           coalesce(generated_at > reviewed_at, false) as newer
    from matchup_reports
    order by game_date desc, game_id
    limit 40`;

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Scouting reports</h1>
      {games.length === 0 && <p>No reports yet. Run the pipeline to create drafts.</p>}
      <ul className="divide-y">
        {games.map((g) => (
          <li key={g.id}>
            <Link href={`/admin/reports/${g.id}`} className="flex justify-between gap-4 py-3 hover:underline">
              <span>{g.date}: {g.away_team} at {g.home_team}</span>
              <span>{g.newer ? "New draft to review" : g.status === "published" ? "Published" : "Draft"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
