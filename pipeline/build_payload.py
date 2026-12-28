# Builds the per-matchup payload that is sent to the local LLM.
import math
import statistics
import pandas as pd
import unicodedata
import re
import logging

log = logging.getLogger(__name__)

ROLE_MIN_SEASON_MIN = 20.0  # must be a real rotation player over the season
ROLE_MIN_RECENT_MIN = 15.0  # and still playing real minutes lately
HOT_PTS_DELTA = 6.0  # last-5 pts must exceed season pts by this much
COLD_PTS_DELTA = -6.0  # last-5 pts must fall below season pts by this much
USAGE_MIN_DELTA = 3.0  # minutes increase when a teammate is out
USAGE_FGA_DELTA = 2.0  # or shot attempts increase by this much
MIN_ABSENT_GAMES = 3  # games needed on each side of the comparison
MIN_GAMES = 5
RECENT_GAMES_FOR_MISSES = 10
CONSISTENT_PTS_CV = 0.40  # used by section_allowed in analyze.py
TEAM_ABBR = {
    "Hawks": "ATL",
    "Celtics": "BOS",
    "Nets": "BKN",
    "Hornets": "CHA",
    "Bulls": "CHI",
    "Cavaliers": "CLE",
    "Mavericks": "DAL",
    "Nuggets": "DEN",
    "Pistons": "DET",
    "Warriors": "GSW",
    "Rockets": "HOU",
    "Pacers": "IND",
    "Clippers": "LAC",
    "Lakers": "LAL",
    "Grizzlies": "MEM",
    "Heat": "MIA",
    "Bucks": "MIL",
    "Timberwolves": "MIN",
    "Pelicans": "NOP",
    "Knicks": "NYK",
    "Thunder": "OKC",
    "Magic": "ORL",
    "76ers": "PHI",
    "Suns": "PHX",
    "Trail Blazers": "POR",
    "Kings": "SAC",
    "Spurs": "SAS",
    "Raptors": "TOR",
    "Jazz": "UTA",
    "Wizards": "WAS",
}

ACTIVE_STATUSES = {"out", "doubtful", "questionable"}
NAME_SUFFIXES = {"jr", "sr", "ii", "iii", "iv"}


def _consistency(series: pd.Series) -> dict:
    """Stdev and coefficient of variation for one stat."""
    values = series.astype(float).dropna().tolist()
    if len(values) < 2:
        return {"stdev": None, "cv": None}
    mean = statistics.mean(values)
    stdev = round(statistics.pstdev(values), 1)
    cv = round(stdev / mean, 2) if mean else None
    return {"stdev": _clean(stdev), "cv": _clean(cv)}


def _clean(x):
    """Convert NaN to None so the payload is JSON-safe."""
    if x is None:
        return None
    if isinstance(x, float) and math.isnan(x):
        return None
    return x


def _mean(series: pd.Series, digits: int = 1):
    return _clean(round(series.mean(), digits)) if len(series) else None


def normalize_name(name: str) -> str:
    """'Doncic, Luka' and 'Luka Doncic' both become 'luka doncic'."""
    name = str(name).strip()
    if "," in name:
        last, first = [p.strip() for p in name.split(",", 1)]
        name = f"{first} {last}"
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    name = re.sub(r"[.'\-]", " ", name).lower()
    return " ".join(p for p in name.split() if p not in NAME_SUFFIXES)


def rolling(games: pd.DataFrame, n: int) -> dict:
    recent = games.head(n)
    return {
        "games": len(recent),
        "pts": _mean(recent["pts"]),
        "reb": _mean(recent["reb"]),
        "ast": _mean(recent["ast"]),
        "min": _mean(recent["min"]),
    }


def team_abbr(full_name: str) -> str | None:
    name = str(full_name).strip()
    for nickname, abbr in TEAM_ABBR.items():
        if name.endswith(nickname):
            return abbr
    return None


