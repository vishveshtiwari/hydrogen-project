import React from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const PIE_COLORS = [
  "#3b82f6", // Blue
  "#ef4444", // Red
  "#10b981", // Green
  "#f59e0b", // Yellow
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
  "#f97316", // Orange
  "#84cc16", // Lime
  "#ec4899", // Pink
  "#6366f1", // Indigo
];

export const PieChartCard: React.FC<{
  title: string;
  data: { name: string; value: number; unit?: string; ef?: number }[];
  unit?: string;
}> = ({ title, data, unit }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 mb-6">
    <h3 className="font-bold text-lg mb-6 text-gray-800 dark:text-white">{title}</h3>
    <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
      <div className="w-full lg:w-1/2" style={{ minHeight: 300, height: "40vh", maxHeight: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.map((d) => ({ ...d, value: Number((d.value ?? 0).toFixed(2)) }))}
              innerRadius={60}
              outerRadius={120}
              paddingAngle={2}
              dataKey="value"
              stroke="#fff"
              strokeWidth={2}
            >
              {data.map((entry, idx) => (
                <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              wrapperStyle={{ zIndex: 30 }}
              contentStyle={{
                backgroundColor: "#ffffff",
                border: "2px solid #e5e7eb",
                borderRadius: "12px",
                padding: "12px 16px",
                color: "#1f2937",
                boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                fontSize: "14px",
                fontWeight: "500",
              }}
              labelStyle={{ color: "#1f2937", fontWeight: 700, fontSize: "16px" }}
              formatter={(value: number, name: string, props: any) => {
                const unitText = unit || props?.payload?.unit || '';
                const displayValue = value.toFixed(2) + (unitText ? ' ' + unitText : '');
                return [displayValue, name];
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full lg:w-1/2">
        <ul className="space-y-3">
          {data.map((entry, idx) => (
            <li key={entry.name} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
              <div className="flex items-center space-x-3">
                <span 
                  className="inline-block w-4 h-4 rounded-full shadow-sm" 
                  style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} 
                />
                <span className="font-medium text-gray-700 dark:text-gray-200">{entry.name}</span>
              </div>
              <div className="text-right">
                <div className="font-bold text-gray-900 dark:text-white">
                  {entry.value.toLocaleString()}{(() => {
                    const unitText = unit || entry.unit || '';
                    return unitText ? ` ${unitText}` : '';
                  })()}
                </div>
                {entry.ef && (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    EF: {entry.ef.toFixed(3)} kg CO₂eq/kWh
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </div>
);
