"use client";

import React, { useState, useEffect } from "react";
import { Globe as MdOutlineLanguage } from "lucide-react";

export default function LanguageSelector() {
  const [languageName, setLanguageName] = useState("English");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("selected_language_name");
      if (saved) setLanguageName(saved);
    }
  }, []);

  // ---------------- Language integration ----------------
  useEffect(() => {
    // create google callback used by script
    window.googleTranslateElementInit = function () {
      try {
        if (window.google && window.google.translate) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: "en",
              includedLanguages: "en,ur,ar,bn,hi,uz,uz-Cyrl,pt,fr",
              layout:
                window.google.translate.TranslateElement.InlineLayout.SIMPLE,
            },
            "google_translate_element",
          );
        }
      } catch (e) {
        // ignore
      }
    };

    // inject script only once
    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    }

    // function to hide google injected UI nodes (inline style -> non-destructive)
    const hideGoogleUi = () => {
      try {
        document
          .querySelectorAll(
            'iframe.goog-te-banner-frame, iframe[id^="goog"], .goog-te-banner-frame, .goog-te-balloon-frame, .goog-te-popup, .goog-te-gadget, .goog-logo-link, .goog-te-gadget-icon',
          )
          .forEach((el) => {
            try {
              el.style.setProperty("visibility", "hidden", "important");
              el.style.setProperty("opacity", "0", "important");
              el.style.setProperty("height", "0px", "important");
              el.style.setProperty("width", "0px", "important");
              el.style.setProperty("maxHeight", "0px", "important");
              el.style.setProperty("overflow", "hidden", "important");
              el.style.setProperty("pointerEvents", "none", "important");
              el.style.setProperty(
                "transform",
                "translateY(-9999px)",
                "important",
              );
              el.style.setProperty("zIndex", "-9999", "important");
            } catch (e) {}
          });
        // reset any body top offset
        try {
          document.body.style.setProperty("top", "0px", "important");
        } catch (e) {}
      } catch (e) {}
    };

    // run immediately and periodically while script loads
    hideGoogleUi();
    const interval = setInterval(hideGoogleUi, 600);
    const mo = new MutationObserver(hideGoogleUi);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      clearInterval(interval);
      mo.disconnect();
    };
  }, []);

  useEffect(() => {
    // create visual blocker (if not present)
    let blocker = document.getElementById("gt-banner-blocker");
    if (!blocker) {
      blocker = document.createElement("div");
      blocker.id = "gt-banner-blocker";
      // make blocker visually inert so it cannot intercept clicks or sit over header
      blocker.style.position = "fixed";
      blocker.style.top = "0";
      blocker.style.left = "0";
      blocker.style.width = "100%";
      // keep height 0 so it doesn't cover anything; if you need visual space use padding/margin instead
      blocker.style.height = "0px";
      blocker.style.pointerEvents = "none"; // <-- critical: do NOT block clicks
      blocker.style.zIndex = "-1"; // put it behind everything
      document.body.appendChild(blocker);
    }

    const hideInjected = () => {
      try {
        const nodes = document.querySelectorAll(
          "iframe.goog-te-banner-frame, iframe[id^='goog'], .goog-te-banner-frame, .goog-te-balloon-frame, .goog-te-popup, .goog-te-gadget, .goog-logo-link, .goog-te-gadget-icon, .goog-te-menu-value",
        );
        nodes.forEach((n) => {
          try {
            n.style.setProperty("visibility", "hidden", "important");
            n.style.setProperty("opacity", "0", "important");
            n.style.setProperty("height", "0px", "important");
            n.style.setProperty("width", "0px", "important");
            n.style.setProperty("maxHeight", "0px", "important");
            n.style.setProperty("overflow", "hidden", "important");
            n.style.setProperty("pointerEvents", "none", "important"); // ensure they don't catch pointer events
            n.style.setProperty(
              "transform",
              "translateY(-9999px)",
              "important",
            );
            n.style.setProperty("zIndex", "-99999", "important");
          } catch (e) {}
        });
        // reset body top offset if google set it
        try {
          document.body.style.setProperty("top", "0px", "important");
        } catch (e) {}
      } catch (e) {}
    };

    hideInjected();
    const interval = setInterval(hideInjected, 800);
    const mo = new MutationObserver(hideInjected);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      clearInterval(interval);
      mo.disconnect();
      const b = document.getElementById("gt-banner-blocker");
      if (b) b.remove();
    };
  }, []);

  const setGoogleCookieAndReload = (lang) => {
    try {
      document.cookie = `googtrans=/en/${lang};path=/;`;
      // best-effort domain set (may fail in some hosts)
      const parts = location.hostname.split(".");
      if (parts.length > 1) {
        const root = "." + parts.slice(-2).join(".");
        document.cookie = `googtrans=/en/${lang};path=/;domain=${root}`;
      }
    } catch (e) {
      /* ignore */
    }
    // Small delay before reload to ensure cookies are written and prevent race conditions
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  const triggerTranslate = (lang) => {
    const combo = document.querySelector(".goog-te-combo");
    if (combo) {
      combo.value = lang;
      combo.dispatchEvent(new Event("change"));
      combo.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      setGoogleCookieAndReload(lang);
    }
  };

  return (
    <>
      {/* required hidden element for Google's widget */}
      <div id="google_translate_element" style={{ display: "none" }}></div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .goog-te-banner-frame, 
        .goog-te-banner,
        .goog-te-balloon-frame,
        .goog-te-popup,
        .goog-te-gadget,
        .goog-te-gadget-icon,
        .goog-logo-link,
        #goog-gt-tt,
        .goog-te-spinner-pos,
        .goog-te-menu-value {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          height: 0 !important;
          width: 0 !important;
          pointer-events: none !important;
        }
        body {
          top: 0 !important;
          position: static !important;
        }
        .skiptranslate {
          display: none !important;
        }
        #google_translate_element {
          display: none !important;
        }
      `,
        }}
      />

      <div className="relative group mx-2">
        <div className="flex items-center gap-1.5 cursor-pointer p-2 rounded-lg hover:bg-secondary transition-colors">
          <MdOutlineLanguage size={18} className="text-foreground" />
          <span className="text-sm font-medium text-foreground hidden sm:inline notranslate">
            {languageName}
          </span>
          <svg className="w-3 h-3 ml-0.5" viewBox="0 0 10 6" fill="none">
            <path
              d="M1 1L5 5L9 1"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Menu: initially invisible; becomes visible with group-hover */}
        <div
          className="absolute right-0 mt-2 w-[180px] z-[100] transform 
               opacity-0 scale-95 invisible
               group-hover:opacity-100 group-hover:scale-100 group-hover:visible
               transition-all duration-200 bg-card shadow-lg rounded-xl py-2 px-1 border border-border"
        >
          <ul className="text-sm font-medium">
            <li
              onClick={() => {
                const name = "English";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("en");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              English
            </li>
            <li
              onClick={() => {
                const name = "Bengali";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("bn");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              Bengali
            </li>
            <li
              onClick={() => {
                const name = "Urdu";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("ur");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              Urdu
            </li>
            <li
              onClick={() => {
                const name = "Arabic";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("ar");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              Arabic
            </li>
            <li
              onClick={() => {
                const name = "Hindi";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("hi");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              Hindi
            </li>
            <li
              onClick={() => {
                const name = "Uzbek (Latin)";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("uz");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              Uzbek (Latin)
            </li>
            <li
              onClick={() => {
                const name = "Portuguese";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("pt");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              Portuguese (Brazil)
            </li>
            <li
              onClick={() => {
                const name = "French";
                if (typeof window !== "undefined") localStorage.setItem("selected_language_name", name);
                setLanguageName(name);
                triggerTranslate("fr");
              }}
              className="px-4 py-2 hover:bg-secondary rounded-lg cursor-pointer transition-colors"
            >
              French
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}

