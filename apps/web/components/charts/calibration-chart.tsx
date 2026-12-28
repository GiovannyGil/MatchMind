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
        <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#263442" />
          <XAxis
            dataKey="bucket"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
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
            contentStyle={{
              backgroundColor: '#111923',
              border: '1px solid #263442',
              borderRadius: 8,
              color: '#f1f5f9',
              fontSize: 12,
            }}
            labelStyle={{ color: '#f1f5f9' }}
            formatter={(value) => `${Number(value).toFixed(1)}%`}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
          <Line
            type="monotone"
            dataKey="Predicción"
            stroke="#05d12e"
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="Observado"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
