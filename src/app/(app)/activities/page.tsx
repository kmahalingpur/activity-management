"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { IndianRupee, Plus, Search } from "lucide-react";
import { ActivityCard } from "@/components/activities/activity-card";
import { CollectPaymentDialog } from "@/components/activities/collect-payment-dialog";
import { PaxBreakdown } from "@/components/activities/pax-breakdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DateField } from "@/components/ui/date-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PAYMENT_STATUSES } from "@/lib/constants";
import { formatDisplayDate } from "@/lib/dates";
import {
  activityDateToJs,
  listActivities,
  listAgents,
} from "@/lib/firebase/firestore";
import { activityPath } from "@/lib/routes";
import { formatInr } from "@/lib/utils";
import type { Activity, Agent } from "@/types";
import type { PaymentStatus } from "@/lib/constants";

export default function ActivitiesPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [collectTarget, setCollectTarget] = useState<Activity | null>(null);
  const [search, setSearch] = useState("");
  const [agentId, setAgentId] = useState<string>("all");
  const [paymentStatus, setPaymentStatus] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [agentList, result] = await Promise.all([
        listAgents(),
        listActivities({
          search: search || undefined,
          agentId: agentId === "all" ? undefined : agentId,
          paymentStatus: paymentStatus === "all" ? undefined : paymentStatus,
          startDate: startDate
            ? new Date(`${startDate}T00:00:00`)
            : undefined,
          endDate: endDate ? new Date(`${endDate}T23:59:59`) : undefined,
        }),
      ]);
      setAgents(agentList);
      setItems(result.items);
    } catch {
      setError("Failed to load activities.");
    } finally {
      setLoading(false);
    }
  }, [search, agentId, paymentStatus, startDate, endDate]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Activities</h1>
        <Button asChild>
          <Link href="/activities/new">
            <Plus className="h-4 w-4" />
            Add
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label className="text-xs">From</Label>
            <DateField
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label className="text-xs">To</Label>
            <DateField
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Agent</Label>
            <Select value={agentId} onValueChange={setAgentId}>
              <SelectTrigger>
                <SelectValue placeholder="All agents" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All agents</SelectItem>
                {agents.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Payment</Label>
            <Select value={paymentStatus} onValueChange={setPaymentStatus}>
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {PAYMENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-red-600">
            {error}
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No activities found.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {items.map((a) => (
              <ActivityCard
                key={a.id}
                activity={a}
                onUpdated={(updated) =>
                  setItems((prev) =>
                    prev.map((item) =>
                      item.id === updated.id ? updated : item
                    )
                  )
                }
              />
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">PAX</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr
                    key={a.id}
                    className="border-b border-slate-50 hover:bg-sky-50/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={activityPath(a.id)}
                        className="font-medium text-sky-700 hover:underline"
                      >
                        {formatDisplayDate(activityDateToJs(a))}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{a.agentNameSnapshot}</td>
                    <td className="px-4 py-3">
                      <div>{a.totalPax}</div>
                      <PaxBreakdown activity={a} />
                    </td>
                    <td className="px-4 py-3">{formatInr(a.amount)}</td>
                    <td className="px-4 py-3">{formatInr(a.paidAmount)}</td>
                    <td className="px-4 py-3">{formatInr(a.balanceAmount)}</td>
                    <td className="px-4 py-3">
                      <Badge status={a.paymentStatus as PaymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      {a.balanceAmount > 0 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => setCollectTarget(a)}
                        >
                          <IndianRupee className="h-3.5 w-3.5" />
                          Collect
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <CollectPaymentDialog
            activity={collectTarget}
            open={!!collectTarget}
            onOpenChange={(open) => {
              if (!open) setCollectTarget(null);
            }}
            onCollected={(updated) => {
              setItems((prev) =>
                prev.map((item) =>
                  item.id === updated.id ? updated : item
                )
              );
              setCollectTarget(null);
            }}
          />
        </>
      )}
    </div>
  );
}
