"use client";

import { useState } from "react";
import Link from "next/link";
import { IndianRupee } from "lucide-react";
import type { Activity } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CollectPaymentDialog } from "@/components/activities/collect-payment-dialog";
import { PaxBreakdown } from "@/components/activities/pax-breakdown";
import { activityDateToJs } from "@/lib/firebase/firestore";
import { activityPath } from "@/lib/routes";
import { formatDisplayDate } from "@/lib/dates";
import { formatInr } from "@/lib/utils";

export function ActivityCard({
  activity,
  onUpdated,
}: {
  activity: Activity;
  onUpdated?: (activity: Activity) => void;
}) {
  const [collectOpen, setCollectOpen] = useState(false);
  const hasDue = activity.balanceAmount > 0;

  return (
    <>
      <Card className="group hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(16,34,31,0.08)]">
        <CardContent className="space-y-3 pt-4">
          <Link href={activityPath(activity.id)} className="block space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold tracking-tight text-[var(--foreground)] group-hover:text-[var(--accent)]">
                  {activity.agentNameSnapshot}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {formatDisplayDate(activityDateToJs(activity))}
                </p>
              </div>
              <Badge status={activity.paymentStatus} />
            </div>

            <div className="rounded-2xl bg-[var(--accent-soft)]/55 px-3 py-2">
              <p className="text-sm font-semibold text-[var(--accent-strong)]">
                {activity.totalPax} PAX
              </p>
              <PaxBreakdown
                activity={activity}
                className="mt-1 text-xs text-[var(--muted)]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  Amount
                </p>
                <p className="font-semibold">{formatInr(activity.amount)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  Paid
                </p>
                <p className="font-semibold">
                  {formatInr(activity.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  Due
                </p>
                <p className="font-semibold text-amber-700">
                  {formatInr(activity.balanceAmount)}
                </p>
              </div>
            </div>
          </Link>

          {hasDue && (
            <Button
              type="button"
              size="sm"
              className="w-full"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCollectOpen(true);
              }}
            >
              <IndianRupee className="h-4 w-4" />
              Collect {formatInr(activity.balanceAmount)}
            </Button>
          )}
        </CardContent>
      </Card>

      <CollectPaymentDialog
        activity={activity}
        open={collectOpen}
        onOpenChange={setCollectOpen}
        onCollected={(updated) => onUpdated?.(updated)}
      />
    </>
  );
}
