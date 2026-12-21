import { useId } from "react";
export const TEAMS_JERSEYS_COLOR = [
    // Eastern Conference - Atlantic
    {
        name: "Boston Celtics",
        abbreviation: "BOS",
        primary: "#007A33",
        secondary: "#FFFFFF",
    },
    {
        name: "Brooklyn Nets",
        abbreviation: "BKN",
        primary: "#000000",
        secondary: "#FFFFFF",
    },
    {
        name: "New York Knicks",
        abbreviation: "NYK",
        primary: "#006BB6",
        secondary: "#F58426",
    },
    {
        name: "Philadelphia 76ers",
        abbreviation: "PHI",
        primary: "#006BB6",
        secondary: "#ED174C",
    },
    {
        name: "Toronto Raptors",
        abbreviation: "TOR",
        primary: "#CE1141",
        secondary: "#FFFFFF",
    },

    // Eastern Conference - Central
    {
        name: "Chicago Bulls",
        abbreviation: "CHI",
        primary: "#CE1141",
        secondary: "#FFFFFF",
    },
    {
        name: "Cleveland Cavaliers",
        abbreviation: "CLE",
        primary: "#860038",
        secondary: "#FDBB30",
    },
    {
        name: "Detroit Pistons",
        abbreviation: "DET",
        primary: "#C8102E",
        secondary: "#1D42BA",
    },
    {
        name: "Indiana Pacers",
        abbreviation: "IND",
        primary: "#002D62",
        secondary: "#FDBB30",
    },
    {
        name: "Milwaukee Bucks",
        abbreviation: "MIL",
        primary: "#00471B",
        secondary: "#EEE1C6",
    },

    // Eastern Conference - Southeast
    {
        name: "Atlanta Hawks",
        abbreviation: "ATL",
        primary: "#E03A3E",
        secondary: "#C1D32F",
    },
    {
        name: "Charlotte Hornets",
        abbreviation: "CHA",
        primary: "#1D1160",
        secondary: "#00788C",
    },
    {
        name: "Miami Heat",
        abbreviation: "MIA",
        primary: "#98002E",
        secondary: "#F9A01B",
    },
    {
        name: "Orlando Magic",
        abbreviation: "ORL",
        primary: "#0077C0",
        secondary: "#C4CED4",
    },
    {
        name: "Washington Wizards",
        abbreviation: "WAS",
        primary: "#002B5C",
        secondary: "#E31837",
    },

    // Western Conference - Northwest
    {
        name: "Denver Nuggets",
        abbreviation: "DEN",
        primary: "#0E2240",
        secondary: "#FEC524",
    },
    {
        name: "Minnesota Timberwolves",
        abbreviation: "MIN",
        primary: "#0C2340",
        secondary: "#236192",
    },
    {
        name: "Oklahoma City Thunder",
        abbreviation: "OKC",
        primary: "#007AC1",
        secondary: "#EF3B24",
    },
    {
        name: "Portland Trail Blazers",
        abbreviation: "POR",
        primary: "#E03A3E",
        secondary: "#000000",
    },
    {
        name: "Utah Jazz",
        abbreviation: "UTA",
        primary: "#002B5C",
        secondary: "#00471B",
    },

    // Western Conference - Pacific
    {
        name: "Golden State Warriors",
        abbreviation: "GSW",
        primary: "#1D428A",
        secondary: "#FFC72C",
    },
    {
        name: "LA Clippers",
        abbreviation: "LAC",
        primary: "#C8102E",
        secondary: "#1D428A",
    },
    {
        name: "Los Angeles Lakers",
        abbreviation: "LAL",
        primary: "#552583",
        secondary: "#FDB927",
    },
    {
        name: "Phoenix Suns",
        abbreviation: "PHX",
        primary: "#1D1160",
        secondary: "#E56020",
    },
    {
        name: "Sacramento Kings",
        abbreviation: "SAC",
        primary: "#5A2D81",
        secondary: "#63727A",
    },

    // Western Conference - Southwest
    {
        name: "Dallas Mavericks",
        abbreviation: "DAL",
        primary: "#00538C",
        secondary: "#002B5E",
    },
    {
        name: "Houston Rockets",
        abbreviation: "HOU",
        primary: "#CE1141",
        secondary: "#000000",
    },
    {
        name: "Memphis Grizzlies",
        abbreviation: "MEM",
        primary: "#5D76A9",
        secondary: "#12173F",
    },
    {
        name: "New Orleans Pelicans",
        abbreviation: "NOP",
        primary: "#0C2340",
        secondary: "#C8102E",
    },
    {
        name: "San Antonio Spurs",
        abbreviation: "SAS",
        primary: "#C4CED4",
        secondary: "#000000",
    },
];
const SUFFIXES = new Set(["jr.", "jr", "sr.", "sr", "ii", "iii", "iv", "v"]);

function lastName(full: string): string {
    const parts = full.trim().split(/\s+/);
    while (parts.length > 1 && SUFFIXES.has(parts[parts.length - 1].toLowerCase())) {
        parts.pop();
    }
    return parts[parts.length - 1] ?? "";
}
export function Jersey({
    primary,
    secondary,
    player,
    number,
}: {
    primary: string;
    secondary: string;
    player: string;
    number: string;
}) {

    const display = (player.split(" ").slice(1).join(" ") || player).toUpperCase();
    // body is ~100px wide; bold caps are ~0.65em per char
    const nameSize = Math.min(17, 100 / (0.65 * display.length));
    const arcId = `arc-${useId().replace(/:/g, "")}`;
    return (
        <svg
            viewBox="0 0 200 220"
            width="100%"
            height="220"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                {/* arch: ends at y=104, control point higher so the middle bows upward */}
                <path id={arcId} d="M 52 104 Q 100 80 148 104" fill="none" />
                <filter id="textOutline">
                    <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="black" floodOpacity="1" />
                </filter>
            </defs>
            {/* Jersey body */}
            <path
                d="
          M65 15
          L40 25
          L10 65
          L35 90
          L48 78
          L48 205
          L152 205
          L152 78
          L165 90
          L190 65
          L160 25
          L135 15
          Q100 45 65 15
          Z
        "
                fill={primary}
                stroke={secondary}
                strokeWidth="4"
                strokeLinejoin="round"
            />

            {/* Neckline */}
            <path
                d="M65 15 Q100 65 135 15"
                fill="none"
                stroke={secondary}
                strokeWidth="5"
            />

            {/* Armhole details */}
            <path
                d="M40 25 L48 78 M160 25 L152 78"
                fill="none"
                stroke={secondary}
                strokeWidth="4"
            />

            {/* Player name */}
            <text
                fill={secondary}
                fontSize={nameSize}
                fontWeight="bold"
                letterSpacing="1"
                textAnchor="middle"
                filter="url(#textOutline)"
            >
                <textPath href={`#${arcId}`} startOffset="50%">
                    {display}
                </textPath>
            </text>


            {/* Player number */}
            <text
                x="100"
                y="174"
                textAnchor="middle"
                fill={secondary}
                fontSize="57"
                fontWeight="900"
            >
                {number}
            </text>
        </svg>
    );
}