def _name_index(players_df: pd.DataFrame) -> dict:
    """normalized name -> player_id. Ambiguous names map to None."""
    index = {}
    for pid, name in players_df[["player_id", "player_name"]].itertuples(index=False):
        key, pid = normalize_name(name), int(pid)
        if key in index and index[key] != pid:
            log.warning("Ambiguous player name %r, injuries for it won't match", key)
            index[key] = None
        else:
            index.setdefault(key, pid)
    return index


def usage_shift(games: pd.DataFrame, absent_ids: set, present_ids: set) -> dict | None:
    """Compare a player's output in games the injured teammate missed vs played.

    games: this player's rows
    absent_ids: team games since the injured player's last appearance
    present_ids: team games the injured player appeared in
    """
    without = games[games.game_id.isin(absent_ids)]
    with_ = games[games.game_id.isin(present_ids)]
    if len(without) < MIN_ABSENT_GAMES or len(with_) < MIN_ABSENT_GAMES:
        return None

    delta = {
        stat: round(float(without[stat].mean() - with_[stat].mean()), 1)
        for stat in ("min", "fga", "pts")
    }
    if delta["min"] < USAGE_MIN_DELTA and delta["fga"] < USAGE_FGA_DELTA:
        return None

    return {
        "games_without": len(without),
        "games_with": len(with_),
        "delta": delta,
    }


def player_profile(games: pd.DataFrame, recent_team_game_ids: list[str]) -> dict:
    # games: one player's rows, sorted newest first
    games = games.sort_values("date", ascending=False)
    player_id = int(games.player_id.iloc[0])
    starts = games[games.position.notna()]

    season = {
        "pts": _mean(games["pts"]),
        "reb": _mean(games["reb"]),
        "ast": _mean(games["ast"]),
        "min": _mean(games["min"]),
    }
    last_5 = rolling(games, 5)
    last_10 = rolling(games, 10)

    role = bool(
        season["min"] is not None
        and season["min"] >= ROLE_MIN_SEASON_MIN
        and last_5["min"] is not None
        and last_5["min"] >= ROLE_MIN_RECENT_MIN
    )
    pts_delta = (
        round(last_5["pts"] - season["pts"], 1)
        if last_5["pts"] is not None and season["pts"] is not None
        else None
    )
    flags = {
        "role_player": role,
        "hot": bool(role and pts_delta is not None and pts_delta >= HOT_PTS_DELTA),
        "cold": bool(role and pts_delta is not None and pts_delta <= COLD_PTS_DELTA),
        "pts_delta_last_5": pts_delta,
    }

    consistency = {
        "pts": _consistency(games["pts"]),
        "reb": _consistency(games["reb"]),
        "ast": _consistency(games["ast"]),
    }

    played_recent = set(games.game_id)
    recent_missed = [gid for gid in recent_team_game_ids if gid not in played_recent]

    return {
        "player_id": player_id,
        "name": games.player_name.iloc[0],
        "team": games.current_team.iloc[0],
        "starter_position": starts.position.iloc[0] if len(starts) else None,
        "starts_last_5": int(games.head(5).position.notna().sum()),
        "starts_last_10": int(games.head(10).position.notna().sum()),
        "season": season,
        "last_5": last_5,
        "last_10": last_10,
        "consistency": consistency,
        "flags": flags,
        "recent_pts_game_log": games.head(10).pts.astype(int).tolist(),
        "recent_games_missed": {
            "window": len(recent_team_game_ids),
            "count": len(recent_missed),
        },
    }


def _injury_entry(record: dict, profile: dict | None) -> dict:
    entry = {
        "player_name": record["player_name"],
        "status": record["status"],
        "reason": record["reason"],
    }
    if profile:
        entry.update(
            {
                "starter_position": profile.get("starter_position"),
                "starts_last_10": profile.get("starts_last_10"),
                "season_min": profile.get("season", {}).get("min"),
                "recent_games_missed": profile.get("recent_games_missed"),
            }
        )
    return entry


