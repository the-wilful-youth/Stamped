export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="p-6 md:p-10">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted">Coming in M2–M6</p>
    </div>
  )
}
