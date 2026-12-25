const ROWS = 15;
const OPTIONS = ["A", "B", "C", "D"];
// One character per question; "-" is left blank.
const MARKED = "DDDCABA-DBDACAAD-BCBD---------";

/** Decorative answer sheet used beside the headline. */
export function OmrSheet() {
  return (
    <svg viewBox="0 0 520 560" aria-hidden="true" className="block w-full">
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={12 + i * 53} y={14} width={22} height={9} className="fill-ink" />
      ))}
      {Array.from(MARKED, (marked, i) => {
        const x = 20 + Math.floor(i / ROWS) * 250;
        const y = 62 + (i % ROWS) * 33;
        return (
          <g key={i}>
            {(i % ROWS) % 2 === 0 && (
              <rect x={x - 8} y={y - 16} width={236} height={33} className="fill-tint" />
            )}
            <text x={x + 22} y={y + 5} textAnchor="end" className="fill-ink text-[14px] font-semibold">
              {i + 1}
            </text>
            {OPTIONS.map((option, k) => {
              const cx = x + 62 + k * 44;
              // Filled bubbles are tilted ovals, so they look marked by hand.
              return option === marked ? (
                <ellipse
                  key={option}
                  cx={cx}
                  cy={y}
                  rx={11.6}
                  ry={10.7}
                  transform={`rotate(${((i * 37) % 29) - 14} ${cx} ${y})`}
                  className="fill-pen"
                />
              ) : (
                <g key={option}>
                  <circle cx={cx} cy={y} r={10.5} strokeWidth={1.2} className="fill-white stroke-rose" />
                  <text x={cx} y={y + 4} textAnchor="middle" className="fill-rose text-[11px]">
                    {option}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <path d="M257 40V546" className="stroke-rose" />
    </svg>
  );
}
