/** Domains the audio resolver is allowed to stream files from. */
const ALLOWED_SUFFIXES = ["zm.io.vn", "api.apify.com"];

export function isAllowedAudioHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return ALLOWED_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}
