"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ActivityCard } from "@/components/activities/activity-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  endOfThisMonth,
  startOfThisMonth,
} from "@/lib/dates";
import { listActivitiesInRange } from "@/lib/firebase/firestore";
import { agentPath } from "@/lib/routes";
import { summarizeActivities, summarizeByAgent } from "@/lib/summaries";
import { formatInr } from "@/lib/utils";
import type { Activity } from "@/types";
import type { PaymentStatus } from "@/lib/constants";

export default function PaymentsPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Broad window for outstanding view (current month + prior 11 months)
      const end = endOfThisMonth();
      const start = startOfThisMonth();
      start.setMonth(start.getMonth() - 11);
      const items = await listActivitiesInRange(start, end);
      setActivities(items);
    } catch {
      setError("Failed to load payments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => summarizeActivities(activities), [activities]);
  const byAgent = useMemo(() => summarizeByAgent(activities), [activities]);
  const outstanding = useMemo(
    () =>
      activities
        .filter((a) => a.balanceAmount > 0)
        .sort((a, b) => b.balanceAmount - a.balanceAmount)
        .slice(0, 8),
    [activities]
  );
  const byStatus = useMemo(() => {
    const counts: Record<PaymentStatus, number> = {
      paid: 0,
      partial: 0,
      pending: 0,
    };
    for (const a of activities) {
      counts[a.paymentStatus] += 1;
    }
    return counts;
  }, [activities]);

  function mergeUpdated(updated: Activity) {
    setActivities((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-red-600">
          {error}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Payments</h1>
      <p className="text-sm text-slate-500">Last 12 months overview</p>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm text-slate-500">Total amount</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{formatInr(summary.revenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm text-slate-500">Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">
              {formatInr(summary.collected)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm text-slate-500">Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold text-amber-700">
              {formatInr(summary.outstanding)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        {(["paid", "partial", "pending"] as PaymentStatus[]).map((status) => (
          <div
            key={status}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <Badge status={status} />
            <span className="text-sm font-medium">{byStatus[status]}</span>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Collect outstanding</h2>
        {outstanding.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-slate-500">
              No pending balances right now.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {outstanding.map((a) => (
              <ActivityCard
                key={a.id}
                activity={a}
                onUpdated={mergeUpdated}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Agent-wise balances</h2>
        {byAgent.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-slate-500">
              No payment data yet.
            </CardContent>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Activities</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Balance</th>
                </tr>
              </thead>
              <tbody>
                {byAgent.map((row) => (
                  <tr key={row.agentId} className="border-b border-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        href={agentPath(row.agentId)}
                        className="font-medium text-sky-700 hover:underline"
                      >
                        {row.agentName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{row.count}</td>
                    <td className="px-4 py-3">{formatInr(row.amount)}</td>
                    <td className="px-4 py-3">{formatInr(row.paid)}</td>
                    <td className="px-4 py-3 font-medium text-amber-700">
                      {formatInr(row.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
