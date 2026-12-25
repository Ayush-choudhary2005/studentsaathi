export function LoadingSpinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="wrap">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-3 border border-rose bg-white py-16"
      >
        <span
          aria-hidden="true"
          className="size-8 animate-spin rounded-full border-3 border-rose/30 border-t-pen"
        />
        <span className="text-base font-medium text-soft">{label}</span>
      </div>
    </div>
  );
}
