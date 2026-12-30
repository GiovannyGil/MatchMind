'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface CalibrationDatum {
  bucket: string;
  count: number;
  predicted: number;
  observed: number;
}

interface CalibrationChartProps {
  data: CalibrationDatum[];
  height?: number;
}

export function CalibrationChart({ data, height = 280 }: CalibrationChartProps) {
  const chartData = data.map((entry) => ({
    bucket: entry.bucket,
    count: entry.count,
    Predicción: Math.round(entry.predicted * 1000) / 10,
    Observado: Math.round(entry.observed * 1000) / 10,
  }));

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" />
          <XAxis
            dataKey="bucket"
            tick={{ fill: '#6f7c8b', fontSize: 11, fontFamily: 'var(--font-mono)' }}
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
            contentStyle={{
              backgroundColor: '#10151c',
              border: '1px solid #2c3846',
              borderRadius: 8,
              color: '#eef2f6',
              fontSize: 12,
            }}
            labelStyle={{ color: '#eef2f6' }}
            formatter={(value) => `${Number(value).toFixed(1)}%`}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: '#9aa7b6' }} />
          <Line
            type="monotone"
            dataKey="Predicción"
            stroke="#3ddc84"
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="Observado"
            stroke="#9aa7b6"
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
