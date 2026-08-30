import { Card, Empty } from 'antd';
import { useMemo } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = [
  '#4096ff', '#36cfc9', '#9254de', '#f759ab', '#ffc53d',
  '#73d13d', '#ff7a45', '#5cdbd3', '#ff85c0', '#b37feb',
  '#95de64', '#ffd666', '#5b8c00', '#08979c', '#9cb1ff',
  '#d3f261', '#87e8de', '#ffadd2', '#d3adf7', '#b7eb8f',
];

export default function AppBreakdownChart({ breakdown }: { breakdown: Record<string, number> }) {
  const data = useMemo(
    () =>
      Object.entries(breakdown)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
    [breakdown],
  );

  return (
    <Card title="应用分布" size="small">
      {data.length === 0 ? (
        <Empty description="无应用数据" />
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
              {data.map((_, idx) => (
                <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
