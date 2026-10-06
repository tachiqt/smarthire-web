'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

/** SVG-safe palette — CSS variables often render as black in Recharts fills. */
export const ANALYTICS_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#f97316',
  '#6366f1',
  '#14b8a6',
  '#ef4444'
];

export const LINE_COLORS = {
  primary: '#2563eb',
  secondary: '#059669',
  tertiary: '#7c3aed',
  quaternary: '#d97706'
};

const tooltipStyle = {
  borderRadius: '12px',
  border: '1px solid hsl(var(--border))',
  background: 'hsl(var(--card))',
  color: 'hsl(var(--foreground))',
  boxShadow: '0 8px 24px rgba(0,0,0,0.08)'
};

export function normalizeTrendData(
  data: Array<{ month: string; count: number }> | undefined
) {
  if (!data?.length) {
    return [{ month: 'No data yet', count: 0 }];
  }
  return data.map(row => ({
    month: row.month,
    count: Number(row.count) || 0
  }));
}

export function AnalyticsLineChart({
  data,
  dataKey = 'count',
  stroke = LINE_COLORS.primary,
  emptyMessage = 'No trend data for this period yet.'
}: {
  data: Array<{ month: string; count: number }>;
  dataKey?: string;
  stroke?: string;
  emptyMessage?: string;
}) {
  const series = normalizeTrendData(data);
  const hasValues = series.some(row => row.count > 0);

  if (!hasValues) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const maxCount = Math.max(...series.map(row => row.count), 1);
  const denseLabels = series.length > 6;

  const formatMonthTick = (value: string) => {
    const match = String(value).match(/^([A-Za-z]{3})\w*\s+(\d{4})$/);
    if (match) return `${match[1]} '${match[2].slice(-2)}`;
    return String(value).length > 9 ? `${String(value).slice(0, 9)}…` : value;
  };

  return (
    <ResponsiveContainer width="100%" height={denseLabels ? 300 : 280}>
      <LineChart
        data={series}
        margin={{
          top: 12,
          right: 16,
          left: 4,
          bottom: denseLabels ? 52 : 12
        }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
          angle={denseLabels ? -40 : 0}
          textAnchor={denseLabels ? 'end' : 'middle'}
          height={denseLabels ? 52 : 32}
          tick={{ fontSize: 10, fill: '#64748b' }}
          tickFormatter={formatMonthTick}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={40}
          domain={[0, Math.ceil(maxCount * 1.15)]}
          tick={{ fontSize: 11, fill: '#64748b' }}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value: number) => [value, 'Count']}
          labelFormatter={label => String(label)}
        />
        <Line
          type="monotone"
          dataKey={dataKey}
          name="Count"
          stroke={stroke}
          strokeWidth={3}
          dot={{
            r: 5,
            fill: stroke,
            stroke: '#ffffff',
            strokeWidth: 2
          }}
          activeDot={{ r: 7, fill: stroke, stroke: '#fff', strokeWidth: 2 }}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AnalyticsPieChart({
  data,
  nameKey = 'name',
  valueKey = 'value'
}: {
  data: Array<{ name: string; value: number }>;
  nameKey?: string;
  valueKey?: string;
}) {
  if (!data.length || data.every(item => item.value <= 0)) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
        No distribution data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={58}
          outerRadius={96}
          paddingAngle={3}
          dataKey={valueKey}
          nameKey={nameKey}
          label={({ percent }) =>
            (percent ?? 0) >= 0.06 ? `${((percent ?? 0) * 100).toFixed(0)}%` : ''
          }
          labelLine={false}>
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={ANALYTICS_COLORS[index % ANALYTICS_COLORS.length]}
              stroke="#ffffff"
              strokeWidth={2}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value: number, _name, item) => [
            value,
            item?.payload?.name || 'Count'
          ]}
        />
        <Legend
          wrapperStyle={{ fontSize: 12, color: '#475569' }}
          formatter={value => String(value)}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

/** Vertical column bar chart — best for ranked top-N lists. */
export function AnalyticsTopJobsBarChart({
  data
}: {
  data: Array<{ name: string; value: number; fullTitle?: string }>;
}) {
  if (!data.length) {
    return (
      <div className="flex h-[360px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
        No job application data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={360}>
      <BarChart
        data={data}
        margin={{ top: 12, right: 16, left: 8, bottom: 72 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 10, fill: '#64748b' }}
          interval={0}
          angle={-32}
          textAnchor="end"
          height={72}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#64748b' }}
          label={{
            value: 'Applications',
            angle: -90,
            position: 'insideLeft',
            fill: '#64748b',
            style: { fontSize: 11 }
          }}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value: number) => [value, 'Applications']}
          labelFormatter={(_, payload) =>
            payload?.[0]?.payload?.fullTitle || payload?.[0]?.payload?.name || ''
          }
        />
        <Bar dataKey="value" name="Applications" radius={[6, 6, 0, 0]} maxBarSize={48}>
          {data.map((_, index) => (
            <Cell
              key={`job-bar-${index}`}
              fill={ANALYTICS_COLORS[index % ANALYTICS_COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AnalyticsBarChart({
  data,
  layout = 'vertical'
}: {
  data: Array<{ name: string; value: number }>;
  layout?: 'vertical' | 'horizontal';
}) {
  const vertical = layout === 'vertical';

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={data}
        layout={vertical ? 'vertical' : 'horizontal'}
        margin={
          vertical
            ? { top: 8, right: 16, left: 80, bottom: 8 }
            : { top: 8, right: 16, left: 8, bottom: 64 }
        }>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        {vertical ? (
          <>
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
            <YAxis
              type="category"
              dataKey="name"
              width={76}
              tick={{ fontSize: 11, fill: '#64748b' }}
            />
          </>
        ) : (
          <>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#64748b' }}
              interval={0}
              angle={-18}
              textAnchor="end"
              height={60}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
          </>
        )}
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]}>
          {data.map((_, index) => (
            <Cell
              key={`bar-${index}`}
              fill={ANALYTICS_COLORS[index % ANALYTICS_COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function toPieData<T extends Record<string, unknown>>(
  rows: T[],
  labelKey: keyof T,
  valueKey: keyof T,
  limit = 6
) {
  const sorted = [...rows].sort(
    (a, b) => Number(b[valueKey] || 0) - Number(a[valueKey] || 0)
  );
  const top = sorted.slice(0, limit);
  const rest = sorted.slice(limit);
  const otherSum = rest.reduce((sum, row) => sum + Number(row[valueKey] || 0), 0);
  const result = top.map(row => ({
    name: String(row[labelKey] || 'Unknown'),
    value: Number(row[valueKey] || 0)
  }));
  if (otherSum > 0) {
    result.push({ name: 'Other', value: otherSum });
  }
  return result;
}
