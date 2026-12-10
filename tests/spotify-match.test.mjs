import assert from "node:assert/strict";
import test from "node:test";

import { matchSpotifyRecording } from "../src/lib/media/spotify-match.ts";

const recording = { title: "Night Drive", artists: ["The Signals"], duration: 200 };
const item = (overrides = {}) => ({
  id: "abcdefghijk",
  title: "Night Drive",
  channelName: "The Signals - Topic",
  duration: "3:20",
  ...overrides,
});

test("automatically chooses a unique exact Topic recording, deduplicating the same video", () => {
  const match = item();
  const result = matchSpotifyRecording(recording, [match, match, item({ title: "Night Driver" })]);
  assert.equal(result.matches.length, 1);
  assert.equal(result.automatic?.videoId, match.id);
});

test("rejects wrong artist, close title, wrong duration and malformed result", () => {
  const result = matchSpotifyRecording(recording, [
    item({ channelName: "The Signals Tribute" }),
    item({ title: "Night Drive Again" }),
    item({ duration: "3:26" }),
    item({ duration: "3:60" }),
    item({ id: "untrusted/id" }),
    item({ duration: undefined }),
  ]);
  assert.deepEqual(result.matches, []);
  assert.equal(result.automatic, undefined);
});

test("requires a choice even when one of multiple matches is stronger", () => {
  const result = matchSpotifyRecording(recording, [
    item({
      id: "lmnopqrstuv",
      title: "The Signals - Night Drive (Official Video)",
      channelName: "TheSignalsVEVO",
    }),
    item(),
  ]);
  assert.deepEqual(
    result.matches.map((match) => match.videoId),
    ["abcdefghijk", "lmnopqrstuv"],
  );
  assert.equal(result.automatic, undefined);
});

test("keeps single non-Topic, video, and near-duration matches manual", () => {
  for (const candidate of [
    item({ channelName: "The Signals" }),
    item({ title: "Night Drive (Official Music Video)" }),
    item({ duration: "3:24" }),
  ]) {
    const result = matchSpotifyRecording(recording, [candidate]);
    assert.equal(result.matches.length, 1);
    assert.equal(result.automatic, undefined);
  }
});

test("rejects alternate versions even at the right duration", () => {
  const alternatives = [
    "Live",
    "Acoustic",
    "2011 Remaster",
    "DJ Remix",
    "Radio Edit",
    "Cover",
    "Karaoke",
    "Slowed + Reverb",
  ];
  const result = matchSpotifyRecording(
    recording,
    alternatives.map((version) => item({ title: `Night Drive (${version})` })),
  );
  assert.deepEqual(result.matches, []);
});

test("preserves the exact requested recording version and remaster year", () => {
  const result = matchSpotifyRecording({ ...recording, title: "Night Drive - 2011 Remaster" }, [
    item({ title: "Night Drive [2011 Remastered]" }),
    item({ id: "lmnopqrstuv", title: "Night Drive (2020 Remastered)" }),
    item({ id: "01234567890" }),
  ]);
  assert.deepEqual(
    result.matches.map((match) => match.videoId),
    ["abcdefghijk"],
  );
});

test("requires confirmation for partial collaboration credit and a live album", () => {
  for (const target of [
    { ...recording, artists: ["The Signals", "Horizon"] },
    { ...recording, album: "Live at the Theatre" },
  ]) {
    const result = matchSpotifyRecording(target, [item()]);
    assert.equal(result.matches.length, 1);
    assert.equal(result.automatic, undefined);
  }
});

test("supports non-Latin titles without erasing distinctions in their spelling", () => {
  const target = { title: "夜のズーム", artists: ["音楽"], duration: 200 };
  const result = matchSpotifyRecording(target, [
    item({ title: "夜のズーム", channelName: "音楽 - Topic" }),
    item({ id: "lmnopqrstuv", title: "夜のスーム", channelName: "音楽 - Topic" }),
  ]);
  assert.equal(result.automatic?.videoId, "abcdefghijk");
});
