/** Opens the browser's print dialog (save as PDF from there). The print stylesheet in index.css hides it on paper. */
export default function PrintButton({ label = 'Print' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-elevated px-3.5 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors print:hidden"
    >
      {label}
    </button>
  )
}
