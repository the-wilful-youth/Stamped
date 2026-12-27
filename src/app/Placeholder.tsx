export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-2xl p-6 md:p-10">
      <h1 className="font-display text-4xl">{title}</h1>
      <div className="mt-8 rounded-2xl bg-surface p-8 shadow-[inset_0_0_0_1px_var(--color-line)]">
        <p className="text-sm font-medium text-text">Coming soon</p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          This section is planned for the next milestones. For now, search and manage your places on <span className="text-text">My Constellation</span>.
        </p>
      </div>
    </div>
  )
}
