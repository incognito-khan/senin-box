"use client";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";

export default function RevenueLineChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="rgba(var(--secondary-foreground-rgb), 0.05)"
        />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "rgba(var(--secondary-foreground-rgb), 0.4)", fontSize: 12, fontWeight: 600 }}
          dy={10}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: "rgba(var(--secondary-foreground-rgb), 0.4)", fontSize: 12, fontWeight: 600 }}
          tickFormatter={(value) => `$${value}`}
        />
        <RechartsTooltip
          content={({ active, payload, label }) => {
            if (active && payload && payload.length) {
              return (
                <div className="bg-background/90 backdrop-blur-md border border-border/50 p-4 rounded-2xl shadow-2xl min-w-[180px]">
                  <p className="text-sm font-black mb-3 text-foreground/80 uppercase tracking-wider">{label}</p>
                  <div className="space-y-2">
                    {payload.map((entry, index) => (
                      <div key={index} className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                          <span className="text-xs font-semibold text-secondary-foreground/70">{entry.name}</span>
                        </div>
                        <span className="text-xs font-bold text-foreground">${entry.value.toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="pt-2 mt-2 border-t border-border/30 flex items-center justify-between">
                      <span className="text-xs font-bold text-button">Total</span>
                      <span className="text-sm font-black text-foreground">
                        ${payload.reduce((sum, entry) => sum + entry.value, 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }
            return null;
          }}
        />
        <Legend
          verticalAlign="top"
          align="right"
          iconType="circle"
          content={({ payload }) => (
            <div className="flex flex-wrap justify-end gap-6 mb-8">
              {payload.map((entry, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-secondary-foreground/60">{entry.value}</span>
                </div>
              ))}
            </div>
          )}
        />
        <Line type="monotone" dataKey="Starter" stroke="#f59e0b" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 6, strokeWidth: 0 }} animationDuration={2000} />
        <Line type="monotone" dataKey="Plus" stroke="#14b8a6" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 6, strokeWidth: 0 }} animationDuration={2200} />
        <Line type="monotone" dataKey="Pro" stroke="#3b82f6" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 6, strokeWidth: 0 }} animationDuration={2400} />
        <Line type="monotone" dataKey="Ultra" stroke="#8b5cf6" strokeWidth={4} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 6, strokeWidth: 0 }} animationDuration={2600} />
      </LineChart>
    </ResponsiveContainer>
  );
}
