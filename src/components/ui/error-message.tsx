"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Error box that is announced to screen readers and scrolled into view */
export function ErrorMessage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [children]);

  return (
    <div
      ref={ref}
      role="alert"
      className={cn(
        "scroll-mt-20 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}
