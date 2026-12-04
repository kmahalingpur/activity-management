"use client";

import {useCallback, useEffect, useState, Suspense} from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { Copy, IndianRupee, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CollectPaymentDialog } from "@/components/activities/collect-payment-dialog";
import { PaxBreakdown } from "@/components/activities/pax-breakdown";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculateNetAmount,
  calculateTotalExpenses,
} from "@/lib/calculations";
import { formatDisplayDate } from "@/lib/dates";
import {
  activityDateToJs,
  createActivity,
  deleteActivity,
  getActivity,
} from "@/lib/firebase/firestore";
import { activityEditPath, activityPath } from "@/lib/routes";
import { formatInr } from "@/lib/utils";
import type { Activity, PaymentEntry } from "@/types";

function paymentWhen(entry: PaymentEntry): Date {
  const value = entry.paidAt;
  if (value instanceof Date) return value;
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(String(value));
}

function ActivityDetailPageContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const router = useRouter();
  const { isAdmin, firebaseUser, appUser } = useAuth();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setError("Missing activity id.");
      setActivity(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await getActivity(id);
      if (!data) {
        setError("Activity not found.");
        setActivity(null);
      } else {
        setActivity(data);
      }
    } catch {
      setError("Failed to load activity.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteActivity(id);
      toast.success("Activity deleted");
      router.push("/activities");
    } catch {
      toast.error("Delete failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicate() {
    if (!activity || !firebaseUser || !appUser) return;
    setBusy(true);
    try {
      const newId = await createActivity({
        activityDate: activityDateToJs(activity),
        agentId: activity.agentId,
        agentNameSnapshot: activity.agentNameSnapshot,
        stay: activity.stay,
        totalPax: activity.totalPax,
        btgKkgZrbgPax: activity.btgKkgZrbgPax,
        ziplinePax: activity.ziplinePax,
        shortRaftPax: activity.shortRaftPax,
        midRaftPax: activity.midRaftPax,
        vehicleInfo: activity.vehicleInfo,
        vehicleTrips: activity.vehicleTrips,
        labourSalary: activity.labourSalary,
        amount: activity.amount,
        paidAmount: 0,
        expenses: activity.expenses.map((e) => ({
          ...e,
          id: crypto.randomUUID(),
        })),
        notes: activity.notes,
        createdBy: firebaseUser.uid,
        createdByName: appUser.name,
      });
      toast.success("Activity duplicated");
      router.push(activityPath(newId));
    } catch {
      toast.error("Duplicate failed");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !activity) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-red-600">
          {error || "Not found"}
          <div className="mt-3">
            <Button asChild variant="outline" size="sm">
              <Link href="/activities">Back</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const expensesTotal = calculateTotalExpenses(activity.expenses);
  const net = calculateNetAmount(activity.amount, activity.expenses);
  const history = [...(activity.paymentHistory || [])].sort(
    (a, b) => paymentWhen(b).getTime() - paymentWhen(a).getTime()
  );

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{activity.agentNameSnapshot}</h1>
          <p className="text-sm text-[var(--muted)]">
            {formatDisplayDate(activityDateToJs(activity))}
          </p>
        </div>
        <Badge status={activity.paymentStatus} />
      </div>

      <div className="flex flex-wrap gap-2">
        {activity.balanceAmount > 0 && (
          <Button size="sm" onClick={() => setCollectOpen(true)}>
            <IndianRupee className="h-4 w-4" />
            Collect {formatInr(activity.balanceAmount)}
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <Link href={activityEditPath(activity.id)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleDuplicate()}
          disabled={busy}
        >
          <Copy className="h-4 w-4" />
          Duplicate
        </Button>
        {isAdmin && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Basics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Stay" value={activity.stay ? "Yes" : "No"} />
            <Row label="Total PAX" value={String(activity.totalPax)} />
            <div>
              <p className="text-[var(--muted)]">Breakdown</p>
              <PaxBreakdown activity={activity} className="mt-1 text-sm" />
            </div>
            <Row label="Vehicle" value={activity.vehicleInfo || "—"} />
            <Row label="Trips" value={String(activity.vehicleTrips)} />
            <Row
              label="Labour salary"
              value={formatInr(activity.labourSalary)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Amount" value={formatInr(activity.amount)} />
            <Row label="Paid" value={formatInr(activity.paidAmount)} />
            <Row label="Balance" value={formatInr(activity.balanceAmount)} />
            <Row label="Expenses" value={formatInr(expensesTotal)} />
            <Row label="Net" value={formatInr(net)} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment trail</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No payment entries yet.
              {activity.paidAmount > 0
                ? ` Paid total shows ${formatInr(activity.paidAmount)} without a dated trail.`
                : ""}
            </p>
          ) : (
            <ul className="space-y-2">
              {history.map((p) => (
                <li
                  key={p.id}
                  className="rounded-2xl border border-[var(--border)] bg-white/70 px-3 py-2.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{formatInr(p.amount)}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {p.method}
                        {p.collectedByName ? ` · ${p.collectedByName}` : ""}
                      </p>
                      {p.notes && (
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {p.notes}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-xs text-[var(--muted)]">
                      {format(paymentWhen(p), "d MMM yyyy, h:mm a")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          {activity.expenses.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No expenses.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {activity.expenses.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--accent-soft)]/40 px-3 py-2"
                >
                  <div>
                    <p className="font-medium">{e.type}</p>
                    {e.notes && (
                      <p className="text-xs text-[var(--muted)]">{e.notes}</p>
                    )}
                  </div>
                  <p>{formatInr(e.amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {(activity.notes || activity.createdByName) && (
        <Card>
          <CardHeader>
            <CardTitle>Meta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {activity.notes && <Row label="Notes" value={activity.notes} />}
            <Row label="Created by" value={activity.createdByName} />
          </CardContent>
        </Card>
      )}

      <CollectPaymentDialog
        activity={activity}
        open={collectOpen}
        onOpenChange={setCollectOpen}
        onCollected={setActivity}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete activity?</DialogTitle>
            <DialogDescription>
              This permanently removes the activity. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              disabled={busy}
              onClick={() => void handleDelete()}
            >
              {busy ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}


export default function ActivityDetailPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-slate-500">Loading…</div>}>
      <ActivityDetailPageContent />
    </Suspense>
  );
}
