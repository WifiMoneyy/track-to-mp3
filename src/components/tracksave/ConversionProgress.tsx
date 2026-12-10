import { STAGE_LABEL, type ConversionStage } from "@/lib/conversion/adapter";

export function ConversionProgress({
  stage,
  progress,
}: {
  stage: ConversionStage;
  progress?: number | undefined;
}) {
  return (
    <div className="flex flex-col items-end gap-1.5 text-right animate-fade">
      <span role="status" className="text-[12px] text-muted-foreground">
        {STAGE_LABEL[stage]}
      </span>
      <div
        role="progressbar"
        aria-label={STAGE_LABEL[stage]}
        aria-valuenow={progress === undefined ? undefined : Math.round(progress * 100)}
        className="h-[3px] w-24 overflow-hidden rounded-full bg-secondary"
      >
        {progress === undefined ? (
          <div className="h-full w-1/2 rounded-full bg-primary motion-safe:animate-[conversion-sweep_1.6s_ease-in-out_infinite_alternate]" />
        ) : (
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        )}
      </div>
    </div>
  );
}

export function SuccessCheck() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
    >
      <path
        className="animate-draw"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m5 12.5 4.5 4.5L19 7.5"
      />
    </svg>
  );
}
