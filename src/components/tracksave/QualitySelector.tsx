import { BITRATES, type Bitrate } from "@/lib/media/types";

interface Props {
  value: Bitrate;
  onChange: (value: Bitrate) => void;
  disabled?: boolean;
}

export function QualitySelector({ value, onChange, disabled }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Audio quality"
      className="inline-flex items-center rounded-[9px] border border-border bg-secondary p-0.5"
    >
      {BITRATES.map((rate) => {
        const active = rate === value;
        return (
          <button
            key={rate}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(rate)}
            className={`relative rounded-[7px] px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-150 disabled:opacity-50 ${
              active
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {rate}
            {rate === 320 && (
              <span className={`ml-1 text-[10px] ${active ? "text-primary" : "text-muted-foreground"}`}>
                Best
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
