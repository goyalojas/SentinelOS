import React from 'react';
import { LineChart, Line, YAxis, ResponsiveContainer } from 'recharts';

interface SparklineProps {
  data: number[];
  color?: string;
  width?: number | string;
  height?: number;
}

export function Sparkline({ data, color = 'hsl(var(--primary))', width = 100, height = 30 }: SparklineProps) {
  const chartData = data.map((val, i) => ({ value: val, index: i }));

  return (
    <div style={{ width, height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <YAxis domain={['auto', 'auto']} hide />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={color} 
            strokeWidth={2} 
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
