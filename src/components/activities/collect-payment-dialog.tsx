"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { IndianRupee } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAYMENT_METHODS } from "@/lib/constants";
import { calculateBalance } from "@/lib/calculations";
import { collectPayment } from "@/lib/firebase/firestore";
import { formatInr } from "@/lib/utils";
import type { Activity } from "@/types";

type CollectPaymentDialogProps = {
  activity: Activity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCollected?: (activity: Activity) => void;
};

export function CollectPaymentDialog({
  activity,
  open,
  onOpenChange,
  onCollected,
}: CollectPaymentDialogProps) {
  const { firebaseUser, appUser } = useAuth();
  const pending = useMemo(
    () =>
      activity
        ? calculateBalance(activity.amount, activity.paidAmount)
        : 0,
    [activity]
  );
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && activity) {
      setAmount(pending > 0 ? String(pending) : "");
      setMethod(PAYMENT_METHODS[0]);
      setNotes("");
    }
  }, [open, activity, pending]);

  async function handleSubmit() {
    if (!activity || !firebaseUser || !appUser) return;
    const value = Number(amount);
    if (!(value > 0)) {
      toast.error("Enter a valid amount");
      return;
    }
    if (value > pending) {
      toast.error(`Pending is only ${formatInr(pending)}`);
      return;
    }

    setSubmitting(true);
    try {
      const updated = await collectPayment({
        activityId: activity.id,
        amount: value,
        method,
        notes,
        collectedBy: firebaseUser.uid,
        collectedByName: appUser.name,
      });
      toast.success(`Collected ${formatInr(value)}`);
      onCollected?.(updated);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not collect payment"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Collect pending payment</DialogTitle>
          <DialogDescription>
            {activity
              ? `${activity.agentNameSnapshot} · due ${formatInr(pending)}`
              : "Collect payment"}
          </DialogDescription>
        </DialogHeader>

        {activity && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[var(--accent-soft)]/70 px-3 py-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--muted)]">Invoice</span>
                <span className="font-semibold">
                  {formatInr(activity.amount)}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-2">
                <span className="text-[var(--muted)]">Already paid</span>
                <span className="font-semibold">
                  {formatInr(activity.paidAmount)}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-2">
                <span className="text-[var(--muted)]">Pending</span>
                <span className="font-semibold text-amber-700">
                  {formatInr(pending)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="collectAmount">Collect amount</Label>
              <Input
                id="collectAmount"
                type="number"
                min={0}
                step="1"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setAmount(String(pending))}
                >
                  Full pending
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="collectNotes">Notes (optional)</Label>
              <Input
                id="collectNotes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Received from agent"
              />
            </div>

            {(activity.paymentHistory?.length || 0) > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Payment trail</p>
                <ul className="max-h-36 space-y-2 overflow-y-auto text-sm">
                  {[...(activity.paymentHistory || [])]
                    .slice()
                    .reverse()
                    .map((p) => {
                      const when =
                        p.paidAt instanceof Date
                          ? p.paidAt
                          : "toDate" in (p.paidAt as object)
                            ? (
                                p.paidAt as { toDate: () => Date }
                              ).toDate()
                            : new Date(String(p.paidAt));
                      return (
                        <li
                          key={p.id}
                          className="rounded-xl border border-[var(--border)] bg-white/70 px-3 py-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">
                              {formatInr(p.amount)}
                            </span>
                            <span className="text-xs text-[var(--muted)]">
                              {format(when, "d MMM yyyy, h:mm a")}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--muted)]">
                            {p.method}
                            {p.collectedByName ? ` · ${p.collectedByName}` : ""}
                            {p.notes ? ` · ${p.notes}` : ""}
                          </p>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting || pending <= 0}
              >
                <IndianRupee className="h-4 w-4" />
                {submitting ? "Saving…" : "Collect"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
