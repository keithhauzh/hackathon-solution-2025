"use client";
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface VehicleChartProps {
  vehicles: Array<{ vehicle_id: string; idle_min: number; idle_cost_myr: number }>;
}

export function VehicleIdleChart({ vehicles }: VehicleChartProps) {
  const data = vehicles.slice(0, 10).map(v => ({
    name: v.vehicle_id,
    idle: Math.round(v.idle_min),
    cost: Math.round(v.idle_cost_myr)
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
        <XAxis 
          dataKey="name" 
          angle={-45} 
          textAnchor="end" 
          height={80}
          tick={{ fill: '#9aa4b2', fontSize: 11 }}
        />
        <YAxis tick={{ fill: '#9aa4b2' }} label={{ value: 'Minutes', angle: -90, position: 'insideLeft', fill: '#9aa4b2' }} />
        <Tooltip 
          contentStyle={{ background: '#12172a', border: '1px solid #ffffff20', borderRadius: '8px' }}
          labelStyle={{ color: '#fff' }}
          cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
        />
        <Bar 
          dataKey="idle" 
          fill="#3b82f6" 
          name="Total Idle Time (min)"
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
