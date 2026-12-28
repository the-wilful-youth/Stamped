/** India's 28 states and 8 union territories (since 26 Jan 2020), as canonical display names. */
export const INDIA_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
] as const
export type IndiaState = (typeof INDIA_STATES)[number]

const key = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/^(the |state of |union territory of |ut of |national capital territory of |nct of )/, '')
    .replace(/ (union territory|ut)$/, '')

const ALIASES: Record<string, IndiaState> = {
  orissa: 'Odisha',
  uttaranchal: 'Uttarakhand',
  pondicherry: 'Puducherry',
  'new delhi': 'Delhi',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
  'j and k': 'Jammu and Kashmir',
  // Merged into one UT in 2020; older geocodes still name the halves.
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dnh and dd': 'Dadra and Nagar Haveli and Daman and Diu',
}
const LOOKUP = new Map<string, IndiaState>([...INDIA_STATES.map((s) => [key(s), s] as const), ...Object.entries(ALIASES)])

/** Pure: a free-text state/region name (geocoder or user typed) → canonical state/UT, or null if unrecognised. */
export function canonicalState(region: string | null | undefined): IndiaState | null {
  return region ? (LOOKUP.get(key(region)) ?? null) : null
}

/** Distinct states/UTs of visited Indian destinations, in INDIA_STATES order. */
export function visitedIndianStates(destinations: { region: string | null; countryCode: string; status: string }[]): IndiaState[] {
  const seen = new Set(destinations.filter((d) => d.status === 'visited' && d.countryCode === 'IN').map((d) => canonicalState(d.region)))
  return INDIA_STATES.filter((s) => seen.has(s))
}
