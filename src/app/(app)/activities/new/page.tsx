"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ActivityForm } from "@/components/activities/activity-form";
import { useAuth } from "@/components/providers/auth-provider";
import { Skeleton } from "@/components/ui/skeleton";
import type { ActivityFormValues } from "@/schemas";
import { createActivity, listAgents } from "@/lib/firebase/firestore";
import { activityPath } from "@/lib/routes";
import type { Agent } from "@/types";

export default function NewActivityPage() {
  const { firebaseUser, appUser } = useAuth();
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        setAgents(await listAgents(false));
      } catch {
        toast.error("Failed to load agents");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSubmit(values: ActivityFormValues) {
    if (!firebaseUser || !appUser) return;
    const agent = agents.find((a) => a.id === values.agentId);
    if (!agent) {
      toast.error("Select a valid agent");
      return;
    }
    setSubmitting(true);
    try {
      const id = await createActivity({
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
        createdBy: firebaseUser.uid,
        createdByName: appUser.name,
      });
      toast.success("Activity saved");
      router.push(activityPath(id));
    } catch {
      toast.error("Failed to save activity");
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

  return (
    <div className="space-y-4 pb-24 lg:pb-4">
      <h1
        className="text-2xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-display), serif" }}
      >
        Add activity
      </h1>
      <ActivityForm
        agents={agents}
        onSubmit={handleSubmit}
        submitting={submitting}
      />
    </div>
  );
}
