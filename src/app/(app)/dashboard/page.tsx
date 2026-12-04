"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ActivityCard } from "@/components/activities/activity-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateField } from "@/components/ui/date-field";
import { Skeleton } from "@/components/ui/skeleton";
import { DASHBOARD_DATE_PRESETS } from "@/lib/constants";
import {
  endOfToday,
  endOfYesterday,
  formatDisplayDate,
  startOfToday,
  startOfYesterday,
} from "@/lib/dates";
import { listActivitiesInRange, peekActivitiesInRange } from "@/lib/firebase/firestore";
import { summarizeActivities } from "@/lib/summaries";
import { formatCompactInr } from "@/lib/utils";
import type { Activity } from "@/types";

type Preset = (typeof DASHBOARD_DATE_PRESETS)[number]["value"];

function initialRange() {
  return { start: startOfToday(), end: endOfToday(), label: "Today" };
}

export default function DashboardPage() {
  const { appUser } = useAuth();
  const [preset, setPreset] = useState<Preset>("today");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const firstRange = initialRange();
  const warm = peekActivitiesInRange(firstRange.start, firstRange.end);
  const [activities, setActivities] = useState<Activity[]>(warm || []);
  const [loading, setLoading] = useState(!warm);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(() => {
    if (preset === "yesterday") {
      return { start: startOfYesterday(), end: endOfYesterday(), label: "Yesterday" };
    }
    if (preset === "custom" && customStart && customEnd) {
      return {
        start: new Date(`${customStart}T00:00:00`),
        end: new Date(`${customEnd}T23:59:59`),
        label: `${formatDisplayDate(customStart)} – ${formatDisplayDate(customEnd)}`,
      };
    }
    return { start: startOfToday(), end: endOfToday(), label: "Today" };
  }, [preset, customStart, customEnd]);

  const load = useCallback(async () => {
    setError(null);
    const peeked = peekActivitiesInRange(range.start, range.end);
    if (peeked) {
      setActivities(peeked);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const items = await listActivitiesInRange(range.start, range.end);
      setActivities(items);
    } catch {
      setError("Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [range.start, range.end]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = summarizeActivities(activities);
  const recent = activities.slice(0, 5);

  const metrics = [
    { label: "PAX", value: String(summary.totalPax) },
    { label: "Activities", value: String(summary.count) },
    { label: "Revenue", value: formatCompactInr(summary.revenue) },
    { label: "Collected", value: formatCompactInr(summary.collected) },
    { label: "Outstanding", value: formatCompactInr(summary.outstanding) },
    { label: "Expenses", value: formatCompactInr(summary.expenses) },
    { label: "Net", value: formatCompactInr(summary.net) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            {range.label}
          </p>
          <h1
            className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-display), serif" }}
          >
            Hello, {appUser?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Your operations snapshot for today
          </p>
        </div>
        <Button asChild>
          <Link href="/activities/new" prefetch>
            <Plus className="h-4 w-4" />
            Add activity
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {DASHBOARD_DATE_PRESETS.map((p) => (
          <Button
            key={p.value}
            size="sm"
            variant={preset === p.value ? "default" : "secondary"}
            onClick={() => setPreset(p.value)}
          >
            {p.label}
          </Button>
        ))}
      </div>

      {preset === "custom" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-[var(--muted)]">From</p>
            <DateField
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-[var(--muted)]">To</p>
            <DateField
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full lg:h-24" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-red-600">
            {error}
            <div className="mt-3">
              <Button variant="outline" size="sm" onClick={() => void load()}>
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
            {metrics.map((m) => (
              <Card key={m.label} className="metric-tile">
                <CardHeader className="p-3 pb-0 pl-4 lg:p-4 lg:pb-1 lg:pl-5">
                  <CardTitle className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] lg:text-xs">
                    {m.label}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 pt-1 pl-4 lg:p-4 lg:pt-2 lg:pl-5">
                  <p className="text-lg font-semibold tracking-tight text-[var(--foreground)] sm:text-xl lg:text-2xl">
                    {m.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ fontFamily: "var(--font-display), serif" }}
              >
                Recent activities
              </h2>
              <Link
                href="/activities"
                className="text-sm font-semibold text-[var(--accent)] hover:underline"
              >
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-[var(--muted)]">
                  No activities for this period.{" "}
                  <Link
                    href="/activities/new"
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    Add one
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {recent.map((a) => (
                  <ActivityCard
                    key={a.id}
                    activity={a}
                    onUpdated={(updated) =>
                      setActivities((prev) =>
                        prev.map((item) =>
                          item.id === updated.id ? updated : item
                        )
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
