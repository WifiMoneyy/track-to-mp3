import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ClipboardPaste } from "lucide-react";

import { detectSource } from "@/lib/media/parse";
import { SourceIcon } from "./SourceIcon";
import { Equalizer } from "./Equalizer";

const LOADING_MESSAGES = ["scanning link…", "resolving track data…", "finalizing…"];

interface Props {
  onSubmit: (url: string) => void;
  loading: boolean;
}

export function URLInput({ onSubmit, loading }: Props) {
  const [value, setValue] = useState("");
  const [pasted, setPasted] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const source = detectSource(value);

  useEffect(() => {
    if (!loading) {
      setMessageIndex(0);
      return;
    }
    const id = setInterval(
      () => setMessageIndex((i) => Math.min(i + 1, LOADING_MESSAGES.length - 1)),
      1100,
    );
    return () => clearInterval(id);
  }, [loading]);

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setValue(text.trim());
        setPasted(true);
        setTimeout(() => setPasted(false), 1200);
        inputRef.current?.focus();
      }
    } catch {
      inputRef.current?.focus();
    }
  }

  if (loading) {
    return (
      <div className="flex h-[52px] items-center gap-3 rounded-[11px] border border-border bg-card px-4 animate-fade">
        <Equalizer />
        <span className="font-mono text-[13px] tracking-[0.06em] text-muted-foreground">
          {LOADING_MESSAGES[messageIndex]}
          <span className="ml-0.5 inline-block h-[11px] w-[7px] translate-y-[1px] bg-primary animate-blink" aria-hidden="true" />
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
      className="flex flex-col gap-2.5 sm:flex-row"
    >
      <div className="relative flex h-[52px] flex-1 items-center rounded-[11px] border border-border bg-card transition-[border-color,box-shadow] duration-150 focus-within:border-white/20 focus-within:shadow-[0_0_0_3px_var(--ring)]">
        {source && (
          <span className="pl-4 text-muted-foreground animate-fade" aria-hidden="true">
            <SourceIcon source={source} />
          </span>
        )}
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          aria-label="Media link"
          placeholder="Paste a Spotify or YouTube link…"
          className="h-full w-full bg-transparent px-4 text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
          type="button"
          onClick={handlePaste}
          className="mr-2 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
        >
          {pasted ? <Check className="h-3.5 w-3.5 text-primary" /> : <ClipboardPaste className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{pasted ? "Pasted" : "Paste"}</span>
        </button>
      </div>
      <button
        type="submit"
        disabled={!value.trim()}
        className="inline-flex h-[52px] items-center justify-center gap-2 rounded-[11px] bg-primary px-6 text-[15px] font-semibold text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Find Track
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
