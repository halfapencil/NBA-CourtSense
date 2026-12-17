export default function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
    return (
        <section className="rounded-xl border border-gray-500/30 p-5">
            <h2 className="text-xl font-bold">{title}</h2>
            {note && <p className="text-sm text-slate-400">{note}</p>}
            <div className="mt-4">{children}</div>
        </section>
    )
}
