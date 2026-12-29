from .db import write_games, write_players, write_player_box_score, write_team_rankings
from .fetch import fetch_team_ratings  # wherever step 1 lives


def sync_team_rankings(season: str = "2026-27"):
    df = fetch_team_ratings(season)  # from step 1, returns a DataFrame
    df = df.assign(season=season).rename(
        columns={
            "TEAM_NAME": "team_name",
            "TEAM_ID": "team_id",
            "OFF_RATING": "off_rating",
            "DEF_RATING": "def_rating",
            "NET_RATING": "net_rating",
            "PACE": "pace",
            "PTS": "ppg",
        }
    )
    write_team_rankings(df)


if __name__ == "__main__":
    sync_team_rankings()
    print("Done")
