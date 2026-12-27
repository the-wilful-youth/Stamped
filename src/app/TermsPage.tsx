import { Logo } from './Logo'
import { CONTACT_EMAIL, LEGAL_UPDATED, useTitle } from './legal'

const h2 = 'mt-10 font-display text-2xl'
const p = 'mt-3 leading-relaxed text-muted'

/** Public: reachable signed in or out (AuthGate lets /terms through). */
export default function TermsPage() {
  useTitle('Terms of use')
  return (
    <main className="h-full overflow-auto">
      <article className="mx-auto max-w-2xl px-6 py-12 md:py-16">
        <a href="/" className="inline-block rounded outline-none focus-visible:ring-2 focus-visible:ring-visited">
          <Logo />
          <span className="sr-only">Stamped home</span>
        </a>
        <h1 className="mt-10 font-display text-4xl">Terms of use</h1>
        <p className="mt-2 text-sm text-muted">Last updated {LEGAL_UPDATED}</p>

        <p className={p}>By creating an account or using Stamped, you agree to these terms. If you don't agree, please don't use it.</p>

        <h2 className={h2}>The service</h2>
        <p className={p}>
          Stamped is a free, personal travel atlas: a place to record where you've been and want to go, with your own photos and notes. It is provided as is,
          without guarantees that it will always be available, error-free, or kept running. Features may change, and the service may be paused or shut down.
          Keep your own copy of anything important with Settings → Download my data.
        </p>

        <h2 className={h2}>Your content</h2>
        <p className={p}>
          What you add (places, notes, photos) stays yours. You give Stamped only the permission needed to store it and show it back to you. You are
          responsible for what you upload: only add photos and text you have the right to use.
        </p>

        <h2 className={h2}>Acceptable use</h2>
        <p className={p}>
          Don't use Stamped for anything unlawful, to store content that is illegal or harms others, or to try to access other people's data, overload the
          service, or get around its security. Accounts that do may be suspended or removed.
        </p>

        <h2 className={h2}>Places and lists</h2>
        <p className={p}>
          Map data comes from OpenStreetMap contributors via OpenFreeMap and Photon. Hot Lists show each site's source, and some locations are marked as
          contested or approximate. Check details such as locations, opening times and access with official sources before you travel.
        </p>

        <h2 className={h2}>Liability</h2>
        <p className={p}>
          To the extent the law allows, Stamped and its maintainer aren't liable for lost data, travel decisions, or other losses arising from using the
          service.
        </p>

        <h2 className={h2}>Ending your account</h2>
        <p className={p}>You can delete your account at any time in Settings, which removes your data as described in the Privacy page.</p>

        <h2 className={h2}>Changes</h2>
        <p className={p}>These terms may be updated; the date above shows the latest version. Continuing to use Stamped after a change means you accept it.</p>

        {CONTACT_EMAIL && (
          <>
            <h2 className={h2}>Contact</h2>
            <p className={p}>
              Questions: <a href={`mailto:${CONTACT_EMAIL}`} className="text-text underline underline-offset-2">{CONTACT_EMAIL}</a>
            </p>
          </>
        )}
        <p className="mt-12 text-sm text-muted">
          See also the <a href="/privacy" className="text-text underline underline-offset-2">Privacy page</a>.
        </p>
      </article>
    </main>
  )
}
