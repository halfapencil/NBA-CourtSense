"use client";
import { useEffect, useState, useTransition } from "react";
import { saveReport } from "./actions";

export type Block = { player_id: number | null; name: string; text: string };
export type Teams = Record<string, { summary: string; blocks: Block[] }>;

const SECTIONS: [string, string][] = [
  ["hot_streaks", "Trending up"], ["cold_stretches", "Trending down"],
  ["consistent", "Consistent"], ["role_changes", "Role change"],
];
const field = "w-full rounded border bg-transparent p-2";
const line = (s: any) => `${s?.pts ?? "–"} / ${s?.reb ?? "–"} / ${s?.ast ?? "–"} / ${s?.min ?? "–"}`;

function Reference({ p, injury, notes }: { p: any; injury: any; notes: string[] }) {
  return (
    <div className="space-y-1 text-sm tabular-nums opacity-80">
      {injury && <p>Injury: {injury.status}, {injury.reason}</p>}
      {p && <>
        <p>Season {line(p.season)}</p>
        <p>Last 5 {line(p.last_5)} (pts / reb / ast / min)</p>
        <p>Recent points: {p.recent_pts_game_log?.join(", ")}</p>
        {p.usage_shifts?.map((u: any) => (
          <p key={u.with_out}>Without {u.with_out} ({u.games_without} games): min {u.delta.min}, FGA {u.delta.fga}, pts {u.delta.pts}</p>
        ))}
      </>}
      {notes.map((n) => <p key={n}>{n}</p>)}
    </div>
  );
}

export default function Editor({ gameId, order, initial, initialStatus, payload, report }: {
  gameId: string; order: string[]; initial: Teams; initialStatus: string; payload: any; report: any;
}) {
  const [teams, setTeams] = useState(initial);
  const [message, setMessage] = useState(initialStatus === "published" ? "Published." : "Draft.");
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();

  // Warn before closing the tab with unsaved writing
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (t: string, patch: Partial<Teams[string]>) => {
    setTeams((all) => ({ ...all, [t]: { ...all[t], ...patch } }));
    setDirty(true);
  };

  const save = (status: "draft" | "published") =>
    start(async () => {
      try {
        await saveReport(gameId, teams, status);
        setDirty(false);
        setMessage(status === "published" ? "Published." : "Saved, not published.");
      } catch {
        setMessage("Save failed. Your text is still here, so try again.");
      }
    });

  const notesFor = (name: string) => [
    ...new Set<string>(
      SECTIONS.flatMap(([key, title]) =>
        (report[key] ?? [])
          .filter((n: any) => n.player_name === name)
          .map((n: any) => `${title}: ${n.text}`))
    ),
  ];

  return (
    <>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        {order.map((t) => {
          const data = payload.teams[t] ?? { players: [], injuries: [] };
          const { summary, blocks } = teams[t];
          const used = new Set(blocks.map((b) => b.name));
          const options: Block[] = [
            ...data.players.map((p: any) => ({ player_id: p.player_id, name: p.name, text: "" })),
            ...data.injuries.map((i: any) => ({ player_id: null, name: i.player_name, text: "" })),
          ].filter((o) => !used.has(o.name));
          const flagged = options.filter((o) => notesFor(o.name).length);
          const add = (name: string) => {
            const block = options.find((o) => o.name === name);
            if (block) change(t, { blocks: [...blocks, block] });
          };

          return (
            <section key={t} className="space-y-4">
              <h2 className="text-xl font-semibold">{t}</h2>
              <label className="block font-medium">
                Team summary
                <textarea rows={4} value={summary} className={`${field} mt-1 font-normal`}
                  onChange={(e) => change(t, { summary: e.target.value })} />
              </label>

              <ul className="text-sm">
                {data.injuries.map((i: any) => <li key={i.player_name}>{i.player_name}: {i.status}, {i.reason}</li>)}
              </ul>

              {blocks.map((b, n) => (
                <article key={b.name} className="space-y-2 rounded border p-3">
                  <div className="flex justify-between gap-3">
                    <h3 className="font-semibold">{b.name}</h3>
                    <button type="button" className="underline" onClick={() => {
                      if (!b.text.trim() || window.confirm(`Remove your notes on ${b.name}?`))
                        change(t, { blocks: blocks.filter((_, i) => i !== n) });
                    }}>Remove</button>
                  </div>
                  <textarea rows={4} value={b.text} aria-label={`Your notes on ${b.name}`} className={field}
                    onChange={(e) => change(t, { blocks: blocks.map((x, i) => i === n ? { ...x, text: e.target.value } : x) })} />
                  <details>
                    <summary>Stats and model notes</summary>
                    <Reference notes={notesFor(b.name)}
                      p={data.players.find((p: any) => p.name === b.name)}
                      injury={data.injuries.find((i: any) => i.player_name === b.name)} />
                  </details>
                </article>
              ))}

              <select value="" aria-label={`Add a ${t} player`} className={field} onChange={(e) => add(e.target.value)}>
                <option value="">Add a player block</option>
                {options.map((o) => <option key={o.name}>{o.name}</option>)}
              </select>

              {flagged.length > 0 && (
                <div className="text-sm">
                  <p className="font-medium">Flagged by the model</p>
                  {flagged.map((o) => (
                    <details key={o.name} className="border-b py-1">
                      <summary>{o.name}</summary>
                      <Reference notes={notesFor(o.name)} injury={null}
                        p={data.players.find((p: any) => p.name === o.name)} />
                      <button type="button" className="underline" onClick={() => add(o.name)}>Add block</button>
                    </details>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="sticky bottom-0 mt-6 flex items-center gap-3 border-t py-3"
        style={{ background: "var(--background, Canvas)" }}>
        <button disabled={pending} onClick={() => save("published")} className="rounded border px-4 py-2 font-semibold">Publish</button>
        <button disabled={pending} onClick={() => save("draft")} className="rounded border px-4 py-2">Save without publishing</button>
        <p role="status">{pending ? "Saving…" : dirty ? "Unsaved changes." : message}</p>
      </div>
    </>
  );
}
