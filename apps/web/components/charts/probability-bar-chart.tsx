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

const TOOLTIP_STYLE = {
  backgroundColor: '#10151c',
  border: '1px solid #2c3846',
  borderRadius: 8,
  color: '#eef2f6',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
} as const;

interface ProbabilityBarChartProps {
  data: ProbabilityDatum[];
  height?: number;
}

/** Barras verticales para probabilidades ya expresadas en porcentaje (0-100). */
export function ProbabilityBarChart({ data, height = 220 }: ProbabilityBarChartProps) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#9aa7b6', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: '#2c3846' }}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: '#6f7c8b', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip
            cursor={{ fill: 'rgba(154, 167, 182, 0.06)' }}
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: '#eef2f6' }}
            itemStyle={{ color: '#eef2f6' }}
            formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Probabilidad']}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={64} isAnimationActive={false}>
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
          margin={{ top: 4, right: 32, bottom: 0, left: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 'auto']}
            tick={{ fill: '#6f7c8b', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}%`}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={48}
            tick={{ fill: '#9aa7b6', fontSize: 12, fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(154, 167, 182, 0.06)' }}
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: '#eef2f6' }}
            itemStyle={{ color: '#eef2f6' }}
            formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Probabilidad']}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={index === 0 ? '#3ddc84' : '#3a4756'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
