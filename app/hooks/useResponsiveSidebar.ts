"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/app/lib/context/AppContext";

const NARROW_VIEWPORT_QUERY = "(max-width: 639px)";

// Collapses the sidebar on narrow screens and restores the user's desktop
// choice when the screen widens again or the page unmounts.
export function useResponsiveSidebar(): void {
  const { sidebarCollapsed, setSidebarCollapsed } = useApp();
  const desktopPreference = useRef(sidebarCollapsed);

  useEffect(() => {
    if (!window.matchMedia(NARROW_VIEWPORT_QUERY).matches)
      desktopPreference.current = sidebarCollapsed;
  }, [sidebarCollapsed]);

  useEffect(() => {
    const narrow = window.matchMedia(NARROW_VIEWPORT_QUERY);
    const syncSidebar = () =>
      setSidebarCollapsed(narrow.matches || desktopPreference.current);
    syncSidebar();
    narrow.addEventListener("change", syncSidebar);
    return () => {
      narrow.removeEventListener("change", syncSidebar);
      if (narrow.matches) setSidebarCollapsed(desktopPreference.current);
    };
  }, [setSidebarCollapsed]);
}
