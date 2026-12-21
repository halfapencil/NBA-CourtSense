type PlayerRow = {
    player_id: number
    player_name: string
    team: string
    position: string | null
    comment: string | null
    min: number | null
    pts: number | null
    reb: number | null
    oreb: number | null
    dreb: number | null
    ast: number | null
    stl: number | null
    blk: number | null
    tov: number | null
    fgm: number | null
    fga: number | null
    fg3m: number | null
    fg3a: number | null
    ftm: number | null
    fta: number | null
    plus_minus: number | null
}
type NumKey = Exclude<keyof PlayerRow, 'player_id' | 'player_name' | 'team' | 'position' | 'comment'>

function TeamTable({ team, players }: { team: string; players: PlayerRow[] }) {
    const sorted = [...players].sort((a, b) => {
        const aStarter = a.position ? 0 : 1
        const bStarter = b.position ? 0 : 1
        if (aStarter !== bStarter) return aStarter - bStarter
        return (b.pts ?? 0) - (a.pts ?? 0)
    })

    const active = sorted.filter((p) => p.min !== null)
    const inactive = sorted.filter((p) => p.min === null)

    const sum = (key: NumKey) => active.reduce((total, p) => total + (p[key] ?? 0), 0)
    const pct = (made: number, att: number) => (att ? `${((made / att) * 100).toFixed(1)}%` : '-')

    const t = {
        pts: sum('pts'), reb: sum('reb'), dreb: sum('dreb'), oreb: sum('oreb'), ast: sum('ast'),
        stl: sum('stl'), blk: sum('blk'), tov: sum('tov'),
        fgm: sum('fgm'), fga: sum('fga'), fg3m: sum('fg3m'), fg3a: sum('fg3a'),
        ftm: sum('ftm'), fta: sum('fta'),
    }
    return (
        <div className="bg-[#1A1F2B] border border-[#2A3040] rounded-lg p-4">
            <h2 className="text-base font-medium mb-3">{team}</h2>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[54em] border-collapse table-fixed whitespace-nowrap
    text-sm xl:text-[13px] min-[1600px]:text-sm min-[1920px]:text-base min-[2400px]:text-lg">
                    <colgroup>
                        <col className="w-auto" />
                        <col className="w-[3em]" />
                        <col className="w-[3em]" />
                        <col className="w-[3em]" />
                        <col className="w-[3.5em]" />
                        <col className="w-[3.5em]" />
                        <col className="w-[3em]" />
                        <col className="w-[3em]" />
                        <col className="w-[3em]" />
                        <col className="w-[3em]" />
                        <col className="w-[3.75em]" />
                        <col className="w-[3.75em]" />
                        <col className="w-[3.75em]" />
                        <col className="w-[3em]" />
                    </colgroup>
                    <thead>
                        <tr className="text-[#8B93A6] text-left border-b border-[#2A3040]">
                            <th className="py-2 pr-3 font-medium">Player</th>
                            <th className="px-[0.35em] font-medium">MIN</th>
                            <th className="px-[0.35em] font-medium">PTS</th>
                            <th className="px-[0.35em] font-medium">REB</th>
                            <th className="px-[0.35em] font-medium">OREB</th>
                            <th className="px-[0.35em] font-medium">DREB</th>
                            <th className="px-[0.35em] font-medium">AST</th>
                            <th className="px-[0.35em] font-medium">STL</th>
                            <th className="px-[0.35em] font-medium">BLK</th>
                            <th className="px-[0.35em] font-medium">TOV</th>
                            <th className="px-[0.35em] font-medium">FG</th>
                            <th className="px-[0.35em] font-medium">3PT</th>
                            <th className="px-[0.35em] font-medium">FT</th>
                            <th className="px-[0.35em] font-medium">+/-</th>
                        </tr>
                    </thead>
                    <tbody>
                        {active.map((p) => (
                            <tr key={p.player_id} className="border-b border-[#2A3040]/50 hover:bg-[#22283A] transition-colors">
                                <td className="py-1.5 pr-3">
                                    {p.player_name}
                                    {p.position && <span className="text-[#8B93A6] text-xs ml-1">{p.position}</span>}
                                </td>
                                <td className="px-[0.35em]">{p.min?.toFixed(1)}</td>
                                <td className="px-[0.35em]">{p.pts}</td>
                                <td className="px-[0.35em]">{p.reb}</td>
                                <td className="px-[0.35em]">{p.oreb}</td>
                                <td className="px-[0.35em]">{p.dreb}</td>
                                <td className="px-[0.35em]">{p.ast}</td>
                                <td className="px-[0.35em]">{p.stl}</td>
                                <td className="px-[0.35em]">{p.blk}</td>
                                <td className="px-[0.35em]">{p.tov}</td>
                                <td className="px-[0.35em]">{p.fgm}-{p.fga}</td>
                                <td className="px-[0.35em]">{p.fg3m}-{p.fg3a}</td>
                                <td className="px-[0.35em]">{p.ftm}-{p.fta}</td>
                                <td className={`px-[0.35em] ${(p.plus_minus ?? 0) >= 0 ? 'text-[#5FA777]' : 'text-[#C4554D]'}`}>
                                    {p.plus_minus !== null && p.plus_minus >= 0 ? `+${p.plus_minus}` : p.plus_minus}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    {active.length > 0 && (
                        <tfoot>
                            <tr className="border-t border-[#2A3040] font-medium">
                                <td className="py-2 pr-3">Totals</td>
                                <td className="px-[0.35em]"></td>
                                <td className="px-[0.35em]">{t.pts}</td>
                                <td className="px-[0.35em]">{t.reb}</td>
                                <td className="px-[0.35em]">{t.oreb}</td>
                                <td className="px-[0.35em]">{t.dreb}</td>
                                <td className="px-[0.35em]">{t.ast}</td>
                                <td className="px-[0.35em]">{t.stl}</td>
                                <td className="px-[0.35em]">{t.blk}</td>
                                <td className="px-[0.35em]">{t.tov}</td>
                                <td className="px-[0.35em]">{t.fgm}-{t.fga}</td>
                                <td className="px-[0.35em]">{t.fg3m}-{t.fg3a}</td>
                                <td className="px-[0.35em]">{t.ftm}-{t.fta}</td>
                                <td className="px-[0.35em]"></td>
                            </tr>
                            <tr className="text-xs text-[#8B93A6]">
                                <td colSpan={10} className="pb-1">Shooting</td>
                                <td className="px-[0.35em] pb-1">{pct(t.fgm, t.fga)}</td>
                                <td className="px-[0.35em] pb-1">{pct(t.fg3m, t.fg3a)}</td>
                                <td className="px-[0.35em] pb-1">{pct(t.ftm, t.fta)}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>

            {inactive.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[#2A3040] text-xs text-[#8B93A6] space-y-1">
                    {inactive.map((p) => (
                        <div key={p.player_id}>
                            {p.player_name} — {p.comment || 'Did not play'}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default function BoxScore({
    homeTeam,
    awayTeam,
    players,
}: {
    homeTeam: string
    awayTeam: string
    players: PlayerRow[]
}) {
    const homePlayers = players.filter((p) => p.team === homeTeam)
    const awayPlayers = players.filter((p) => p.team === awayTeam)
    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <TeamTable team={awayTeam} players={awayPlayers} />
            <TeamTable team={homeTeam} players={homePlayers} />
        </div>
    )
}