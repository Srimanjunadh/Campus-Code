// A college's name and logo as printed on its documents, such as the lab record's cover page.
// Each university (tenant) sets its own. The name printed may differ from the name the
// platform knows the university by, so it is kept apart (tenant.recordName), and the
// licence, which is bound to the tenant's own name, is not touched.

export const MAX_LOGO_BYTES = 300 * 1024;
export const MAX_BADGES_BYTES = 300 * 1024;
export const MAX_SIGNATURE_BYTES = 150 * 1024;
const MAX_NAME = 150;

const SIGNATURES = {
  png: b => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  jpeg: b => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
};

/**
 * Checks a name, logo and accreditation badges sent from the settings screen. `logo` and
 * `badges` (optional: one image of the college's accreditation badges, such as NAAC or NBA)
 * are each a data URL of a PNG or JPEG image, null to remove it, or undefined to keep the
 * one there is. Returns { branding } or { error }.
 */
export function cleanBranding({ name, logo, badges } = {}) {
  const cleanName = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (cleanName.length < 2) return { error: 'Type the college name.' };
  if (cleanName.length > MAX_NAME) return { error: `The college name can be at most ${MAX_NAME} characters.` };
  const branding = { name: cleanName };
  for (const [key, value, max, what] of [['logo', logo, MAX_LOGO_BYTES, 'The logo'], ['badges', badges, MAX_BADGES_BYTES, 'The accreditation badges']]) {
    if (value === undefined) continue;
    if (value === null || value === '') { branding[key] = null; continue; }
    const { image, error } = cleanImage(value, max, what);
    if (error) return { error };
    branding[key] = image;
  }
  return { branding };
}

/** A PNG or JPEG data URL no larger than maxBytes, checked down to its first bytes. */
export function cleanImage(dataUrl, maxBytes, what = 'The image') {
  const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+=*)$/.exec(String(dataUrl ?? ''));
  if (!m) return { error: `${what} must be a PNG or JPG image.` };
  const bytes = Buffer.from(m[2], 'base64');
  if (bytes.length > maxBytes) return { error: `${what} must be smaller than ${Math.round(maxBytes / 1024)} KB.` };
  if (!SIGNATURES[m[1]](bytes)) return { error: `${what} must be a PNG or JPG image.` };
  return { image: `data:image/${m[1]};base64,${m[2]}` };
}

/** The name, logo and accreditation badges a tenant prints on its documents. */
export function brandingOf(tenant) {
  return { name: tenant?.recordName || tenant?.name || '', logo: tenant?.logo || null, badges: tenant?.badges || null };
}
