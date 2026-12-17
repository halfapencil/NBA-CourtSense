import type { Injury } from "@/lib/injuries"
import Card from "./Card"

const COLORS: Record<string, string> = {
    Out: "bg-red-600", Doubtful: "bg-red-800", Questionable: "bg-amber-600",
    Probable: "bg-green-700", Available: "bg-green-800",
}

type Side = { name: string; players: Injury[] }

function TeamList({ name, players }: Side) {
    return (
        <div>
            <h3 className="mb-2 font-semibold">{name}</h3>
            {players.length === 0 && <p className="text-sm text-slate-400">No players listed</p>}
            <ul className="divide-y divide-slate-800">
                {players.map((p) => (
                    <li key={p.player_name} className="py-2 text-sm">
                        <div className="flex items-center justify-between gap-2">
                            <span>{p.player_name.split(", ").reverse().join(" ")}</span>
                            <span className={`rounded px-2 py-0.5 text-xs font-bold ${COLORS[p.current_status] ?? "bg-slate-600"}`}>
                                {p.current_status}
                            </span>
                        </div>
                        <p className="text-slate-400">{p.reason}</p>
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default function InjuryReport({ away, home, updatedAt }: { away: Side; home: Side; updatedAt: string | null }) {
    const updated = updatedAt
        ? `Updated ${new Date(updatedAt).toLocaleString("en-US", { timeZone: "America/Toronto" })} ET`
        : undefined

    return (
        <Card title="Injury report" note={updated}>
            <div className="grid gap-4 sm:grid-cols-2">
                <TeamList {...away} />
                <TeamList {...home} />
            </div>
        </Card>
    )
}
