"use client";

import * as React from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

type DateFieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  containerClassName?: string;
};

export const DateField = React.forwardRef<HTMLInputElement, DateFieldProps>(
  ({ className, containerClassName, ...props }, ref) => {
    const localRef = React.useRef<HTMLInputElement | null>(null);

    function setRefs(node: HTMLInputElement | null) {
      localRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }

    function openPicker() {
      const el = localRef.current;
      if (!el) return;
      try {
        el.showPicker?.();
      } catch {
        el.focus();
        el.click();
      }
    }

    return (
      <div className={cn("relative min-w-0 w-full", containerClassName)}>
        <Input
          ref={setRefs}
          type="date"
          className={cn("date-field pr-11", className)}
          {...props}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Open calendar"
          onClick={openPicker}
          className="pointer-events-auto absolute right-1.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl bg-white/90 text-[var(--accent)] shadow-sm ring-1 ring-[var(--border)] transition hover:bg-[var(--accent-soft)]"
        >
          <Calendar className="h-4 w-4" strokeWidth={2.25} />
        </button>
      </div>
    );
  }
);
DateField.displayName = "DateField";
