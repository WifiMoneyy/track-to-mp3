# Add Spotify cover art to MP3 downloads

## What will change
- Send the Spotify track’s title, artist, album, year, and artwork URL through the existing conversion flow.
- Add an ID3 metadata tag at the beginning of each Spotify-sourced MP3 so music players display the cover art and track details.
- Keep YouTube-link downloads unchanged and retain the current clean filename.

## Safety and reliability
- Accept artwork only from Spotify’s trusted image host over HTTPS.
- Limit artwork size and download time so an unavailable image cannot stall the MP3 download.
- If artwork cannot be fetched, deliver the MP3 with text metadata instead of failing the download.
- Prepend the tag as a stream, avoiding loading long MP3 files into memory.

## Verification
- Check type safety and test a Spotify conversion through the download endpoint.
- Confirm the resulting MP3 contains ID3 title, artist, album, year, and embedded cover-art frames.
