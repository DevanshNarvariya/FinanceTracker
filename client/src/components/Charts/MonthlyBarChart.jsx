import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatINR, formatMonthLabel, formatShortMonthOnly } from '../../utils/formatters';

function formatYAxis(value) {
  if (value === 0) return '₹0';
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-surface border border-outline rounded px-3 py-2 space-y-1">
      <div className="font-label text-label-md text-on-surface">
        {formatMonthLabel(row.month, true)}
      </div>
      <div className="font-body text-body-sm text-income tabular-nums">
        Income: {formatINR(row.income)}
      </div>
      <div className="font-body text-body-sm text-expense tabular-nums">
        Expenses: {formatINR(row.expense)}
      </div>
      <div className="font-body text-body-sm text-on-surface-variant border-t border-outline pt-1 tabular-nums">
        Net: {formatINR(row.net)}
      </div>
    </div>
  );
}

export default function MonthlyBarChart({ monthlyTrends = [] }) {
  const data = monthlyTrends.map((item) => ({
    ...item,
    label: formatShortMonthOnly(item.month),
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-income" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface-variant">Income</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-chart-charcoal" aria-hidden="true" />
          <span className="font-label text-label-md text-on-surface-variant">Expenses</span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={6}>
            <CartesianGrid vertical={false} stroke="#E5E5E3" />
            <XAxis
              dataKey="label"
              axisLine={{ stroke: '#D4D4D0' }}
              tickLine={false}
              tick={{ fill: '#6B7280', fontSize: 12, fontFamily: 'DM Sans' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={formatYAxis}
              width={56}
              tick={{ fill: '#6B7280', fontSize: 12, fontFamily: 'DM Sans' }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#FAFAF8' }} />
            <Bar
              dataKey="income"
              name="Income"
              fill="#15803D"
              radius={[3, 3, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="expense"
              name="Expenses"
              fill="#171717"
              radius={[3, 3, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
