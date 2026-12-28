# pipeline/run_matchup.py
import logging
import os
from datetime import date

from dotenv import load_dotenv

from pipeline.build_payload import (
    build_matchup_payload,
)  # or pipeline.build_payload, see below
from pipeline.analyze import analyze, validate
from pipeline.db import (
    read_player_games_for_payload,
    read_team_games_for_payload,
    read_injuries_for_payload,
    read_todays_matchups,
    write_matchup_report,
)

load_dotenv()
log = logging.getLogger("run_matchup")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

MODEL = os.getenv("OLLAMA_MODEL", "qwen3:14b")


def main() -> None:
    matchups = read_todays_matchups(date.today())
    if not matchups:
        log.info("No games today, nothing to do")
        return

    player_df = read_player_games_for_payload()
    team_games_df = read_team_games_for_payload()
    injuries = read_injuries_for_payload()
    as_of = str(player_df["date"].max().date())

    for game in matchups:
        away, home = game["away_team"], game["home_team"]
        log.info("Building %s @ %s", away, home)

        try:
            payload = build_matchup_payload(
                away, home, player_df, injuries, team_games_df, as_of=as_of
            )
        except ValueError as e:
            log.warning("Skipping %s @ %s: %s", away, home, e)
            continue

        try:
            raw = analyze(payload, model=MODEL)
        except Exception:
            log.exception("Model call failed for %s @ %s", away, home)
            continue

        report = validate(raw, payload)
        print("game keys:", list(game.keys()))  # temporary debug line
        write_matchup_report(game, payload, report, MODEL)


if __name__ == "__main__":
    main()
