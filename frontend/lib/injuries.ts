import { supabase } from "./supabase";

export type Injury = {
    game_date: string;
    team: string;
    player_name: string;
    current_status: string;
    reason: string | null;
    updated_at: string;
};

// The report uses full team names, the URL uses codes
export const TEAM_NAMES: Record<string, string> = {
    ATL: "Atlanta Hawks", BOS: "Boston Celtics", BKN: "Brooklyn Nets",
    CHA: "Charlotte Hornets", CHI: "Chicago Bulls", CLE: "Cleveland Cavaliers",
    DAL: "Dallas Mavericks", DEN: "Denver Nuggets", DET: "Detroit Pistons",
    GSW: "Golden State Warriors", HOU: "Houston Rockets", IND: "Indiana Pacers",
    LAC: "LA Clippers", LAL: "Los Angeles Lakers", MEM: "Memphis Grizzlies",
    MIA: "Miami Heat", MIL: "Milwaukee Bucks", MIN: "Minnesota Timberwolves",
    NOP: "New Orleans Pelicans", NYK: "New York Knicks", OKC: "Oklahoma City Thunder",
    ORL: "Orlando Magic", PHI: "Philadelphia 76ers", PHX: "Phoenix Suns",
    POR: "Portland Trail Blazers", SAC: "Sacramento Kings", SAS: "San Antonio Spurs",
    TOR: "Toronto Raptors", UTA: "Utah Jazz", WAS: "Washington Wizards",
};

export async function getMatchupInjuries(away: string, home: string) {
    const { data, error } = await supabase
        .from("injuries")
        .select("game_date, team, player_name, current_status, reason, updated_at")
        .eq("matchup", `${away}@${home}`);

    if (error) throw new Error(`Failed to load injuries: ${error.message}`);

    const rows = (data ?? []) as Injury[];

    // The report can cover two days, so keep only the earliest game
    const time = (r: Injury) => new Date(r.game_date).getTime();
    const earliest = Math.min(...rows.map(time));
    const game = rows.filter((r) => time(r) === earliest);

    return {
        away: game.filter((r) => r.team === TEAM_NAMES[away]),
        home: game.filter((r) => r.team === TEAM_NAMES[home]),
        updatedAt: game[0]?.updated_at ?? null,
    };
}