
const teams = [
  {
    abbreviation: "LAL",
    name: "Los Angeles Lakers",
    primary: "#552583",
    secondary: "#FDB927",
    player: "PLAYER",
    number: 23,
  },
  {
    abbreviation: "BOS",
    name: "Boston Celtics",
    primary: "#007A33",
    secondary: "#FFFFFF",
    player: "PLAYER",
    number: 7,
  },
  {
    abbreviation: "CHI",
    name: "Chicago Bulls",
    primary: "#CE1141",
    secondary: "#FFFFFF",
    player: "PLAYER",
    number: 8,
  },
  {
    abbreviation: "GSW",
    name: "Golden State Warriors",
    primary: "#1D428A",
    secondary: "#FFC72C",
    player: "Curry",
    number: 30,
  },
  {
    abbreviation: "TOR",
    name: "Toronto Raptors",
    primary: "#CE1141",
    secondary: "#FFFFFF",
    player: "PLAYER",
    number: 4,
  },
];

/*

*/
function Jersey({
  primary,
  secondary,
  player,
  number,
}: {
  primary: string;
  secondary: string;
  player: string;
  number: number;
}) {
  return (
    <svg
      viewBox="0 0 200 220"
      width="100%"
      height="220"
      xmlns="http://www.w3.org/2000/svg"
    >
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
        x="100"
        y="80"
        textAnchor="middle"
        fill={secondary}
        fontSize="17"
        fontWeight="bold"
        letterSpacing="1"
      >
        {player}
      </text>

      {/* Player number */}
      <text
        x="100"
        y="140"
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

export default function AdminPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0b0d12",
        color: "#ffffff",
        padding: "48px 24px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ marginBottom: "36px" }}>
          <p
            style={{
              color: "#8b93a5",
              fontSize: "12px",
              letterSpacing: "3px",
              fontWeight: "bold",
            }}
          >
            NBA ANALYTICS / DESIGN PREVIEW
          </p>

          <h1 style={{ fontSize: "32px", marginBottom: "8px" }}>
            Player Jerseys
          </h1>

          <p style={{ color: "#9299a8", fontSize: "14px" }}>
            Dynamic jersey component preview across five NBA teams.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "18px",
          }}
        >
          {teams.map((team) => (
            <div
              key={team.abbreviation}
              style={{
                background: "#151922",
                border: "1px solid #262d3a",
                borderRadius: "14px",
                padding: "20px 14px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  display: "inline-block",
                  padding: "5px 10px",
                  borderRadius: "5px",
                  background: team.primary,
                  color: team.secondary,
                  fontSize: "11px",
                  fontWeight: "bold",
                  letterSpacing: "1px",
                }}
              >
                {team.abbreviation}
              </div>

              <div
                style={{
                  maxWidth: "170px",
                  margin: "18px auto",
                }}
              >
                <Jersey
                  primary={team.primary}
                  secondary={team.secondary}
                  player={team.player}
                  number={team.number}
                />
              </div>

              <h3 style={{ fontSize: "14px", marginBottom: "12px" }}>
                {team.name}
              </h3>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                {[team.primary, team.secondary].map((color) => (
                  <div
                    key={color}
                    style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: color,
                      border: "1px solid #555",
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: "32px",
            padding: "18px",
            borderRadius: "10px",
            background: "#151922",
            border: "1px solid #262d3a",
          }}
        >
          <p style={{ fontSize: "13px", color: "#a0a8b8" }}>
            All jerseys are generated using a single reusable SVG
            component. Team colors, player names, and numbers are
            dynamically populated from the team data.
          </p>
        </div>
      </div>
    </main>
  );
}
