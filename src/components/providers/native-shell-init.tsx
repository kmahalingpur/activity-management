"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

/** Ensure native status bar / notch does not cover web content. */
export function NativeShellInit() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void (async () => {
      try {
        await StatusBar.setOverlaysWebView({ overlay: false });
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: "#f3f7f6" });
      } catch {
        // Plugin may be unavailable in browser / web preview
      }
    })();
  }, []);

  return null;
}
