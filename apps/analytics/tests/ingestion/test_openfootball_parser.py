import json
from datetime import UTC, datetime

import pytest

from matchmind.ingestion.providers.openfootball.parser import ParseError, parse_football_json


def test_parses_dict_score_and_optional_time() -> None:
    raw = json.dumps(
        {
            "name": "English Premier League 2015/16",
            "matches": [
                {
                    "round": "Matchday 1",
                    "date": "2015-08-08",
                    "time": "12:45",
                    "team1": "Manchester United",
                    "team2": "Tottenham Hotspur",
                    "score": {"ht": [1, 0], "ft": [1, 0]},
                }
            ],
        }
    )

    parsed = parse_football_json(raw)

    assert parsed.name == "English Premier League 2015/16"
    assert len(parsed.matches) == 1
    match = parsed.matches[0]
    assert match.home_score == 1
    assert match.away_score == 0
    assert match.home_half_score == 1
    assert match.scheduled_at == datetime(2015, 8, 8, 12, 45, tzinfo=UTC)


def test_accepts_list_score_and_missing_time_as_utc_midnight() -> None:
    raw = json.dumps(
        {
            "name": "England",
            "matches": [
                {
                    "date": "2025-08-16",
                    "team1": "Aston Villa FC",
                    "team2": "Newcastle United FC",
                    "score": [0, 0],
                },
                {
                    "date": "2025-08-17",
                    "team1": "Arsenal FC",
                    "team2": "Chelsea FC",
                },
            ],
        }
    )

    parsed = parse_football_json(raw)

    assert len(parsed.matches) == 2
    first, second = parsed.matches
    assert first.home_score == 0 and first.away_score == 0
    assert first.has_full_time_score
    assert first.scheduled_at == datetime(2025, 8, 16, 0, 0, tzinfo=UTC)
    assert not second.has_full_time_score
    assert second.home_score is None and second.away_score is None


def test_collects_issues_for_invalid_entries_without_discarding_valid_ones() -> None:
    raw = json.dumps(
        {
            "name": "Test League",
            "matches": [
                {"date": "not-a-date", "team1": "A", "team2": "B"},
                {"date": "2024-01-01", "team1": "", "team2": "B"},
                {
                    "date": "2024-01-02",
                    "time": "99:00",
                    "team1": "A",
                    "team2": "B",
                    "score": {"ft": [2, 1]},
                },
            ],
        }
    )

    parsed = parse_football_json(raw)

    assert len(parsed.matches) == 1
    assert parsed.matches[0].match_time is None
    assert [issue.code for issue in parsed.issues] == [
        "INVALID_MATCH_DATE",
        "INVALID_TEAM_NAMES",
        "INVALID_MATCH_TIME",
    ]


def test_rejects_invalid_root_structure() -> None:
    with pytest.raises(ParseError):
        parse_football_json("[]")
    with pytest.raises(ParseError):
        parse_football_json('{"name": "Sin partidos"}')
    with pytest.raises(ParseError):
        parse_football_json("{invalid")
