"use client";

import { useCallback, useEffect, useState } from "react";

const IOS_FULLSCREEN_TIP =
  "iPhone Tip: Tap Share → Add to Home Screen for true fullscreen";

function detectIosSafari(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent;
  const isIosDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIosDevice;
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      setIsFullscreen(
        Boolean(document.fullscreenElement || doc.webkitFullscreenElement)
      );
    };

    document.addEventListener("fullscreenchange", handleChange);
    document.addEventListener("webkitfullscreenchange", handleChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleChange);
      document.removeEventListener("webkitfullscreenchange", handleChange);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return;

    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
      webkitFullscreenElement?: Element | null;
    };

    // Detect iOS Safari (no standard Fullscreen API on iPhone)
    if (detectIosSafari() && !docEl.requestFullscreen) {
      setToastMessage(IOS_FULLSCREEN_TIP);
      return;
    }

    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        } else {
          setToastMessage(IOS_FULLSCREEN_TIP);
        }
      }
    } catch {
      if (detectIosSafari()) {
        setToastMessage(IOS_FULLSCREEN_TIP);
      } else {
        setToastMessage("Fullscreen blocked by browser settings.");
      }
    }
  }, []);

  return {
    isFullscreen,
    toggleFullscreen,
    toastMessage,
    setToastMessage,
    dismissToast,
  };
}
