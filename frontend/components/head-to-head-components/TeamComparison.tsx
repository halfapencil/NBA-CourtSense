import { useState } from "react"
import type { TeamSplits } from "@/lib/teamStats"
import Card from "./Card"

type Summary = TeamSplits["season"]

const stat = (s: object, col: string) => (s as Record<string, number>)[col] ?? 0
const avg = (col: string) => (t: Summary) => stat(t.averages, col)
const pct = (made: string, att: string) => (t: Summary) =>
    stat(t.averages, att) ? (stat(t.averages, made) / stat(t.averages, att)) * 100 : 0

const ROWS: { label: string; get: (t: Summary) => number; suffix?: string }[] = [
    { label: "Points per game", get: avg("pts") },
    { label: "Opp. points per game", get: (t) => stat(t.oppAverages, "pts") },
    { label: "Field goal %", get: pct("fgm", "fga"), suffix: "%" },
    { label: "3-point %", get: pct("fg3m", "fg3a"), suffix: "%" },
    { label: "Free throw %", get: pct("ftm", "fta"), suffix: "%" },
    { label: "Rebounds per game", get: avg("reb") },
    { label: "Assists per game", get: avg("ast") },
    { label: "Turnovers per game", get: avg("tov") },
]

const RANGES = [
    ["season", "Season"],
    ["last10", "Last 10"],
    ["last5", "Last 5"],
] as const

export default function TeamComparison({ away, home }: { away: TeamSplits; home: TeamSplits }) {
    const [range, setRange] = useState<(typeof RANGES)[number][0]>("season")
    const a = away[range]
    const h = home[range]

    return (
        <Card title="Team comparison">
            <div className="mb-4 flex gap-1">
                {RANGES.map(([key, label]) => (
                    <button key={key} onClick={() => setRange(key)} aria-pressed={range === key}
                        className={`rounded-lg px-4 py-1.5 text-sm ${range === key ? "bg-blue-700" : "bg-slate-800"}`}>
                        {label}
                    </button>
                ))}
            </div>
            {ROWS.map(({ label, get, suffix = "" }) => {
                const x = get(a)
                const y = get(h)
                const share = x + y ? (x / (x + y)) * 100 : 50
                return (
                    <div key={label} className="mb-3">
                        <div className="mb-1 flex items-center justify-between text-sm tabular-nums">
                            <span className={`rounded-md px-2 py-0.5 ${x > y ? "bg-blue-500 text-base font-extrabold text-slate-950" : "text-slate-500"
                                }`}>
                                {x.toFixed(1)}{suffix}
                            </span>
                            <span className="text-slate-400">{label}</span>
                            <span className={`rounded-md px-2 py-0.5 ${y > x ? "bg-orange-400 text-base font-extrabold text-slate-950" : "text-slate-500"
                                }`}>
                                {y.toFixed(1)}{suffix}
                            </span>
                        </div>
                        {/* 100% stacked bar: blue is away, orange is home */}
                        <div className="flex h-3 overflow-hidden rounded-full bg-orange-400">
                            <div className="border-r-2 border-background bg-blue-500" style={{ width: `${share}%` }} />
                        </div>
                    </div>
                )
            })}
            <p className="text-sm text-slate-400">
                <span className="text-blue-400">● {a.team}</span>{" "}
                <span className="ml-3 text-orange-300">● {h.team}</span>
            </p>
        </Card>
    )
}