def build_matchup_payload(
    away: str,
    home: str,
    player_df: pd.DataFrame,
    injuries_raw: list[dict],
    team_games_df: pd.DataFrame,
    as_of: str | None = None,
) -> dict:
    for abbr in (away, home):
        if abbr not in set(player_df.current_team):
            raise ValueError(f"No roster data for team {abbr}")

    injuries = build_injury_records(injuries_raw, player_df)
    as_of_ts = pd.Timestamp(as_of) if as_of else player_df.date.max()

    teams = {}
    for abbr in (away, home):
        team_games = team_games_df.loc[team_games_df.team == abbr]
        team_games = team_games[team_games.date <= as_of_ts]
        team_games = team_games.sort_values("date", ascending=False)
        recent_ids = team_games.game_id.head(RECENT_GAMES_FOR_MISSES).tolist()
        team_game_ids = set(team_games.game_id)

        roster = player_df[player_df.current_team == abbr]
        groups = {
            int(pid): g for pid, g in roster.groupby("player_id") if len(g) >= MIN_GAMES
        }
        profiles = {pid: player_profile(g, recent_ids) for pid, g in groups.items()}

        team_injuries = [r for r in injuries if r["team"] == abbr]

        # Usage shifts: how rotation players change when a starter is out
        for r in team_injuries:
            if r["status"] not in ("out", "doubtful") or r["player_id"] is None:
                continue
            star_rows = player_df[player_df.player_id == r["player_id"]]
            if star_rows.empty:
                continue

            last_played = star_rows.date.max()
            present = set(star_rows.game_id) & team_game_ids
            absent = set(team_games.loc[team_games.date > last_played, "game_id"])

            for pid, prof in profiles.items():
                if pid == r["player_id"]:
                    continue
                shift = usage_shift(groups[pid], absent, present)
                if shift:
                    prof.setdefault("usage_shifts", []).append(
                        {"with_out": r["player_name"], **shift}
                    )

        # Out and doubtful players are not players to watch
        excluded = {
            r["player_id"]
            for r in team_injuries
            if r["status"] in ("out", "doubtful") and r["player_id"] is not None
        }

        # Questionable players stay in the list, with a note for the model
        for r in team_injuries:
            profile = profiles.get(r["player_id"])
            if profile and r["status"] == "questionable":
                profile["injury"] = {"status": "questionable", "reason": r["reason"]}

        players = [
            p
            for pid, p in profiles.items()
            if pid not in excluded and not _no_recent_games(p)
        ]

        teams[abbr] = {
            "injuries": [
                _injury_entry(r, profiles.get(r["player_id"])) for r in team_injuries
            ],
            "players": players,
        }

    return {
        "away": away,
        "home": home,
        "as_of": str(as_of_ts.date()),
        "teams": teams,
    }


def _no_recent_games(profile: dict) -> bool:
    rgm = profile["recent_games_missed"]
    return rgm["window"] > 0 and rgm["count"] >= rgm["window"]


def build_injury_records(
    injuries_raw: list[dict], players_df: pd.DataFrame
) -> list[dict]:
    """Turn raw injury rows into records with abbreviated team and player_id (or None)."""
    name_index = _name_index(players_df)
    team_by_id = dict(zip(players_df.player_id.astype(int), players_df.current_team))

    records = []
    for row in injuries_raw:
        status = str(row["current_status"]).strip().lower()
        if status not in ACTIVE_STATUSES:
            continue  # "available" players aren't injury news

        abbr = team_abbr(row["team"])
        if abbr is None:
            log.warning("Unknown team in injuries table: %r", row["team"])
            continue

        pid = name_index.get(normalize_name(row["player_name"]))
        if pid is None:
            log.warning("No player match for injury: %r (%s)", row["player_name"], abbr)
        elif team_by_id.get(pid) != abbr:
            log.warning(
                "Team mismatch for %s: injury says %s, roster says %s. Skipping.",
                row["player_name"],
                abbr,
                team_by_id.get(pid),
            )
            continue

        records.append(
            {
                "player_id": pid,
                "player_name": row["player_name"],
                "team": abbr,
                "status": status,
                "reason": _clean(row.get("reason")),
            }
        )
    return records
