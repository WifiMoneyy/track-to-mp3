import { AlertCircle } from "lucide-react";

import { ERROR_COPY, type MediaErrorCode } from "@/lib/media/types";

export function ErrorState({
  code,
  detail,
  onRetry,
}: {
  code: MediaErrorCode;
  detail?: string;
  onRetry: () => void;
}) {
  const copy = ERROR_COPY[code];
  return (
    <div className="animate-rise rounded-[12px] border border-border bg-card p-5">
      <div className="flex gap-3">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">{copy.title}</h2>
          <p className="mt-1 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
            {detail ?? copy.body}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex h-9 items-center rounded-[9px] border border-border px-3.5 text-[13px] font-medium transition-colors duration-150 hover:bg-secondary"
          >
            Try another link
          </button>
        </div>
      </div>
    </div>
  );
}
