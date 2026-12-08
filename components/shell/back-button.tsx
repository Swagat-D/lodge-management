"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

let inAppNavigations = 0;
let lastPath: string | null = null;

/** Counts client-side route changes so Back can use history only when it stays inside the app. */
export function NavigationTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (lastPath !== null && lastPath !== pathname) inAppNavigations += 1;
    lastPath = pathname;
  }, [pathname]);
  return null;
}

type BackButtonProps = {
  href: string;
  label?: string;
  className?: string;
  children: ReactNode;
};

/** Goes back to the previous app screen when there is one, otherwise to `href`. */
export function BackButton({ href, label, className, children }: BackButtonProps) {
  const router = useRouter();
  return (
    <a
      href={href}
      aria-label={label ?? "Back"}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        if (inAppNavigations > 0) router.back();
        else router.push(href);
      }}
    >
      {children}
    </a>
  );
}
