# TrakAngel

Build a production-quality web application called TrackSave (make the name easy to change later).

PRODUCT CONCEPT

TrackSave is a fast, minimal web app for converting legitimately accessible audio/media into high-quality MP3 files.

The core experience should feel extremely simple:

User pastes a Spotify, YouTube, or supported media URL.

App analyzes the URL.

Display the detected track, video, album, or playlist with artwork, title, artist/creator, duration, and source.

If the source is a Spotify link, use Spotify metadata to identify the track/playlist but DO NOT attempt to download or rip Spotify's protected audio. Only obtain audio from sources where downloading is authorized.

For supported downloadable/user-authorized media, allow conversion to MP3.

User chooses audio quality.

User clicks Download MP3.

Show conversion progress and provide the finished file.

The interface should make this process feel almost instantaneous.

Include a small notice that users should only download or convert media they own or have permission to use.

DESIGN DIRECTION

The site needs to feel like a professionally designed consumer music product — NOT an AI-generated SaaS template.

Avoid:

excessive gradients

giant rounded cards everywhere

glassmorphism

glowing neon borders

excessive pills

generic AI-generated illustrations

purple/blue AI SaaS aesthetic

excessive shadows

oversized hero text

unnecessary dashboard-style UI

Use:

strong typography

lots of whitespace

subtle borders

restrained border radius

excellent spacing

intentional hierarchy

smooth micro-interactions

high-quality album artwork

small purposeful animations

Visual inspiration should come from the simplicity and polish of Spotify, Linear, Apple Music, Vercel, and modern music utilities without directly copying any of them.

The website should feel like it was designed manually by an experienced product designer.

COLOR SYSTEM

Use a primarily dark interface.

Background:
#0B0B0C

Elevated surface:
#141416

Secondary surface:
#1B1B1E

Primary text:
#F5F5F5

Secondary text:
#99999F

Borders:
rgba(255,255,255,0.08)

Primary accent:
#1ED760

Use the green accent sparingly for:

primary CTA

successful conversion

active states

tiny visual accents

Do NOT cover the website in green.

TYPOGRAPHY

Use a clean modern sans-serif such as Inter or Geist.

Typography should feel compact and premium.

Hero heading:
approximately 52–64px desktop
bold but not overly heavy
tight letter spacing

Mobile:
approximately 38–44px

Body text:
16–18px
muted color
comfortable line height

Avoid unnecessarily huge headings.

HOMEPAGE

Create a minimal top navigation.

Left:
simple TrackSave wordmark/logo

Right:
How it works
FAQ
Theme toggle if appropriate

Do not clutter the navigation.

Hero section should be centered vertically near the upper portion of the page.

Headline:

"Your music. Your MP3."

Subheadline:

"Paste a link and convert supported audio to a high-quality MP3."

Below this, create the main URL input.

The input is the visual focus of the entire homepage.

Large horizontal input:
"Paste a Spotify or YouTube link..."

Place a Paste button inside or immediately beside the field.

Primary button:
"Find Track"

Allow Enter to submit.

When a valid URL is pasted, automatically recognize the source and show a small Spotify or YouTube icon inside the input.

Do not make the input look like a giant floating rounded AI prompt box.

Use approximately 10–12px corner radius.

Below the input, show understated text:

"Spotify • YouTube • More sources coming soon"

LOADING EXPERIENCE

After submitting a link, don't immediately navigate away.

Transform the input area into a loading state.

Show messages such as:

"Finding your track..."
"Loading track details..."

Use a subtle animated waveform/equalizer rather than a generic spinner where appropriate.

Transitions should feel smooth and fast.

SINGLE TRACK RESULT

Once a track is found, display a compact music result card.

Layout:

[Album Artwork]

Track Name
Artist Name
Album • Year
Duration

Spotify/YouTube source badge

On the right/bottom:
Audio Quality selector
Download MP3 button

Quality options:

128 kbps
192 kbps
256 kbps
320 kbps

Default:
320 kbps

Make 320 kbps subtly labeled "Best".

The artwork should be approximately 80–100px square on desktop.

Avoid making the result card unnecessarily large.

PLAYLIST EXPERIENCE

If the URL represents a playlist, display:

Playlist artwork
Playlist title
Creator
Number of tracks

Then show the tracks in a clean table/list.

Columns:

Track
Artist
Duration
Download

Include:

"Download All"

and

"Select All"

Allow users to select individual tracks.

For large playlists, keep the interface responsive and performant.

Display conversion/download progress per track.

Example:

01 Midnight Drive Artist Name 3:42 Download
02 Another Song Artist Name 4:01 Download
03 Last Summer Artist Name 2:58 Download

Keep this visually closer to a music library than a SaaS data table.

DOWNLOAD EXPERIENCE

When conversion begins, change the button state:

"Converting..."

Show an elegant inline progress indicator.

Possible stages:

Preparing
Converting
Adding metadata
Ready

When complete, change the button to:

"Download MP3"

Use the green accent for the successful state.

If multiple tracks are converted, provide a clear way to download completed files.

Only offer ZIP downloads if the backend implementation supports creating them reliably.

METADATA

