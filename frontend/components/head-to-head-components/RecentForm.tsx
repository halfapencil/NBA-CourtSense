import type { TeamSplits } from "@/lib/teamStats"
import Card from "./Card"

function Form({ code, games }: { code: string; games: TeamSplits["recent"] }) {
    const wins = games.filter((g) => g.win).length
    const margin = games.reduce((sum, g) => sum + g.margin, 0) / (games.length || 1)

    return (
        <div className="flex items-center justify-between gap-3 py-3">
            <div>
                <p className="font-bold">{code} {wins}-{games.length - wins}</p>
                <p className="text-sm text-slate-400">{margin > 0 ? "+" : ""}{margin.toFixed(1)} avg margin</p>
            </div>
            <div className="flex gap-1">
                {games.map((g) => (
                    <div key={g.date} title={g.date} className="flex w-8 flex-col items-center">
                        <span className={`flex h-8 w-8 items-center justify-center rounded text-sm font-bold text-white ${g.win ? "bg-green-700" : "bg-red-700"}`}>
                            {g.win ? "W" : "L"}
                        </span>
                        <span className="mt-1 text-xs tabular-nums text-gray-400">
                            {g.margin > 0 ? "+" : ""}{g.margin}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

type Side = { code: string; games: TeamSplits["recent"] }

export default function RecentForm({ away, home }: { away: Side; home: Side }) {
    return (
        <Card title="Recent form" note="Last 5 games, oldest first">
            <Form {...away} />
            <Form {...home} />
        </Card>
    )
}
