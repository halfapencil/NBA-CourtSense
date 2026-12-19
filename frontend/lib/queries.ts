import { supabase } from "./supabase"

export type CompletedGames = {
    game_date: string
    home_team: string
    away_team: string
    home_win_prob: number
    actual_home_win: number
}

type Matchup = { date: string; home: string; away: string }

// Date math in UTC so the result never shifts across a DST change or timezone
function shiftDate(date: string, deltaDays: number): string {
    const d = new Date(date)
    d.setUTCDate(d.getUTCDate() + deltaDays)
    return d.toISOString().slice(0, 10)
}

// Returns completed predictions grouped by date, newest first, for `days`
// calendar days ending on (and including) startDate.
export async function getRecentGamesByDate(startDate: string, gameDays = 5) {
    const to = shiftDate(startDate, 0)
    const windowStart = shiftDate(startDate, -(gameDays * 3)) // wide window so empty days get skipped

    const predRes = await supabase
        .from('predictions')
        .select('game_date, home_team, away_team, home_win_prob, actual_home_win')
        .not('actual_home_win', 'is', null)
        .lte('game_date', to)
        .gte('game_date', windowStart)
        .order('game_date', { ascending: false })

    if (predRes.error) {
        console.error("Error getting completed games", predRes.error)
        return []
    }

    // Keep only the most recent N dates that have games
    const dates: string[] = []
    for (const g of predRes.data ?? []) {
        if (!dates.includes(g.game_date)) dates.push(g.game_date)
        if (dates.length === gameDays) break
    }
    if (dates.length === 0) return []
    const oldest = dates[dates.length - 1]

    const scoreRes = await supabase
        .from('games')
        .select('game_date, home_team, away_team, home_pts, away_pts')
        .lte('game_date', to)
        .gte('game_date', oldest)

    if (scoreRes.error) {
        console.error("Error getting game scores", scoreRes.error)
    }

    const scores = new Map<string, { home_pts: number | null; away_pts: number | null }>()
    for (const g of scoreRes.data ?? []) {
        scores.set(`${g.game_date}-${g.away_team}-${g.home_team}`, {
            home_pts: g.home_pts,
            away_pts: g.away_pts,
        })
    }

    const byDate = new Map<string, CompletedGames[]>()
    for (const game of predRes.data ?? []) {
        if (!dates.includes(game.game_date)) continue
        const s = scores.get(`${game.game_date}-${game.away_team}-${game.home_team}`)
        const row = { ...game, home_pts: s?.home_pts ?? null, away_pts: s?.away_pts ?? null }
        if (!byDate.has(game.game_date)) byDate.set(game.game_date, [])
        byDate.get(game.game_date)!.push(row)
    }
    return Array.from(byDate.entries())
}

// One row from `table` for a given date, home team and away team
async function findByMatchup(table: 'games' | 'predictions', { date, home, away }: Matchup) {
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('game_date', date)
        .eq('home_team', home)
        .eq('away_team', away)
        .maybeSingle()
    if (error) {
        console.error(`findByMatchup(${table})`, error)
        return null
    }
    return data
}

// Given date, home team and away team, returns the game row from games table
export function getGame({ date, away, home }: Matchup) {
    return findByMatchup('games', { date, home, away })
}

// Given home team, away team and date, returns the model's prediction row
export function getGamePredictions(home: string, away: string, date: string) {
    return findByMatchup('predictions', { date, home, away })
}

// Given gameId, returns the box score, highest scorers first
export async function getPlayerBoxScore(gameId: string) {
    const { data, error } = await supabase
        .from('player_games')
        .select("*")
        .eq('game_id', gameId)
        .order('pts', { ascending: false, nullsFirst: false })

    if (error) {
        console.error(error)
        return []
    }
    return data
}