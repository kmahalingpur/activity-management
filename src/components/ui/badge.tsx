import { cn } from "@/lib/utils";
import type { PaymentStatus } from "@/lib/constants";

const styles: Record<PaymentStatus, string> = {
  paid: "bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/20",
  partial: "bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/20",
  pending: "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/15",
};

export function Badge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.06em]",
        styles[status],
        className
      )}
    >
      {status}
    </span>
  );
}
