// The cookie is an HMAC of the PIN, so changing SITE_PIN or SITE_SECRET signs everyone out.
export const COOKIE = 'gate';

export async function token(): Promise<string> {
  const { SITE_PIN, SITE_SECRET } = process.env;
  if (!SITE_PIN || !SITE_SECRET) throw new Error('Set SITE_PIN and SITE_SECRET'); // fail closed
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SITE_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(SITE_PIN));
  return Buffer.from(mac).toString('base64url');
}
