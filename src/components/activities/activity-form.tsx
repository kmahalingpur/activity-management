"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useFieldArray,
  useForm,
  useWatch,
  type Resolver,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import {
  activityFormSchema,
  type ActivityFormValues,
} from "@/schemas";
import type { Agent } from "@/types";
import { EXPENSE_TYPES } from "@/lib/constants";
import { calculateActivityPax, calculateBalance } from "@/lib/calculations";
import { formatInr } from "@/lib/utils";
import { getAppSettings } from "@/lib/firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/date-field";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const defaultFormValues: ActivityFormValues = {
  activityDate: new Date().toISOString().slice(0, 10),
  agentId: "",
  stay: false,
  totalPax: 0,
  btgKkgZrbgPax: 0,
  ziplinePax: 0,
  shortRaftPax: 0,
  midRaftPax: 0,
  vehicleInfo: "",
  vehicleTrips: 0,
  labourSalary: 0,
  amount: 0,
  paidAmount: 0,
  expenses: [],
  notes: "",
};

type ActivityFormProps = {
  agents: Agent[];
  defaultValues?: Partial<ActivityFormValues>;
  onSubmit: (values: ActivityFormValues) => Promise<void> | void;
  submitting?: boolean;
  submitLabel?: string;
};

export function ActivityForm({
  agents,
  defaultValues,
  onSubmit,
  submitting = false,
  submitLabel = "Save activity",
}: ActivityFormProps) {
  const router = useRouter();
  const [expenseTypes, setExpenseTypes] = useState<string[]>([...EXPENSE_TYPES]);
  const form = useForm<ActivityFormValues>({
    resolver: zodResolver(
      activityFormSchema
    ) as Resolver<ActivityFormValues>,
    defaultValues: { ...defaultFormValues, ...defaultValues },
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "expenses",
  });

  const btg = useWatch({ control: form.control, name: "btgKkgZrbgPax" }) || 0;
  const zip = useWatch({ control: form.control, name: "ziplinePax" }) || 0;
  const shortRaft = useWatch({ control: form.control, name: "shortRaftPax" }) || 0;
  const midRaft = useWatch({ control: form.control, name: "midRaftPax" }) || 0;
  const amount = useWatch({ control: form.control, name: "amount" }) || 0;
  const paidAmount = useWatch({ control: form.control, name: "paidAmount" }) || 0;
  const stay = useWatch({ control: form.control, name: "stay" });
  const agentId = useWatch({ control: form.control, name: "agentId" });
  const livePax = calculateActivityPax({
    btgKkgZrbgPax: Number(btg) || 0,
    ziplinePax: Number(zip) || 0,
    shortRaftPax: Number(shortRaft) || 0,
    midRaftPax: Number(midRaft) || 0,
  });
  const balance = calculateBalance(Number(amount), Number(paidAmount));

  useEffect(() => {
    router.prefetch("/dashboard");
    router.prefetch("/activities");
  }, [router]);

  useEffect(() => {
    void getAppSettings()
      .then((s) => {
        if (s.expenseTypes?.length) setExpenseTypes(s.expenseTypes);
      })
      .catch(() => {
        /* keep defaults */
      });
  }, []);

  useEffect(() => {
    form.setValue("totalPax", livePax, {
      shouldValidate: false,
      shouldDirty: false,
    });
  }, [livePax, form]);

  function handleCancel() {
    router.push("/dashboard");
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Basic information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="activityDate">Date</Label>
              <DateField
                id="activityDate"
                {...form.register("activityDate")}
              />
              {form.formState.errors.activityDate && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.activityDate.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Agent</Label>
              <Select
                value={agentId}
                onValueChange={(v) =>
                  form.setValue("agentId", v, { shouldValidate: true })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select agent" />
                </SelectTrigger>
                <SelectContent>
                  {agents
                    .filter((a) => a.active)
                    .map((agent) => (
                      <SelectItem key={agent.id} value={agent.id}>
                        {agent.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {form.formState.errors.agentId && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.agentId.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Stay</Label>
              <Select
                value={stay ? "yes" : "no"}
                onValueChange={(v) => form.setValue("stay", v === "yes")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="totalPax">Total PAX</Label>
              <Input
                id="totalPax"
                type="number"
                readOnly
                className="bg-[var(--accent-soft)]/40"
                {...form.register("totalPax")}
              />
              {form.formState.errors.totalPax && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.totalPax.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activities PAX</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="btgKkgZrbgPax">BTG / KKG / ZRBG</Label>
              <Input
                id="btgKkgZrbgPax"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register("btgKkgZrbgPax")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ziplinePax">Zipline</Label>
              <Input
                id="ziplinePax"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register("ziplinePax")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shortRaftPax">Short Raft</Label>
              <Input
                id="shortRaftPax"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register("shortRaftPax")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="midRaftPax">Mid Raft</Label>
              <Input
                id="midRaftPax"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register("midRaftPax")}
              />
            </div>
            <p className="sm:col-span-2 text-sm font-medium text-[var(--accent)]">
              Live total:{" "}
              <span className="font-semibold">{livePax} PAX</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vehicle</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="vehicleInfo">Vehicle info</Label>
              <Input id="vehicleInfo" {...form.register("vehicleInfo")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vehicleTrips">Vehicle trips</Label>
              <Input
                id="vehicleTrips"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register("vehicleTrips")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Labour</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-xs space-y-1.5">
              <Label htmlFor="labourSalary">Labour salary</Label>
              <Input
                id="labourSalary"
                type="number"
                min={0}
                inputMode="decimal"
                {...form.register("labourSalary")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                min={0}
                inputMode="decimal"
                {...form.register("amount")}
              />
              {form.formState.errors.amount && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.amount.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paidAmount">Paid amount</Label>
              <Input
                id="paidAmount"
                type="number"
                min={0}
                inputMode="decimal"
                {...form.register("paidAmount")}
              />
              {form.formState.errors.paidAmount && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.paidAmount.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Balance</Label>
              <Input
                readOnly
                className="bg-[var(--accent-soft)]/40"
                value={formatInr(balance)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Expenses</CardTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
            onClick={() =>
              append({
                id: crypto.randomUUID(),
                type: expenseTypes[expenseTypes.length - 1] || "Other",
                amount: 0,
                notes: "",
              })
            }
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {fields.length === 0 && (
              <p className="text-sm text-[var(--muted)]">No expenses added.</p>
            )}
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="grid gap-3 rounded-2xl border border-[var(--border)] bg-white/60 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
              >
                <div className="space-y-1.5">
                  <Label>Type</Label>
                <Select
                  value={form.watch(`expenses.${index}.type`)}
                  onValueChange={(v) =>
                    form.setValue(`expenses.${index}.type`, v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    {...form.register(`expenses.${index}.amount`)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Notes</Label>
                  <Input {...form.register(`expenses.${index}.notes`)} />
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                    aria-label="Remove expense"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              className="min-h-24 w-full rounded-2xl border border-[var(--border)] bg-white/80 px-3.5 py-3 text-base shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] placeholder:text-[var(--muted)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              placeholder="Optional notes"
              {...form.register("notes")}
            />
          </CardContent>
        </Card>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-40 px-4 lg:static lg:bottom-auto lg:z-auto lg:mt-3 lg:px-0 lg:pb-0">
        <div className="pointer-events-auto mx-auto grid max-w-6xl grid-cols-2 gap-2.5 rounded-2xl border border-[var(--border)] bg-white p-2.5 shadow-[0_8px_28px_rgba(16,34,31,0.12)] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <Button
            type="button"
            variant="secondary"
            className="h-12 w-full"
            onClick={handleCancel}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="h-12 w-full"
            disabled={submitting}
          >
            {submitting ? "Saving…" : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
