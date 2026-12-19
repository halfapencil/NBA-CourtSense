import Link from "next/link"
import { CompletedGames, getRecentGamesByDate } from "@/lib/queries"
import { DateNav } from "@/components/DateNav"

// History page, in /games
export default async function GamesHistory({
    searchParams,
}: {
    searchParams: Promise<{ start?: string }>
}) {
    const params = await searchParams
    const startDate = params.start ?? getDefaultStartDate()
    const columns = await getRecentGamesByDate(startDate, 5)
    return (
        <div>
            <h1 className="text-2xl font-semibold">Games Results Last 5 Game Days</h1>
            <DateNav currentStart={startDate} />
            {columns.length === 0 ? (
                <p className="text-[#8B93A6]"> No games completed.</p>
            ) : (
                <div className="grid grid-flow-col auto-cols-[minmax(9rem,1fr)] gap-8 overflow-x-auto items-start">
                    {columns.map(([date, games]) => (
                        <DateColumn key={date} date={date} games={games} />
                    ))}
                </div>
            )}
        </div>
    )

}
function getDefaultStartDate(): string {
    const d = new Date()
    d.setDate(d.getDate())
    return d.toISOString().split('T')[0]
}
function GameCell({ game }: { game: any }) {
    const homeWon = game.actual_home_win === 1

    const winnerCls = "text-[#7BD389] font-semibold"
    const loserCls = "text-[#8B93A6]"

    return (
        <Link
            href={`/games/${game.game_date}-${game.away_team}-${game.home_team}`}
            className="block whitespace-nowrap text-center bg-[#1A1F2B] border border-[#2A3040] rounded-lg px-3 py-2 hover:border-[#3D5A80] transition-colors"
        >
            <div>
                <span className={homeWon ? loserCls : winnerCls}>{game.away_team}</span>
                <span className="text-[#8B93A6] mx-1.5">@</span>
                <span className={homeWon ? winnerCls : loserCls}>{game.home_team}</span>
            </div>
            <div className="text-sm text-[#8B93A6] tabular-nums">
                {game.away_pts != null && game.home_pts != null
                    ? `${game.away_pts} - ${game.home_pts}`
                    : '—'}
            </div>
        </Link>
    )
}
function DateColumn({ date, games }: { date: string; games: any[] }) {
    return (
        <div className="min-w-0">
            <div className="text-sm font-medium text-[#8B93A6] mb-3 pb-2 border-b border-[#2A3040]">
                {date}
            </div>
            <div className="flex flex-col gap-2">
                {games.map((game) => (
                    <GameCell key={`${game.home_team}-${game.away_team}`} game={game} />
                ))}
            </div>
        </div>
    )
}