import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { getCategoryColor } from '../../constants/categories';
import { formatINR } from '../../utils/formatters';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-surface border border-outline rounded px-3 py-2">
      <div className="font-label text-label-md text-on-surface">{item.category}</div>
      <div className="font-body text-body-sm text-on-surface-variant tabular-nums">
        {formatINR(item.total)} ({item.percentage}%)
      </div>
    </div>
  );
}

export default function CategoryDonutChart({ categoryTotals = [], totalExpenses = 0 }) {
  if (!categoryTotals.length || totalExpenses <= 0) {
    return (
      <div className="py-8 text-center">
        <p className="font-body text-body-sm text-on-surface-variant">
          No expense data recorded for this period yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="relative h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={categoryTotals}
              dataKey="total"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            >
              {categoryTotals.map((entry, idx) => (
                <Cell
                  key={entry.category}
                  fill={getCategoryColor(entry.category, idx)}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
            Spent
          </span>
          <span className="font-headline text-headline-md text-on-surface tabular-nums">
            {formatINR(totalExpenses)}
          </span>
        </div>
      </div>

      {/* Flat segmented horizontal bar */}
      <div
        className="w-full h-2.5 rounded-full overflow-hidden flex bg-surface-container"
        role="img"
        aria-label="Category spending breakdown bar"
      >
        {categoryTotals.map((item, idx) => (
          <div
            key={item.category}
            className="h-full"
            style={{
              width: `${item.percentage}%`,
              backgroundColor: getCategoryColor(item.category, idx),
            }}
            title={`${item.category}: ${formatINR(item.total)}`}
          />
        ))}
      </div>

      {/* Breakdown legend list */}
      <ul className="space-y-2.5">
        {categoryTotals.map((item, idx) => (
          <li key={item.category} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: getCategoryColor(item.category, idx) }}
                aria-hidden="true"
              />
              <span className="font-body text-body-sm text-on-surface truncate">
                {item.category}
              </span>
            </div>
            <div className="flex items-center gap-3 tabular-nums shrink-0">
              <span className="font-body text-body-sm text-on-surface-variant">
                {Math.round(item.percentage)}%
              </span>
              <span className="font-body text-body-sm font-medium text-on-surface min-w-[4.5rem] text-right">
                {formatINR(item.total)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
