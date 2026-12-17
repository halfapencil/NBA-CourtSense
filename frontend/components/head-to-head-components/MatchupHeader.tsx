type Side = { code: string; name: string; record?: string }

function Team({ code, name, record }: Side) {
    return (
        <div>
            <h1 className="text-4xl font-extrabold md:text-5xl">{code}</h1>
            <p className="text-slate-300">{name}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{record ?? "-"}</p>
        </div>
    )
}

export default function MatchupHeader({ away, home }: { away: Side; home: Side }) {
    return (
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-xl bg-gradient-to-r from-blue-900 via-slate-900 to-orange-900 p-6 text-center">
            <Team {...away} />
            <span className="text-3xl font-bold text-slate-400">@</span>
            <Team {...home} />
        </header>
    )
}
