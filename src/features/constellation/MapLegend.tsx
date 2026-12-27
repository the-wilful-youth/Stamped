/** What each marker shape means. Shapes match the map layers in ConstellationMap. */
const items = [
  { label: 'Visited', mark: <circle cx="6" cy="6" r="3.5" className="fill-visited" /> },
  {
    label: 'Planned',
    mark: (
      <>
        <circle cx="6" cy="6" r="5.25" className="fill-none stroke-planned" strokeWidth="1" opacity="0.6" />
        <circle cx="6" cy="6" r="3" className="fill-planned" />
      </>
    ),
  },
  { label: 'Wishlist', mark: <circle cx="6" cy="6" r="3.25" className="fill-none stroke-wishlist" strokeWidth="1.5" /> },
  // Neutral grey: on the map a sacred site is a diamond in its status colour, so the legend shows the shape only.
  { label: 'Sacred site', mark: <path d="M6 1.5 10.5 6 6 10.5 1.5 6Z" className="fill-muted" /> },
]
// Grey square with a light edge, as drawn by the photos layer.
const photoItem = { label: 'Photo', mark: <rect x="2" y="2" width="8" height="8" rx="1.5" className="fill-muted stroke-text" strokeWidth="1" /> }

// Sits above the map attribution on narrow screens (OpenStreetMap credit must stay visible).
export default function MapLegend({ photos = false }: { photos?: boolean }) {
  return (
    <div className="chrome pointer-events-none absolute bottom-12 right-3 z-10 rounded-lg px-3 py-2 md:bottom-5 md:right-5">
      <p className="sr-only">Map legend</p>
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {(photos ? [...items, photoItem] : items).map((i) => (
          <li key={i.label} className="flex items-center gap-1.5">
            <svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0">{i.mark}</svg>
            {i.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
