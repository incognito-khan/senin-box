"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Share2,
  Calendar,
  CheckSquare,
  Trash2,
  Settings,
  ChevronLeft,
  Menu,
  HelpCircle,
} from "lucide-react";

export default function KidsDashboardSidebar({ isOpen, toggleSidebar }) {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { title: "Home", icon: Home, path: "/kids" },
    { title: "Shared", icon: Share2, path: "/kids/shared", badge: "3" },
    { title: "Schedule", icon: Calendar, path: "/kids/schedule" },
    { title: "Tasks", icon: CheckSquare, path: "/kids/tasks" },
    { title: "Trash", icon: Trash2, path: "/kids/trash" },
    { title: "Settings", icon: Settings, path: "/kids/settings" },
  ];

  return (
    <>
      {/* Toggle Button - Enhanced with bounce effect */}
      <button
        onClick={toggleSidebar}
        className={`fixed top-5 z-50 w-10 h-10 bg-[#7C3AED] hover:bg-[#6D28D9] text-white rounded-full flex items-center justify-center transition-all duration-500 ease-in-out shadow-lg hover:scale-110 active:scale-95 cursor-pointer ${
          isOpen ? "left-64 sm:left-[240px]" : "left-4"
        }`}
      >
        {isOpen ? <ChevronLeft size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar Container */}
      <div
        className={`fixed left-0 top-0 z-40 bg-white transition-all duration-500 ease-in-out h-screen shadow-[4px_0_24px_rgba(0,0,0,0.02)] border-r border-purple-50 flex flex-col
      ${isOpen ? "w-72 px-6 py-8" : "w-0 p-0 overflow-hidden"}`}
      >
        {/* --- Logo Section --- */}
        <div className="flex items-center gap-3 mb-12 px-2">
          <div className="w-12 h-12 bg-[#7C3AED] rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-purple-200 rotate-3 group-hover:rotate-0 transition-transform">
            S
          </div>
          <div className={`${!isOpen && "hidden"}`}>
            <h1 className="font-black text-xl tracking-tight text-[#2D2D2D] leading-none">
              SENIN BOX
            </h1>
            <p className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mt-1">
              Cloud Storage
            </p>
          </div>
        </div>

        {/* --- Navigation Links --- */}
        <nav className="flex-1">
          <ul className="flex flex-col gap-2">
            {links.map((link) => {
              const isActive = pathname === link.path;
              return (
                <li
                  key={link.title}
                  onClick={() => router.push(link.path)}
                  className={`group flex items-center justify-between px-4 py-3.5 cursor-pointer rounded-2xl transition-all duration-300 ${
                    isActive
                      ? "bg-[#7C3AED] text-white shadow-xl shadow-purple-100 translate-x-2"
                      : "text-gray-400 hover:bg-purple-50 hover:text-[#7C3AED]"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <link.icon 
                      size={22} 
                      className={`${isActive ? "animate-pulse" : "group-hover:scale-110 transition-transform"}`} 
                    />
                    <span className="font-bold text-[15px]">{link.title}</span>
                  </div>
                  
                  {link.badge && !isActive && (
                    <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm">
                      {link.badge}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* --- Bottom Section (Help/Support) --- */}
        <div className="mt-auto bg-purple-50 rounded-[24px] p-5 flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-purple-600 shadow-sm">
                <HelpCircle size={20} />
            </div>
            <div className={`${!isOpen && "hidden"}`}>
                <p className="text-xs font-bold text-purple-900">Need Help?</p>
                <p className="text-[10px] text-purple-400 font-medium">Ask your parents or us!</p>
            </div>
            <button className="w-full bg-white text-purple-600 py-2 rounded-xl text-xs font-black shadow-sm hover:bg-purple-600 hover:text-white transition-all">
                Support
            </button>
        </div>
      </div>
    </>
  );
}
