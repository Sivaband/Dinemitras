/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

// Helper to format in Indian Rupees (INR)
const formatINR = (amount: number): string => {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0
  }).format(amount);
  return `₹${formatted}`;
};

// Custom tooltip styling with dynamic currency formatting
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700/60 p-2.5 rounded-lg shadow-xl text-xs font-mono">
        <p className="text-slate-400 mb-1">{label}</p>
        <p className="text-emerald-400 font-semibold font-sans">
          Value: {typeof payload[0].value === 'number' ? formatINR(payload[0].value) : payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

// 1. Revenue Over Time Area Chart
export function RevenueChart({ data, color = '#d4af37' }: { data: any[]; color?: string }) {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-slate-900/10 rounded-xl border border-slate-800 border-dashed">
        <span className="text-slate-500 text-xs font-mono">No sales trend data available for this period.</span>
      </div>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155/30" opacity={0.15} />
          <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
          <YAxis stroke="#64748b" fontSize={10} tickLine={false} tickFormatter={(v) => formatINR(v)} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="revenue" stroke={color} strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// 2. Popular Items Bar Chart
export function PopularItemsChart({ data, color = '#38bdf8' }: { data: any[]; color?: string }) {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-slate-900/10 rounded-xl border border-slate-800 border-dashed">
        <span className="text-slate-500 text-xs font-mono">No product sales data available.</span>
      </div>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155/30" opacity={0.15} />
          <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
          <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(51, 65, 85, 0.1)' }} />
          <Bar dataKey="sales" fill={color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// 3. Category Share Pie Chart
export function CategoryShareChart({ data }: { data: any[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-slate-900/10 rounded-xl border border-slate-800 border-dashed">
        <span className="text-slate-500 text-xs font-mono">No category data available.</span>
      </div>
    );
  }

  const COLORS = ['#d4af37', '#38bdf8', '#fb7185', '#34d399', '#a855f7'];

  return (
    <div className="w-full h-64 flex flex-col items-center justify-center">
      <div className="w-full h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={75}
              paddingAngle={4}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number) => formatINR(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 justify-center text-[10px] text-slate-400">
        {data.map((entry, index) => (
          <div key={entry.name} className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
            <span>{entry.name} ({formatINR(entry.value)})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// 4. Peak Hours Distribution Line Chart (Orders trend)
export function PeakHoursChart({ data }: { data: any[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-slate-900/10 rounded-xl border border-slate-800 border-dashed">
        <span className="text-slate-500 text-xs font-mono">No order volume trends available.</span>
      </div>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155/30" opacity={0.15} />
          <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
          <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
          <Tooltip />
          <Area type="monotone" dataKey="orders" stroke="#e03e52" strokeWidth={2} fill="rgba(224, 62, 82, 0.1)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// 5. Branch comparison (for SuperAdminDashboard compatibility)
export function BranchComparisonChart() {
  const data = [
    { name: 'Nellore Branch', revenue: 14500, orders: 480 },
    { name: 'Hyderabad Branch', revenue: 11200, orders: 310 },
  ];

  return (
    <div className="w-full h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
          <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
          <YAxis stroke="#64748b" fontSize={10} tickLine={false} tickFormatter={(v) => formatINR(v)} />
          <Tooltip content={<CustomTooltip />} />
          <Legend fontSize={10} />
          <Bar dataKey="revenue" name="Revenue" fill="#d4af37" radius={[4, 4, 0, 0]} />
          <Bar dataKey="orders" name="Orders" fill="#38bdf8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
