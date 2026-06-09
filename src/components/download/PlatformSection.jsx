"use client";

import React from "react";
import {
  Monitor,
  Smartphone,
  Download,
  Layout,
  Terminal,
  Apple,
  Pocket as PlayCircle,
} from "lucide-react";
import { DiAndroid, DiApple, DiWindows, DiLinux } from "react-icons/di";

const PlatformCard = ({
  icon: Icon,
  title,
  version,
  size,
  link,
  type,
  features,
  comingSoon,
}) => {
  return (
    <div className="group bg-card/40 backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 hover:bg-card/60 transition-all duration-500 hover:scale-[1.02] flex flex-col h-full shadow-xl">
      <div className="flex items-start justify-between mb-8">
        <div className="w-16 h-16 rounded-2xl bg-[#0d9488]/10 flex items-center justify-center text-[#0d9488] group-hover:scale-110 transition-transform duration-500">
          <Icon size={32} />
        </div>
        <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest opacity-60">
          {type}
        </div>
      </div>

      <h3 className="text-2xl font-bold mb-2">{title}</h3>
      <p className="text-sm text-secondary-foreground opacity-60 mb-6">
        Version {version} • {size}
      </p>

      <ul className="space-y-3 mb-10 flex-1">
        {features.map((feature, i) => (
          <li
            key={i}
            className="flex items-center gap-3 text-sm text-secondary-foreground"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-[#0d9488]" />
            {feature}
          </li>
        ))}
      </ul>

      {comingSoon ? (
        <div className="w-full py-4 rounded-xl bg-white/10 text-secondary-foreground font-black flex items-center justify-center gap-3 group-hover:bg-white/20 transition-all duration-300 shadow-lg shadow-black/5">
          Coming Soon
        </div>
      ) : (
        <a
          href={link}
          download
          className="w-full py-4 rounded-xl bg-white text-black font-black flex items-center justify-center gap-3 group-hover:bg-[#0d9488] group-hover:text-white transition-all duration-300 shadow-lg shadow-black/5"
        >
          <Download size={20} />
          Download Now
        </a>
      )}
    </div>
  );
};

export const PlatformSection = () => {
  const desktopPlatforms = [
    {
      icon: DiWindows,
      title: "Senin Box for Windows",
      version: "2.4.0",
      size: "17.3 MB",
      link: "https://github.com/incognito-khan/senin-builds/releases/download/windows/windows-app.zip",
      type: "Desktop",
      features: [
        "Native File Explorer integration",
        "Selective folder sync",
        "Right-click context menu",
      ],
      comingSoon: false,
    },
    {
      icon: DiApple,
      title: "Senin Box for macOS",
      version: "2.4.0",
      size: "71.5 MB",
      link: "https://github.com/incognito-khan/senin-builds/releases/download/mac/macos-app.zip",
      type: "Desktop",
      features: [
        "Optimized for Apple Silicon",
        "Finder integration",
        "Quick Look support",
      ],
      comingSoon: false,
    },
    {
      icon: DiLinux,
      title: "Senin Box for Linux",
      version: "2.3.5",
      size: "23.5 MB",
      link: "https://github.com/incognito-khan/senin-builds/releases/download/linux/linux-app.zip",
      type: "Desktop",
      features: [
        "AppImage & DEB support",
        "Command line tools",
        "Open source components",
      ],
      comingSoon: true,
    },
  ];

  const mobilePlatforms = [
    {
      icon: DiAndroid,
      title: "Senin Box Android APK",
      version: "1.8.2",
      size: "68.4 MB",
      link: "https://github.com/incognito-khan/senin-builds/releases/download/v1.1/senin-android.apk",
      type: "Mobile",
      features: ["Direct installation", "Background sync", "Biometric lock"],
      comingSoon: false,
    },
    // {
    //   icon: PlayCircle,
    //   title: "Google Play Store",
    //   version: "1.8.2",
    //   size: "Var.",
    //   link: "#",
    //   type: "Mobile",
    //   features: ["Automatic updates", "Safe & Verified", "Cloud backup"],
    // },
    {
      icon: Apple,
      title: "Senin Box IOS",
      version: "1.8.1",
      size: "14.5 MB",
      link: "https://github.com/incognito-khan/senin-builds/releases/download/ios/ios-app.ipa",
      type: "Mobile",
      features: [
        "iOS File app integration",
        "FaceID security",
        "Offline access",
      ],
      comingSoon: true,
    },
  ];

  return (
    <section id="platforms" className="py-24 px-4 max-w-7xl mx-auto">
      <div className="mb-16">
        <h2 className="text-3xl md:text-5xl font-black mb-4">
          Desktop Applications
        </h2>
        <div className="h-1 w-20 bg-[#0d9488] rounded-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-24">
        {desktopPlatforms.map((p, i) => (
          <PlatformCard key={i} {...p} />
        ))}
      </div>

      <div className="mb-16">
        <h2 className="text-3xl md:text-5xl font-black mb-4">
          Mobile Applications
        </h2>
        <div className="h-1 w-20 bg-[#0d9488] rounded-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {mobilePlatforms.map((p, i) => (
          <PlatformCard key={i} {...p} />
        ))}
      </div>
    </section>
  );
};
