import { useState } from "react";
import { Music2 } from "lucide-react";

export function Artwork({
  src,
  alt,
  className = "",
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[8px] border border-border bg-secondary ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`h-full w-full object-cover transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-muted-foreground">
          <Music2 className="h-1/3 w-1/3" />
        </span>
      )}
    </div>
  );
}
