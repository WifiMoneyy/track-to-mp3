import { BRAND } from "@/config/brand";

const STEPS = [
  { n: "01", title: "Paste", body: "Paste a link to your track or playlist." },
  {
    n: "02",
    title: "Convert",
    body: "We'll identify the media and prepare an MP3 when downloading is permitted.",
  },
  { n: "03", title: "Download", body: "Save the finished MP3 to your device." },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-border pt-10">
      <h2 className="text-[13px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        How it works
      </h2>
      <ol className="mt-6 grid gap-8 sm:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.n}>
            <span className="text-[12px] tabular-nums text-primary">{step.n}</span>
            <h3 className="mt-1.5 text-[16px] font-semibold tracking-[-0.01em]">{step.title}</h3>
            <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FEATURES = [
  { title: "High-quality MP3", body: "Up to 320 kbps, with 320 as the default." },
  { title: "Metadata & artwork", body: "Title, artist, album, year and cover art embedded." },
  { title: "Playlist support", body: "Pick individual tracks or queue the whole list." },
  { title: "Fast conversion", body: "Staged progress, no waiting on a page reload." },
  { title: "No account needed", body: "Paste a link and go. Nothing to sign up for." },
  { title: "Mobile friendly", body: "Built to feel native on a phone, not shrunk down." },
];

export function Features() {
  return (
    <section className="mt-16 border-t border-border pt-10">
      <h2 className="text-[13px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        What you get
      </h2>
      <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-border bg-[rgba(255,255,255,0.08)] sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-background p-5">
            <h3 className="text-[14.5px] font-semibold tracking-[-0.01em]">{f.title}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export const FAQ_ITEMS = [
  {
    q: "What links are supported?",
    a: `${BRAND.name} reads Spotify track, album and playlist links, YouTube video links, and direct audio file links. More sources are planned.`,
  },
  {
    q: "Can I convert Spotify songs?",
    a: "A Spotify link is used to identify the song — title, artist, album, year and artwork come from Spotify's official API. The audio comes from an external music service, never from Spotify's protected streams, and that service only provides a 30-second preview clip, not the full song. Only convert music you have the right to download.",
  },
  {
    q: "Can I download playlists?",
    a: "Yes, where the source lets us list the tracks. You can select individual tracks or the whole playlist, and each row shows its own conversion progress.",
  },
  {
    q: "What audio quality is available?",
    a: "128, 192, 256 and 320 kbps. 320 kbps is the default and the best of the four.",
  },
  {
    q: `Does ${BRAND.name} store my files?`,
    a: "No. Converted files are handed to your browser and not retained. We do not keep an archive of what you convert.",
  },
  {
    q: `Is ${BRAND.name} free?`,
    a: "Yes. There is no account, no paywall and no usage tier.",
  },
  {
    q: "Who is responsible for copyright?",
    a: "You are. Only convert media you own or have explicit permission to use. Converting copyrighted material without permission may be illegal where you live, and it is your responsibility to check.",
  },
];

export function FAQ({ items = FAQ_ITEMS }: { items?: typeof FAQ_ITEMS }) {
  return (
    <section id="faq" className="mt-16 scroll-mt-20 border-t border-border pt-10">
      <h2 className="text-[13px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        Questions
      </h2>
      <dl className="mt-6 divide-y divide-[rgba(255,255,255,0.08)] border-y border-border">
        {items.map((item) => (
          <div key={item.q} className="py-5">
            <dt className="text-[15px] font-semibold tracking-[-0.01em]">{item.q}</dt>
            <dd className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
              {item.a}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
