'use client'
import { useMemo, useState } from 'react'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts'
import type { PlayerGame } from '@/lib/playerStats'

const STAT_OPTIONS = [
    { key: 'pts', label: 'Points' },
    { key: 'reb', label: 'Rebounds' },
    { key: 'ast', label: 'Assists' },
    { key: 'stl', label: 'Steals' },
    { key: 'blk', label: 'Blocks' },
    { key: 'tov', label: 'Turnovers' },
    { key: 'fg3m', label: '3PT Made' },
    { key: 'pra', label: 'P+R+A' },
    { key: 'min', label: 'Minutes' },
    { key: 'plus_minus', label: '+/-' },
] as const

const WINDOW_OPTIONS = [3, 5, 7] as const

type StatKey = (typeof STAT_OPTIONS)[number]['key']
type Window = (typeof WINDOW_OPTIONS)[number]

function getValue(g: PlayerGame, key: StatKey) {
    return key === 'pra' ? g.pts + g.reb + g.ast : g[key]
}

const selectClass =
    'bg-[#1A1F2B] border border-[#2A3040] rounded-md px-3 py-2 text-sm [color-scheme:dark]'

export function PlayerTrendChart({ games, color = '#5FA777' }: { games: PlayerGame[]; color?: string }) {
    const [stat, setStat] = useState<StatKey>('pts')
    const [windowSize, setWindowSize] = useState<Window>(5)

    const data = useMemo(() => {
        const values = games.map((g) => getValue(g, stat))
        return games.map((g, i) => {
            // null until we have a full window, so the line starts at game N
            const slice = i + 1 >= windowSize ? values.slice(i + 1 - windowSize, i + 1) : null
            return {
                game: i + 1,
                date: g.game_date,
                opponent: g.opponent,
                value: values[i],
                rolling: slice ? slice.reduce((s, v) => s + v, 0) / windowSize : null,
            }
        })
    }, [games, stat, windowSize])

    const avg = data.length ? data.reduce((s, d) => s + d.value, 0) / data.length : 0
    const statLabel = STAT_OPTIONS.find((o) => o.key === stat)!.label
    const rollingLabel = `${windowSize}-game avg`

    return (
        <div className="bg-[#1A1F2B] border border-[#2A3040] rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-xs text-[#8B93A6] uppercase tracking-wide">Game-by-game trend</h3>
                <div className="flex gap-3">
                    <select value={stat} onChange={(e) => setStat(e.target.value as StatKey)} className={selectClass}>
                        {STAT_OPTIONS.map((o) => (
                            <option key={o.key} value={o.key} className="bg-[#1A1F2B] text-white">{o.label}</option>
                        ))}
                    </select>
                    <select
                        value={windowSize}
                        onChange={(e) => setWindowSize(Number(e.target.value) as Window)}
                        className={selectClass}
                    >
                        {WINDOW_OPTIONS.map((w) => (
                            <option key={w} value={w} className="bg-[#1A1F2B] text-white">Last {w} games</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 20 }}>                        <CartesianGrid stroke="#2A3040" strokeDasharray="3 3" />
                        <XAxis dataKey="game" stroke="#8B93A6" tick={{ fontSize: 12 }} label="Games" />
                        <YAxis
                            stroke="#8B93A6"
                            tick={{ fontSize: 12 }}
                            width={56}
                            label={{
                                value: statLabel,
                                angle: 0,
                                position: 'insideLeft',
                                offset: 4,
                                style: { textAnchor: 'middle', fill: '#8B93A6', fontSize: 12 },
                            }}
                        />                        <Tooltip
                            contentStyle={{ background: '#232A3A', border: '1px solid #2A3040', borderRadius: 6 }}
                            labelStyle={{ color: '#C5CAD6' }}
                            labelFormatter={(_, p) => {
                                const d = p?.[0]?.payload
                                return d ? `${d.date}${d.opponent ? ` vs ${d.opponent}` : ''}` : ''
                            }}
                            formatter={(v, name) => [typeof v === 'number' ? v.toFixed(1) : v, name]}
                        />
                        <Legend wrapperStyle={{ fontSize: 12, color: '#8B93A6' }} />
                        <ReferenceLine y={avg} stroke="#4A5470" strokeDasharray="4 4" />
                        {stat === 'plus_minus' && <ReferenceLine y={0} stroke="#2A3040" />}

                        {/* raw per-game values: muted so the trend line stands out */}
                        <Line
                            type="monotone"
                            dataKey="value"
                            name={statLabel}
                            stroke={color}
                            strokeOpacity={0.5}
                            strokeWidth={1.5}
                            dot={{ r: 3 }}
                            activeDot={{ r: 5 }}
                        />
                        {/* rolling average */}
                        <Line
                            type="monotone"
                            dataKey="rolling"
                            name={rollingLabel}
                            stroke="#F5B942"
                            strokeWidth={2.5}
                            dot={false}
                            activeDot={{ r: 5 }}
                            connectNulls={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}