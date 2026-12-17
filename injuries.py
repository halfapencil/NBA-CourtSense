from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from nbainjuries import injury
from pipeline import db


def fetch_latest_report(max_tries: int = 12):
    now = datetime.now(ZoneInfo("America/New_York")).replace(tzinfo=None)
    slot = now.replace(minute=now.minute // 30 * 30, second=0, microsecond=0)

    for i in range(max_tries):  # looks back about 6 hours
        try:
            return injury.get_reportdata(
                slot - timedelta(minutes=30 * i), return_df=True
            )
        except Exception as e:
            print(f"No report for slot {i}: {e}")
    return None


db.write_injuries(fetch_latest_report())
