export function Equalizer({ className = "" }: { className?: string }) {
  const bars = [0, 1, 2, 3, 4];
  return (
    <span className={`inline-flex h-4 items-end gap-[3px] ${className}`} aria-hidden="true">
      {bars.map((i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom rounded-full bg-primary"
          style={{
            height: "100%",
            animation: `ts-bar ${620 + i * 90}ms ease-in-out ${i * 70}ms infinite`,
          }}
        />
      ))}
    </span>
  );
}
