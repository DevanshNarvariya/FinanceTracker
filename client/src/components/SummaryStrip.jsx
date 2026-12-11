export default function SummaryStrip({ items, ariaLabel = 'Summary' }) {
  const gridCols = items.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3';

  return (
    <section aria-label={ariaLabel} className="bg-surface border border-outline rounded-lg">
      <div className={`grid grid-cols-1 ${gridCols} divide-y md:divide-y-0 md:divide-x divide-outline`}>
        {items.map((item) => (
          <div key={item.label} className="px-6 py-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              {item.label}
            </span>
            <p
              className={`font-display text-display-lg-mobile md:text-display-lg tabular-nums ${
                item.valueClass || 'text-on-surface'
              }`}
            >
              {item.value}
            </p>
            {item.subtext ? (
              <span className="font-body text-body-sm text-on-surface-variant">
                {item.subtext}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
