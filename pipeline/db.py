import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
import pandas as pd
from .constants import BASE_STAT_COLS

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
