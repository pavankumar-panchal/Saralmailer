import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export type DonutSlice = { name: string; value: number; color: string };

/** Recharts donut — lazy-loaded so the chart library only downloads near the dashboard. */
export default function StatusDonut({ data }: { data: DonutSlice[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          innerRadius={64}
          outerRadius={95}
          paddingAngle={3}
          strokeWidth={0}
          startAngle={90}
          endAngle={450}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(v, n) => [`${Number(v ?? 0).toLocaleString('en-IN')} emails`, String(n ?? '')]}
          contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,.3)', fontSize: 12 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
