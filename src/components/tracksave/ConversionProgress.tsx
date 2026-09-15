import { STAGE_LABEL, type ConversionStage } from "@/lib/conversion/adapter";

export function ConversionProgress({
  stage,
  progress,
}: {
  stage: ConversionStage;
  progress: number;
}) {
  if (stage === "idle") return null;
  return (
    <div className="flex items-center gap-2.5 animate-fade">
      <div className="h-[3px] w-24 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <span className="text-[12px] text-muted-foreground">{STAGE_LABEL[stage]}</span>
    </div>
  );
}

export function SuccessCheck() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4}>
      <path className="animate-draw" strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}
