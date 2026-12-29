import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
import pandas as pd
from .constants import BASE_STAT_COLS
import json
import math
import numpy as np

load_dotenv(Path(__file__).parent.parent / ".env")
DATABASE_URL = os.environ["DATABASE_URL"]
_engine = None

PLAYER_COLS = ["player_id", "player_name", "current_team", "jersey_number"]
PLAYER_GAME_COLS = [
    "game_id",
    "player_id",
    "player_name",
    "team",
    "position",
    "comment",
    "min",
    "pts",
    "oreb",
    "dreb",
    "reb",
    "ast",
    "stl",
    "blk",
    "tov",
    "pf",
    "fgm",
    "fga",
    "fg3m",
    "fg3a",
    "ftm",
    "fta",
    "plus_minus",
]


rename_map = {
    "GAME_ID": "game_id",
    "GAME_DATE": "game_date",
    "home_team": "home_team",
    "away_team": "away_team",
    "home_win": "home_win",
}

for c in BASE_STAT_COLS:
    rename_map[f"home_{c}"] = f"home_{c}"
    rename_map[f"away_{c}"] = f"away_{c}"


def get_engine():
    global _engine
    if _engine is None:
        _engine = create_engine(DATABASE_URL, pool_size=5, max_overflow=0)
    return _engine


def write_player_box_score(player_games_df: pd.DataFrame):
    engine = get_engine()

    df = player_games_df[PLAYER_GAME_COLS]
    df.to_sql("player_games_staging", engine, if_exists="replace", index=False)

    col_list = ", ".join(PLAYER_GAME_COLS)
    update_cols = [c for c in PLAYER_GAME_COLS if c not in ("game_id", "player_id")]
    set_clause = ", ".join(f"{c} = EXCLUDED.{c}" for c in update_cols)

    with engine.begin() as conn:
        conn.execute(text(f"""
        INSERT INTO player_games ({col_list})
        SELECT {col_list} FROM player_games_staging
        ON CONFLICT(game_id, player_id) DO UPDATE SET {set_clause}
    """))
        conn.execute(text("DROP TABLE player_games_staging"))

    print(f"Wrote {len(df)} player box score rows to database")


def write_games(games_df: pd.DataFrame):
    engine = get_engine()

    df = games_df.rename(columns=rename_map)[list(rename_map.values())]
    df.to_sql("games_staging", engine, if_exists="replace", index=False)

    cols = list(rename_map.values())
    col_list = ", ".join(cols)
    update_cols = [c for c in cols if c != "game_id"]
    set_clause = ", ".join(f"{c} = EXCLUDED.{c}" for c in update_cols)

    with engine.begin() as conn:
        conn.execute(text(f"""
            INSERT INTO games ({col_list})
            SELECT {col_list} FROM games_staging
            ON CONFLICT (game_id) DO UPDATE SET {set_clause}
        """))
        conn.execute(text("DROP TABLE games_staging"))

    print(f"Wrote {len(df)} games to database")


def write_predictions(predictions_df: pd.DataFrame):
    engine = get_engine()
    df = predictions_df.rename(columns={"GAME_DATE": "game_date"})
    df.to_sql("predictions_staging", engine, if_exists="replace", index=False)

    cols = df.columns.tolist()
    print(cols)
    col_list = ", ".join(cols)
    update_cols = [c for c in cols if c not in ("game_date", "home_team", "away_team")]
    set_clause = ", ".join(f"{c} = EXCLUDED.{c}" for c in update_cols)
    with engine.begin() as conn:
        conn.execute(text(f"""
            INSERT INTO predictions ({col_list})
            SELECT {col_list} FROM predictions_staging
            ON CONFLICT (game_date, home_team, away_team) DO UPDATE SET {set_clause}
                """))
        conn.execute(text("DROP TABLE predictions_staging"))

    print(f"Wrote {len(df)} predictions to database")


def read_games() -> pd.DataFrame:
    engine = get_engine()
    return pd.read_sql("SELECT * FROM games", engine, parse_dates=["game_date"])


def update_prediction_outcome():
    engine = get_engine()
    with engine.begin() as conn:
        conn.execute(text("""
        UPDATE predictions p
        SET actual_home_win = g.home_win
        FROM games g
        WHERE p.home_team = g.home_team
        AND p.away_team = g.away_team
        AND p.game_date = g.game_date
        AND p.actual_home_win IS NULL
    """))
    print("Updated predictions for completed games")


# given dataframe of players, insert players into database.
def write_players(player_df: pd.DataFrame):
    engine = get_engine()

    df = player_df[PLAYER_COLS]
    df.to_sql("players_staging", engine, if_exists="replace", index=False)

    col_list = ", ".join(PLAYER_COLS)
    update_cols = [c for c in PLAYER_COLS if c != "player_id"]
    set_clause = ", ".join(f"{c} = EXCLUDED.{c}" for c in update_cols)

    with engine.begin() as conn:
        conn.execute(text(f"""
            INSERT INTO players ({col_list})
            SELECT {col_list} FROM players_staging
            ON CONFLICT (player_id) DO UPDATE SET {set_clause}
        """))
        conn.execute(text("DROP TABLE players_staging"))

    print(f"Wrote {len(df)} players to database")


