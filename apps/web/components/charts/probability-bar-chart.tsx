'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ProbabilityDatum {
  name: string;
  value: number;
  fill: string;
}

interface ProbabilityBarChartProps {
  data: ProbabilityDatum[];
  height?: number;
}

/** Barras verticales para probabilidades ya expresadas en porcentaje (0-100). */
export function ProbabilityBarChart({ data, height = 220 }: ProbabilityBarChartProps) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#263442" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: '#263442' }}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip
            cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
            contentStyle={{
              backgroundColor: '#111923',
              border: '1px solid #263442',
              borderRadius: 8,
              color: '#f1f5f9',
              fontSize: 12,
            }}
            labelStyle={{ color: '#f1f5f9' }}
            itemStyle={{ color: '#f1f5f9' }}
            formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Probabilidad']}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={72} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface HorizontalBarChartProps {
  data: Array<{ name: string; value: number; fill?: string }>;
  height?: number;
}

/** Barras horizontales para marcadores más probables (valores en porcentaje). */
export function HorizontalBarChart({ data, height = 260 }: HorizontalBarChartProps) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 28, bottom: 0, left: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#263442" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 'auto']}
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}%`}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={52}
            tick={{ fill: '#f1f5f9', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
            contentStyle={{
              backgroundColor: '#111923',
              border: '1px solid #263442',
              borderRadius: 8,
              color: '#f1f5f9',
              fontSize: 12,
            }}
            labelStyle={{ color: '#f1f5f9' }}
            itemStyle={{ color: '#f1f5f9' }}
            formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Probabilidad']}
          />
          <Bar dataKey="value" fill="#05d12e" radius={[0, 5, 5, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
