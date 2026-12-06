"use client";

import {useEffect, useState, Suspense} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ActivityForm } from "@/components/activities/activity-form";
import { Skeleton } from "@/components/ui/skeleton";
import type { ActivityFormValues } from "@/schemas";
import { toInputDate } from "@/lib/dates";
import {
  activityDateToJs,
  getActivity,
  listAgents,
  updateActivity,
} from "@/lib/firebase/firestore";
import { activityPath } from "@/lib/routes";
import type { Activity, Agent } from "@/types";

function EditActivityPageContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!id) {
        toast.error("Missing activity id");
        setLoading(false);
        return;
      }
      try {
        const [agentList, data] = await Promise.all([
          listAgents(),
          getActivity(id),
        ]);
        setAgents(agentList);
        setActivity(data);
      } catch {
        toast.error("Failed to load activity");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleSubmit(values: ActivityFormValues) {
    const agent = agents.find((a) => a.id === values.agentId);
    if (!agent) {
      toast.error("Select a valid agent");
      return;
    }
    setSubmitting(true);
    try {
      await updateActivity(id, {
        activityDate: new Date(`${values.activityDate}T12:00:00`),
        agentId: values.agentId,
        agentNameSnapshot: agent.name,
        stay: values.stay,
        totalPax: values.totalPax,
        btgKkgZrbgPax: values.btgKkgZrbgPax,
        ziplinePax: values.ziplinePax,
        shortRaftPax: values.shortRaftPax,
        midRaftPax: values.midRaftPax,
        vehicleInfo: values.vehicleInfo,
        vehicleTrips: values.vehicleTrips,
        labourSalary: values.labourSalary,
        amount: values.amount,
        paidAmount: values.paidAmount,
        expenses: values.expenses,
        notes: values.notes,
      });
      toast.success("Activity updated");
      router.push(activityPath(id));
    } catch {
      toast.error("Failed to update");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!activity) {
    return (
      <p className="text-sm text-red-600">Activity not found.</p>
    );
  }

  const defaults: ActivityFormValues = {
    activityDate: toInputDate(activityDateToJs(activity)),
    agentId: activity.agentId,
    stay: activity.stay,
    totalPax: activity.totalPax,
    btgKkgZrbgPax: activity.btgKkgZrbgPax,
    ziplinePax: activity.ziplinePax,
    shortRaftPax: activity.shortRaftPax,
    midRaftPax: activity.midRaftPax,
    vehicleInfo: activity.vehicleInfo || "",
    vehicleTrips: activity.vehicleTrips,
    labourSalary: activity.labourSalary,
    amount: activity.amount,
    paidAmount: activity.paidAmount,
    expenses: activity.expenses.map((e) => ({
      id: e.id,
      type: String(e.type || "Other"),
      amount: e.amount,
      notes: e.notes,
    })),
    notes: activity.notes || "",
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-4">
      <h1
        className="text-2xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-display), serif" }}
      >
        Edit activity
      </h1>
      <ActivityForm
        agents={agents}
        defaultValues={defaults}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Update activity"
      />
    </div>
  );
}


export default function EditActivityPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-slate-500">Loading…</div>}>
      <EditActivityPageContent />
    </Suspense>
  );
}
