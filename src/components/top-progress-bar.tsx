"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

// Configure NProgress
NProgress.configure({ 
  showSpinner: false,
  trickleSpeed: 200,
  minimum: 0.1
});

export function TopProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Whenever the pathname or search params change, it means navigation has finished.
    // We complete the progress bar.
    NProgress.done();

    // The start of the progress bar is handled manually in onClick handlers
    // or by intercepting link clicks if we wanted to be extremely thorough, 
    // but here we'll trigger NProgress.start() from the components making the router.push() calls.
  }, [pathname, searchParams]);

  // We also want to intercept window pushes/replaces if possible, but 
  // since App Router doesn't have route change events, manually triggering 
  // NProgress.start() before router.push() is the most reliable method.

  return null;
}