When legally/technically available, embed appropriate metadata in generated MP3s:

Track title
Artist
Album
Album artwork
Track number
Year

Preserve high-quality cover artwork.

Sanitize filenames.

Example filename:

Artist - Track Name.mp3

ERROR STATES

Create polished errors for:

Invalid URL
Unsupported URL
Track unavailable
Private playlist
Age/region restricted media
Conversion failure
Network failure
Audio source not legally downloadable

Example:

"We couldn't process this link."

Then provide a short explanation and:

"Try another link"

Errors should be helpful rather than technical.

HOW IT WORKS

Below the converter, create a very simple three-step section.

01
Paste

"Paste a link to your track or playlist."

02
Convert

"We'll identify the media and prepare an MP3 when downloading is permitted."

03
Download

"Save the finished MP3 to your device."

Use typography and small icons rather than three giant cards.

FEATURES

Create a restrained feature section highlighting:

High-quality MP3
Metadata & artwork
Playlist support
Fast conversion
No unnecessary account
Mobile friendly

Do NOT use six identical oversized feature cards.

Use a tasteful grid with thin dividers.

FAQ

Include:

"What links are supported?"

"Can I convert Spotify songs?"

"Can I download playlists?"

"What audio quality is available?"

"Does TrackSave store my files?"

"Is TrackSave free?"

For the Spotify answer, clearly explain that Spotify links can be used for metadata/identification, but the app does not bypass Spotify DRM or download protected Spotify audio.

Add a copyright/permissions FAQ explaining that users are responsible for ensuring they have the right to download or convert the media.

FOOTER

Minimal footer.

TrackSave logo/name

Links:
Terms
Privacy
Copyright
Contact

Small copyright line.

Avoid a giant multi-column corporate footer.

MOBILE

Mobile experience is extremely important.

On mobile:

full-width URL field

large tap targets

compact track cards

artwork around 64–72px

sticky Download button where useful

playlist rows optimized for small screens

The app should feel like a native music utility on iPhone and Android.

INTERACTIONS

Add subtle micro-interactions:

Button press feedback
Input focus transition
Result card entrance
Artwork fade-in
Progress animations
Success check animation
Copy/paste feedback

Animations should be approximately 150–250ms.

No excessive page animation.

TECH STACK

Use:

React
TypeScript
Tailwind CSS
Supabase if persistent backend/database functionality is required

Structure the project cleanly and use reusable components.

Suggested components:

Navbar
URLInput
SourceIcon
TrackResult
PlaylistResult
TrackRow
QualitySelector
DownloadButton
ConversionProgress
ErrorState
HowItWorks
FAQ
Footer

Keep API/service logic separated from UI components.

BACKEND ARCHITECTURE

Build the frontend so media providers are modular.

Create a provider architecture such as:

providers/
spotify
youtube
directMedia

Each provider should expose normalized metadata to the UI.

Normalized track model should contain fields such as:

id
title
artist
album
artwork
duration
source
sourceUrl
downloadEligible

For Spotify:
Use Spotify's authorized API/integration for metadata only.

Do not attempt to circumvent Spotify DRM, authentication restrictions, or protected streams.

For YouTube or other sources:
Only enable MP3 conversion when downloading the underlying media is permitted and technically supported.

Design the conversion backend as a separate service/API so it can later be swapped without redesigning the frontend.

Do not fake successful conversions.

If a real conversion backend isn't configured yet, implement a clearly separated development/demo adapter rather than pretending files have been downloaded.

SECURITY

Validate all URLs server-side.

Never pass arbitrary URLs directly to shell commands.

Protect against:
SSRF
command injection
malformed URLs
oversized files
abusive requests

Use rate limiting on conversion endpoints.

Sanitize filenames and metadata.

Do not expose API keys to the browser.

Keep Spotify/API credentials server-side.

Use environment variables.

SEO

Add appropriate metadata for:

Title:
TrackSave — Convert Audio to MP3

Description:
Convert supported audio and media links into high-quality MP3 files.

Create proper Open Graph metadata.

Use semantic HTML.

Make pages fast and accessible.

PAGES

Build:

/
Homepage + converter

/faq
Expanded FAQ

/terms
Terms of Service placeholder

/privacy
Privacy Policy placeholder

/copyright
Copyright/DMCA information and takedown contact placeholder

IMPORTANT PRODUCT DETAILS

Do not require registration for the basic conversion experience.

Do not add:
pricing tables
testimonials
fake reviews
fake download counters
fake user counts
"trusted by thousands"
AI chatbot
dashboard sidebar
newsletter popup
cookie popup unless actually required
unnecessary onboarding

The product should feel focused.

The entire point of the interface is:

PASTE LINK → FIND MEDIA → CONVERT IF ELIGIBLE → DOWNLOAD

Every design decision should reinforce that flow.

Before finishing, review the UI and remove anything that looks like a generic AI-generated landing page.

Prioritize:
simplicity
speed
trust
excellent typography
music-focused visuals
polished interactions
mobile UX

The final result should look like a real consumer product that could launch publicly, not a template or hackathon project.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5f34be7b-fd75-4687-8a51-e56fef88b1fb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