def write_injuries(injuries_df: pd.DataFrame):
    # A failed or empty fetch shouldn't wipe the current report
    if injuries_df is None or injuries_df.empty:
        print("No injury data, keeping the existing report")
        return

    df = injuries_df.rename(
        columns={
            "Game Date": "game_date",
            "Game Time": "game_time",
            "Matchup": "matchup",
            "Team": "team",
            "Player Name": "player_name",
            "Current Status": "current_status",
            "Reason": "reason",
        }
    )

    # Drops "NOT YET SUBMITTED" rows, which have no player
    df = df.dropna(subset=["player_name"])

    engine = get_engine()
    with engine.begin() as conn:  # commits on success, rolls back on error
        conn.execute(text("TRUNCATE TABLE injuries RESTART IDENTITY"))
        df.to_sql("injuries", conn, if_exists="append", index=False)
    print("Completed")


def read_player_games_for_payload() -> pd.DataFrame:
    """Player game logs with the game date and the player's current team."""
    engine = get_engine()
    return pd.read_sql(
        """
        SELECT pg.game_id, pg.player_id, pg.player_name, pg.team, pg.position,
               pg.min, pg.pts, pg.reb, pg.ast, pg.fga,
               g.game_date AS date,
               p.current_team
        FROM player_games pg
        JOIN games g   ON g.game_id = pg.game_id
        JOIN players p ON p.player_id = pg.player_id
        WHERE pg.min IS NOT NULL AND pg.min > 0
        """,
        engine,
        parse_dates=["date"],
    )


def read_team_games_for_payload() -> pd.DataFrame:
    """One row per team per game, with the game date, for recency and games_missed."""
    engine = get_engine()
    away = pd.read_sql(
        "SELECT game_id, game_date AS date, away_team AS team FROM games",
        engine,
        parse_dates=["date"],
    )
    home = pd.read_sql(
        "SELECT game_id, game_date AS date, home_team AS team FROM games",
        engine,
        parse_dates=["date"],
    )
    return pd.concat([away, home], ignore_index=True)


def read_injuries_for_payload() -> list[dict]:
    """Current injury report rows, matched to players in build_payload."""
    engine = get_engine()
    df = pd.read_sql(
        "SELECT player_name, team, current_status, reason FROM injuries",
        engine,
    )
    return df.to_dict(orient="records")


def read_todays_matchups(game_date) -> list[dict]:
    engine = get_engine()
    with engine.connect() as conn:
        rows = (
            conn.execute(
                text("""
                SELECT id, game_date AS date, away_team, home_team
                FROM predictions
                WHERE game_date = :d
            """),
                {"d": game_date},
            )
            .mappings()
            .all()
        )
    return [dict(r) for r in rows]


def write_matchup_report(game: dict, payload: dict, report: dict, model: str) -> None:
    engine = get_engine()
    with engine.begin() as conn:
        conn.execute(
            text("""
                INSERT INTO matchup_reports
                    (game_id, game_date, away_team, home_team, model_name, payload, report)
                VALUES (:game_id, :game_date, :away_team, :home_team,
                        :model, CAST(:payload AS jsonb), CAST(:report AS jsonb))
                ON CONFLICT (game_id) DO UPDATE SET
                    game_date    = EXCLUDED.game_date,
                    away_team    = EXCLUDED.away_team,
                    home_team    = EXCLUDED.home_team,
                    model_name   = EXCLUDED.model_name,
                    payload      = EXCLUDED.payload,
                    report       = EXCLUDED.report,
                    generated_at = now()
            """),
            {
                "game_id": game["id"],
                "game_date": game["date"],
                "away_team": game["away_team"],
                "home_team": game["home_team"],
                "model": model,
                "payload": json.dumps(_json_safe(payload), allow_nan=False),
                "report": json.dumps(_json_safe(report), allow_nan=False),
            },
        )
    print(f"Saved report for {game['away_team']} @ {game['home_team']}")


def _json_safe(obj):
    if isinstance(obj, dict):
        return {k: _json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_json_safe(v) for v in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating, float)):
        return None if (math.isnan(obj) or math.isinf(obj)) else float(obj)
    return obj


def write_team_rankings(rankings_df: pd.DataFrame):
    engine = get_engine()
    print(rankings_df)
    cols = [
        "team_id",
        "team_name",
        "season",
        "off_rating",
        "def_rating",
        "net_rating",
        "pace",
        "ppg",
        "off_rank",
        "def_rank",
    ]
    df = rankings_df[cols]
    df.to_sql("team_rankings_staging", engine, if_exists="replace", index=False)

    col_list = ", ".join(cols)
    update_cols = [c for c in cols if c != "team_id"]
    set_clause = ", ".join(f"{c} = EXCLUDED.{c}" for c in update_cols)

    with engine.begin() as conn:
        conn.execute(text(f"""
            INSERT INTO team_rankings ({col_list})
            SELECT {col_list} FROM team_rankings_staging
            ON CONFLICT (team_id) DO UPDATE SET {set_clause}, updated_at = now()
        """))
        conn.execute(text("DROP TABLE team_rankings_staging"))

    print(f"Wrote {len(df)} team rankings to database")
