# TrakAngel

TrakAngel analyzes Spotify and YouTube links and prepares MP3s from supported sources. Convert only media you own or have permission to download. Spotify's Web API provides metadata. The conversion workflow looks for separately available audio through Apify.

## Deploy on Elysium

Install Docker Engine and the Docker Compose plugin, then run these commands on Elysium.

```sh
git clone --branch self-hosted --single-branch https://github.com/WifiMoneyy/track-to-mp3.git
cd track-to-mp3
(umask 077; cp .env.example .env)
```

Set the credentials in .env using the table below. Then build and start the service.

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f trakangel
```

By default the service is available at http://127.0.0.1:3000 on Elysium. Use a reverse proxy on Elysium for HTTPS and access control. You can also set TRAKANGEL_BIND_ADDRESS to Elysium's LAN IP for direct access from a trusted network. Restrict access to trusted users because conversions consume your Apify quota. Allow up to 130 seconds for synchronous upstream requests when configuring a reverse proxy.

For updates, run git pull --ff-only origin self-hosted, followed by docker compose up -d --build.

## Environment variables

| Variable | Purpose |
| --- | --- |
| APIFY_API_KEY | Apify API token. Required for conversions. The server sends it as a bearer token to https://api.apify.com/v2. |
| SPOTIFY_CLIENT_ID | Spotify developer app client ID. Required with the client secret for Spotify metadata. |
| SPOTIFY_CLIENT_SECRET | Spotify developer app client secret. |
| TRAKANGEL_BIND_ADDRESS | Optional Compose host interface. Defaults to 127.0.0.1. |
| TRAKANGEL_PORT | Optional Compose host port. Defaults to 3000. |

Copy the values from your Apify account and Spotify developer dashboard. Keep them in the ignored .env file or inject them into the Node process at runtime. The Docker build does not use them. Keep .env.example limited to empty values.

## Local development

Use Node.js 24 and npm. Create and fill .env as above.

```sh
npm ci
node --env-file=.env ./node_modules/vite/bin/vite.js dev
npm test
npm run lint
npm run build
node --env-file=.env .output/server/index.mjs
```

Nitro serves the production build on port 3000 by default. Stop the development server before starting the production server on the same port.

## Provider and deployment limits

- A usable Apify token needs access to the YouTube search and download actors. Actor availability, output formats, and usage costs are controlled by Apify and its actor publishers.
- Spotify playlist and album metadata depend on the Spotify Web API access granted to your developer app. YouTube playlist enumeration and arbitrary URL conversion are unavailable.
- Spotify conversions use Spotify track metadata to search YouTube. A sole close match from the artist’s Topic channel can start automatically. Multiple plausible matches and single matches with weaker evidence require confirmation. When there is no plausible match, use a direct YouTube link for audio you have permission to download.
- The YouTube download actor chooses the MP3 bitrate. Its current input schema has video resolution and output format settings, with no audio bitrate setting.
- Deploy one app instance. Match choices, running conversions, and download links are kept in memory and expire after 30 minutes. Restarting the service clears them.
