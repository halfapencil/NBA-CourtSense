// Paste these into lib/teamStats.ts (they use functions already in that file)

export async function getTeamSplits(team: string, season: string) {
    const log = buildGameLog(team, await fetchTeamGames(team, season))
    const full = summarizeLog(team, log)
    if (!full) return null

    return {
        season: full,
        last10: summarizeLog(team, log.slice(-10))!,
        last5: summarizeLog(team, log.slice(-5))!,
        recent: log.slice(-5).map((r) => ({
            date: r.game_date,
            win: Boolean(r.win),
            margin: (r.pts ?? 0) - (r.opp_pts ?? 0),
        })),
    }
}

export type TeamSplits = NonNullable<Awaited<ReturnType<typeof getTeamSplits>>>
