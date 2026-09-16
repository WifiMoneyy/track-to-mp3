export interface Mp3Metadata {
  title: string;
  artist: string;
  album?: string | null;
  year?: number | null;
}

interface CoverArt {
  bytes: Uint8Array;
  mimeType: string;
}

const encoder = new TextEncoder();

function synchsafe(value: number): Uint8Array {
  return Uint8Array.of(
    (value >> 21) & 0x7f,
    (value >> 14) & 0x7f,
    (value >> 7) & 0x7f,
    value & 0x7f,
  );
}

function concat(parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((total, part) => total + part.byteLength, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

function frame(id: string, payload: Uint8Array): Uint8Array {
  return concat([
    encoder.encode(id),
    synchsafe(payload.byteLength),
    Uint8Array.of(0, 0),
    payload,
  ]);
}

function textFrame(id: string, value: string | null | undefined): Uint8Array | null {
  const text = value?.trim();
  if (!text) return null;
  return frame(id, concat([Uint8Array.of(3), encoder.encode(text)]));
}

/** Builds an ID3v2.4 tag that can be prepended without reading the MP3 into memory. */
export function buildId3Tag(metadata: Mp3Metadata, cover?: CoverArt): Uint8Array {
  const frames = [
    textFrame("TIT2", metadata.title),
    textFrame("TPE1", metadata.artist),
    textFrame("TALB", metadata.album),
    textFrame("TDRC", metadata.year ? String(metadata.year) : null),
  ].filter((item): item is Uint8Array => item !== null);

  if (cover) {
    const picture = concat([
      Uint8Array.of(3),
      encoder.encode(cover.mimeType),
      Uint8Array.of(0, 3, 0),
      cover.bytes,
    ]);
    frames.push(frame("APIC", picture));
  }

  const body = concat(frames);
  return concat([encoder.encode("ID3"), Uint8Array.of(4, 0, 0), synchsafe(body.byteLength), body]);
}