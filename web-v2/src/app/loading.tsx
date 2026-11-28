export default function Loading() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center gap-4" role="status" aria-live="polite">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="h-3 w-3 rounded-full bg-red motion-safe:animate-[blink_1s_steps(2)_infinite]" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
      <p className="label">Loading forecast…</p>
    </div>
  );
}
