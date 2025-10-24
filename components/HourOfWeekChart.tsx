"use client";
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface HourOfWeekChartProps {
  hourOfWeek: number[];
}

export function HourOfWeekChart({ hourOfWeek }: HourOfWeekChartProps) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  const data = Array.from({ length: 168 }, (_, i) => {
    const day = Math.floor(i / 24);
    const hour = i % 24;
    return {
      time: `${days[day]} ${hour}h`,
      count: hourOfWeek[i] || 0,
      hour: i
    };
  });

  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
        <XAxis 
          dataKey="hour" 
          ticks={[0, 24, 48, 72, 96, 120, 144, 168]}
          tickFormatter={(val) => days[Math.floor(val / 24)] || ''}
          tick={{ fill: '#9aa4b2' }}
        />
        <YAxis tick={{ fill: '#9aa4b2' }} label={{ value: 'Idle Events', angle: -90, position: 'insideLeft', fill: '#9aa4b2' }} />
        <Tooltip 
          contentStyle={{ background: '#12172a', border: '1px solid #ffffff20', borderRadius: '8px' }}
          labelStyle={{ color: '#fff' }}
          labelFormatter={(label) => {
            const h = Number(label);
            const day = Math.floor(h / 24);
            const hour = h % 24;
            return `${days[day]} ${hour}:00`;
          }}
        />
        <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
