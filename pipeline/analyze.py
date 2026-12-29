# pipeline/analyze.py
import json
import os

import ollama

SECTIONS = ("hot_streaks", "consistent", "cold_stretches", "role_changes")

# Set OLLAMA_HOST in .env only if Ollama runs somewhere other than the default
client = ollama.Client(host=os.getenv("OLLAMA_HOST", "http://localhost:11434"))

SYSTEM = """You are writing pre-game notes from a data payload.
The JSON payload is your only source of information. Treat it as the complete data for this matchup.

Rules:
- Use only numbers, names, statuses, and reasons that appear in the payload.
- Do not use knowledge about teams, players, injuries, trades, or roles from outside the payload, even if you believe it is true.
- Do not calculate new statistics (no percentages, differences, or ratios). Quote the values exactly as given.
- Do not name any player who is not in the payload's players or injuries lists.
- If the payload does not support a note, leave that section empty. Do not guess.
- Every note must include an evidence field naming the payload fields it used, for example "last_5.pts vs season.pts".
- Do not comment on data quality or inconsistencies.
Return only JSON matching the schema."""

NOTE = {
    "type": "object",
    "properties": {
        "player_id": {"type": "integer"},
        "player_name": {"type": "string"},
        "text": {"type": "string"},
        "evidence": {"type": "string"},
    },
    "required": ["player_id", "player_name", "text", "evidence"],
}
SCHEMA = {
    "type": "object",
    "properties": {
        "hot_streaks": {"type": "array", "items": NOTE},
        "consistent": {"type": "array", "items": NOTE},
        "cold_stretches": {"type": "array", "items": NOTE},
        "role_changes": {"type": "array", "items": NOTE},
        "summary": {"type": "string"},
    },
    "required": [
        "hot_streaks",
        "consistent",
        "cold_stretches",
        "role_changes",
        "summary",
    ],
}


def analyze(payload: dict, model: str = "qwen3:14b") -> dict:
    stream = client.chat(
        model=model,
        messages=[  # keep the same two messages you have now
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": json.dumps(payload)},
        ],
        format=SCHEMA,
        think=False,  # skip Qwen3's long reasoning step
        stream=True,  # show output as it's generated
        options={"temperature": 0.2, "num_ctx": 16384},
    )

    parts = []
    for chunk in stream:
        text = chunk.message.content or ""
        print(text, end="", flush=True)
        parts.append(text)
    print()

    return json.loads("".join(parts))


def validate(report: dict, payload: dict) -> dict:
    """Drop any player the model invented or misnamed."""
    known = {
        p["player_id"]: p["name"]
        for t in payload["teams"].values()
        for p in t["players"]
    }

    for section in SECTIONS:
        report[section] = [
            n
            for n in report.get(section, [])
            if known.get(n.get("player_id")) == n.get("player_name")
        ]
        # one note per player in each section
        report[section] = list({n["player_id"]: n for n in report[section]}.values())
    return report
