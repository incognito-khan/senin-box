import { Play } from "lucide-react";
import React from "react";

export default function DashboardCard({ title, time, image, color }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div
          className="w-12 h-12 rounded-2xl overflow-hidden"
          style={{ backgroundColor: color }}
        >
          <img src={image} alt="" className="w-full h-full object-cover" />
        </div>
        <div>
          <h4 className="uppercase font-semibold">{title}</h4>
          <p className="text-xs text-gray-500">{time}</p>
        </div>
      </div>
      <div className="bg-kids-primary text-kids-primary-foreground p-2 rounded-full cursor-pointer">
        <Play size={16} />
      </div>
    </div>
  );
}
