# TrackSave — build plan

A fast, minimal dark-mode web app: paste a link, see the track or playlist, convert eligible audio to MP3.

## Decisions locked in

- Downloads run through a clearly labeled **demo adapter** — the UI shows the full conversion flow but never claims a real file was produced. Swapping in a real conversion service later touches one module.
- **Spotify**: provider is built and ready, but shows an honest "Spotify lookup isn't configured yet" message until credentials are added. Metadata only — never any attempt at protected Spotify audio.
- **YouTube**: public oEmbed lookup, no credentials needed (title, creator, thumbnail; duration not available from this source, so it's hidden rather than faked).

## Pages

- `/` — hero, link input, results, how it works, features, FAQ preview
- `/faq` — full FAQ
- `/terms`, `/privacy`, `/copyright` — placeholder legal pages with real structure

## Home flow

1. **Hero** — "Your music. Your MP3." with the subheadline and, directly below, the link field as the single visual focus (~11px radius, Paste button inline, "Find Track" primary action, Enter submits). A small Spotify or YouTube mark appears in the field once the pasted link is recognized. Understated line beneath: "Spotify • YouTube • More sources coming soon".
2. **Loading** — the field itself becomes the loading state with an animated equalizer and rotating copy ("Finding your track…", "Loading track details…"). No page jump.
3. **Single track** — compact card: ~88px artwork, title, artist, album • year, duration, source badge, quality selector (128/192/256/320, default 320 marked "Best"), Download MP3.
4. **Playlist** — artwork, title, creator, track count, then a music-library-style list (track / artist / duration / download) with per-row selection, Select All, Download All, and per-row progress. Long lists stay smooth via windowed rendering.
5. **Conversion states** — Preparing → Converting → Adding metadata → Ready, inline, with the green accent only on success.
6. **Errors** — plain-language states for invalid link, unsupported source, unavailable media, private playlist, restricted media, conversion failure, network failure, and not-downloadable audio, each with "Try another link".

Below the converter: three-step "How it works" (typography and small icons, not cards), a restrained feature grid with thin dividers, and the FAQ.

## Look and feel

Dark: background #0B0B0C, surfaces #141416 / #1B1B1E, text #F5F5F5 / #99999F, hairline borders, #1ED760 used sparingly for the primary action, success, and active states. Inter, compact and tight; hero ~56px desktop / ~40px mobile. Restrained radii, minimal shadow, no gradients or glass. Micro-interactions at 150–250ms: press feedback, focus transition, card entrance, artwork fade-in, progress, success check, copy feedback.

Mobile gets full-width input, large tap targets, 68px artwork, condensed playlist rows, and a sticky download action where it helps.

## Permissions notice

A quiet line near the converter plus a dedicated FAQ entry: users are responsible for only converting media they own or have permission to use. The Spotify FAQ states plainly that Spotify links are used for identification only and no DRM is bypassed.

## Technical notes

- Provider modules (`spotify`, `youtube`, `directMedia`) each return one normalized shape: `id, title, artist, album, artwork, duration, source, sourceUrl, downloadEligible`. UI only ever sees the normalized model.
- All URL parsing, host allow-listing, and provider calls happen server-side (TanStack server functions); nothing is passed to a shell, no credentials reach the browser, and conversion requests are rate limited per client.
- Conversion sits behind a single adapter interface. The demo adapter simulates staged progress and is labeled as such in the UI; a real service drops in without frontend changes.
- Filenames sanitized to `Artist - Track Name.mp3`; metadata and artwork embedding are wired through the adapter contract so a real backend can fulfill them.
- Brand name lives in one config constant so renaming TrackSave is a one-line change.
- Per-page titles, descriptions, Open Graph and Twitter tags; semantic HTML and keyboard-accessible controls throughout.

## Not included, deliberately

No pricing, testimonials, counters, chatbot, dashboard, newsletter or cookie popups, accounts, or onboarding.
