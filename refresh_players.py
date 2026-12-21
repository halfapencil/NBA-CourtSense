import time
import pandas as pd
from nba_api.stats.endpoints import commonallplayers, commonteamroster
from nba_api.stats.static import teams
from pipeline.db import write_players

# Refreshes players, done after trade announcements and at start of season
def fetch_jersey_numbers(season: str = "2026-27", delay: float = 0.6) -> pd.DataFrame:
    frames = []
    for team in teams.get_teams():
        for attempt in range(3):
            try:
                roster = commonteamroster.CommonTeamRoster(
                    team_id=team["id"], season=season, timeout=30
                )
                df = roster.get_data_frames()[0]
                frames.append(df[["PLAYER_ID", "NUM"]])
                break
            except Exception as e:
                print(f"{team['abbreviation']} attempt {attempt + 1} failed: {e}")
                time.sleep(2)
        time.sleep(delay)  # avoid stats.nba.com rate limiting

    jerseys = pd.concat(frames, ignore_index=True)
    jerseys = jerseys.rename(columns={"PLAYER_ID": "player_id", "NUM": "jersey_number"})
    return jerseys.drop_duplicates(subset="player_id")


def fetch_current_players(season: str = "2026-27") -> pd.DataFrame:
    resp = commonallplayers.CommonAllPlayers(is_only_current_season=1, season=season)
    df = resp.get_data_frames()[0]

    out = df.rename(
        columns={
            "PERSON_ID": "player_id",
            "DISPLAY_FIRST_LAST": "player_name",
            "TEAM_ABBREVIATION": "current_team",
        }
    )[["player_id", "player_name", "current_team"]]

    jerseys = fetch_jersey_numbers(season)
    out = out.merge(jerseys, on="player_id", how="left")
    return out


print("Writing players")
df = fetch_current_players()
write_players(df)
print(df.head())