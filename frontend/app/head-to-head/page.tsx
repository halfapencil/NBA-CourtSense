'use client'
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { getMatchupInjuries, TEAM_NAMES } from "@/lib/injuries"
import { getTeamSplits, type TeamSplits } from "@/lib/teamStats"
import MatchupHeader from "@/components/head-to-head-components/MatchupHeader"
import TeamComparison from "@/components/head-to-head-components/TeamComparison"
import InjuryReport from "@/components/head-to-head-components/InjuryReport"
import RecentForm from "@/components/head-to-head-components/RecentForm"
import { PlayersToWatch } from "@/components/PlayersToWatch"
const SEASON = "2026-27" // must be a format seasonDateRange can read

type Data = {
    matchup: string
    injuries: Awaited<ReturnType<typeof getMatchupInjuries>> | null
    away: TeamSplits | null
    home: TeamSplits | null
}

function HeadToHeadContent() {
    const params = useSearchParams()
    const awayTeam = params.get('away') ?? ''
    const homeTeam = params.get('home') ?? ''
    const matchup = `${awayTeam}@${homeTeam}`
    const [data, setData] = useState<Data | null>(null)

    useEffect(() => {
        if (!awayTeam || !homeTeam) return
        let cancelled = false
        const safe = <T,>(p: Promise<T>) => p.catch((e) => { console.error(e); return null })

        Promise.all([
            safe(getMatchupInjuries(awayTeam, homeTeam)),
            safe(getTeamSplits(awayTeam, SEASON)),
            safe(getTeamSplits(homeTeam, SEASON)),
        ]).then(([injuries, away, home]) => {
            if (!cancelled) setData({ matchup: `${awayTeam}@${homeTeam}`, injuries, away, home })
        })

        return () => { cancelled = true }
    }, [awayTeam, homeTeam])

    if (!awayTeam || !homeTeam) return <p>Select a game from the overview.</p>
    if (data?.matchup !== matchup) return <p className="p-6">Loading matchup...</p>

    const { injuries, away, home } = data
    const record = (t: TeamSplits | null) => t ? `${t.season.wins}-${t.season.losses}` : undefined
    const awayName = TEAM_NAMES[awayTeam] ?? awayTeam
    const homeName = TEAM_NAMES[homeTeam] ?? homeTeam
    return (
        <main className="min-h-screen">
            <div className="w-full space-y-4 p-4 pb-0">
                <nav className="text-sm text-slate-400">
                    <Link href="/">Overview</Link> / {awayTeam} @ {homeTeam}
                </nav>
                <MatchupHeader
                    away={{ code: awayTeam, name: awayName, record: record(away) }}
                    home={{ code: homeTeam, name: homeName, record: record(home) }}
                />
            </div>

            <div className="mx-auto max-w-6xl space-y-4 p-4">
                {injuries ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <InjuryReport
                            away={{ name: awayName, players: injuries.away }}
                            home={{ name: homeName, players: injuries.home }}
                            updatedAt={injuries.updatedAt} />

                    </div>
                ) : <p>Injury report unavailable.</p>}
                {away && home ? (
                    <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
                        <TeamComparison away={away} home={home} />
                        <RecentForm
                            away={{ code: awayTeam, games: away.recent }}
                            home={{ code: homeTeam, games: home.recent }}
                        />
                    </div>
                ) : <p>Team stats unavailable.</p>}
            </div>
        </main>
    )
}

export default function HeadToHead() {
    return (
        <Suspense fallback={<p>Loading...</p>}>
            <HeadToHeadContent />
        </Suspense>
    )
}