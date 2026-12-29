import { Logo } from './Logo'
import { CONTACT_EMAIL, LEGAL_UPDATED as UPDATED, useTitle } from './legal'

const h2 = 'mt-10 font-display text-2xl'
const p = 'mt-3 leading-relaxed text-muted'
const li = 'leading-relaxed text-muted'

/** Public: reachable signed in or out (AuthGate lets /privacy through). Plain description of what the app does. */
export default function PrivacyPage() {
  useTitle('Privacy')
  return (
    <main className="h-full overflow-auto">
      <article className="mx-auto max-w-2xl px-6 py-12 md:py-16">
        <a href="/" className="inline-block rounded outline-none focus-visible:ring-2 focus-visible:ring-visited">
          <Logo />
          <span className="sr-only">Stamped home</span>
        </a>
        <h1 className="mt-10 font-display text-4xl">Privacy</h1>
        <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>

        <p className={p}>
          Stamped is a private travel atlas. Your places, photos and notes are visible only to you, unless you choose to share a journey or your atlas
          through a link (see below). There are no ads, no analytics or tracking scripts, and nothing is sold.
        </p>

        <h2 className={h2}>What is stored</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li className={li}>Your account: email address, and if you sign in with Google, the name and profile picture Google provides.</li>
          <li className={li}>What you add: places, visits and their dates, wishlist notes, journeys, memories, followed lists and settings.</li>
          <li className={li}>
            Photos you upload, with details read from the file in your browser: when it was taken and, if the photo contains it, the GPS location.
          </li>
          <li className={li}>
            Error reports: if the app crashes while you're signed in, it records the error message, the page's address (with share links removed) and
            your browser's name and version, so the bug can be fixed. They contain nothing you entered, nobody can read them back through the app, and
            they're deleted with your account.
          </li>
        </ul>

        <h2 className={h2}>Where it is stored</h2>
        <p className={p}>
          In a Supabase database and private file storage hosted on AWS in Mumbai <span className="whitespace-nowrap">(ap-south-1)</span>. Every row and file is locked to your account by the database
          itself. Photos are shown through temporary links that expire after one hour.
          To keep the app usable without a connection, this browser also stores copies of your place list and Hot List progress (names, locations
          and status, no photos), deleted when you sign out. Visits you record while offline wait in this browser until they're sent, even if you
          sign out first, so they're never lost.
        </p>

        <h2 className={h2}>Google User Data &amp; Limited Use</h2>
        <p className={p}>
          If you choose to sign in with Google, Stamped accesses only the basic profile information Google shares (your email address, name, and
          profile picture) to create and authenticate your private account.
        </p>
        <p className={p}>
          If you opt in to connecting Google Drive in Settings → Photo uploads, Stamped requests only the narrow non-sensitive{' '}
          <code className="text-text">https://www.googleapis.com/auth/drive.file</code> scope. With this permission, Stamped can create and access
          only the photo files it uploads to a dedicated <span className="text-text">Stamped Photos</span> folder in your own Drive. Stamped cannot
          read, list, modify, or delete any other files in your Google Drive.
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li className={li}>
            <span className="text-text">How tokens are handled:</span> your Google Drive access token is held temporarily in memory and browser{' '}
            <code className="text-text">sessionStorage</code> only (never saved to our database or <code className="text-text">localStorage</code>)
            and is cleared immediately when you sign out or disconnect Drive.
          </li>
          <li className={li}>
            <span className="text-text">No sharing or advertising:</span> Stamped never sells, rents, or transfers Google user data to third parties
            except as strictly needed to provide the app (your own Supabase account storage), and never uses it for advertising, creditworthiness,
            or training AI models.
          </li>
          <li className={li}>
            <span className="text-text">Retention &amp; deletion:</span> Google profile data is kept only while your Stamped account exists and is
            removed immediately when you delete your account in Settings. You can revoke Stamped's Google access at any time from your Google
            Account Permissions page.
          </li>
        </ul>
        <p className={p}>
          Stamped's use and transfer to any other app of information received from Google APIs will adhere to the{' '}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noreferrer"
            className="text-text underline underline-offset-2"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>

        <h2 className={h2}>Services that see some of your activity</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li className={li}>Supabase: stores your data and handles sign-in.</li>
          <li className={li}>Google: only if you choose “Continue with Google” or connect Google Drive for original photo storage.</li>
          <li className={li}>Ola Maps, LocationIQ, and Photon by Komoot (photon.komoot.io): receive place-search text (via our server proxy or directly).</li>
          <li className={li}>OpenFreeMap (tiles.openfreemap.org) and Esri / ArcGIS (server.arcgisonline.com): serve map and satellite tiles, so they see which areas you view.</li>
          <li className={li}>Vercel: hosts the website and keeps standard request logs, such as IP addresses.</li>
        </ul>
        <p className={p}>Each of these services, like any website you visit, can see your IP address.</p>

        <h2 className={h2}>Your choices</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li className={li}>
            Journey links are off by default. If you create a read-only link to a journey, anyone who has the link can see that journey's name, dates and stops,
            nothing else, until the link expires or you turn it off. A public atlas link, also off by default, shows only the name and location of the places you've visited and
            your progress through the Hot Lists you follow (no dates, notes or photos), until you turn it off.
          </li>
          <li className={li}>Download everything (data, spreadsheets and original photos) from Settings → Download my data.</li>
          <li className={li}>
            Delete your account from Settings. This removes your login, every place, visit, journey and memory, and your photo files at once. Copies may remain
            in the hosting provider's backups for a limited time.
          </li>
        </ul>

        {CONTACT_EMAIL && (
          <>
            <h2 className={h2}>Contact</h2>
            <p className={p}>
              Questions or requests: <a href={`mailto:${CONTACT_EMAIL}`} className="text-text underline underline-offset-2">{CONTACT_EMAIL}</a>
            </p>
          </>
        )}
        <p className="mt-12 text-sm text-muted">
          See also the <a href="/terms" className="text-text underline underline-offset-2">Terms of use</a>.
        </p>
      </article>
    </main>
  )
}
