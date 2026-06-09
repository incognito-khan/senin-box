"use client";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from "recharts";

export default function StorageDonutChart({ used, total, fillColor }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={[
            { name: "Used", value: used },
            { name: "Remaining", value: Math.max(0, total - used) },
          ]}
          cx="50%"
          cy="50%"
          innerRadius={0}
          outerRadius={80}
          paddingAngle={0}
          dataKey="value"
          stroke="none"
        >
          <Cell fill={fillColor} />
          <Cell fill="var(--secondary)" />
        </Pie>
        <RechartsTooltip
          contentStyle={{
            backgroundColor: "var(--card)",
            borderColor: "var(--border)",
            borderRadius: "12px",
            fontSize: "12px",
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
