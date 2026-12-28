/** 128 random bits, base64url. Only its SHA-256 is saved; the link itself is shown once and never stored. */
export async function newToken() {
  const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))
  return { token, hash: Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('') }
}
