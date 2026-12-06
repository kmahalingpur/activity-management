"use client";

import {useCallback, useEffect, useState, Suspense} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileText, Pencil } from "lucide-react";
import { ActivityCard } from "@/components/activities/activity-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  endOfThisMonth,
  startOfThisMonth,
} from "@/lib/dates";
import {
  getAgent,
  listActivities,
  updateAgent,
} from "@/lib/firebase/firestore";
import { agentEditPath, agentStatementPath } from "@/lib/routes";
import { summarizeActivities } from "@/lib/summaries";
import { formatInr } from "@/lib/utils";
import type { Activity, Agent } from "@/types";
import { toast } from "sonner";

function AgentDetailPageContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const [agent, setAgent] = useState<Agent | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setError("Missing agent id.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [a, result] = await Promise.all([
        getAgent(id),
        listActivities({ agentId: id }, 30),
      ]);
      if (!a) {
        setError("Agent not found.");
        return;
      }
      setAgent(a);
      setActivities(result.items);
    } catch {
      setError("Failed to load agent.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleActive() {
    if (!agent) return;
    try {
      await updateAgent(agent.id, { active: !agent.active });
      setAgent({ ...agent, active: !agent.active });
      toast.success(agent.active ? "Agent deactivated" : "Agent activated");
    } catch {
      toast.error("Update failed");
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !agent) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-red-600">
          {error || "Not found"}
        </CardContent>
      </Card>
    );
  }

  const summary = summarizeActivities(activities);
  const monthRange = { start: startOfThisMonth(), end: endOfThisMonth() };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{agent.name}</h1>
          <p className="text-sm text-slate-500">
            {agent.phone || agent.email || "No contact info"}
          </p>
        </div>
        <span
          className={
            agent.active
              ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
              : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
          }
        >
          {agent.active ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={agentEditPath(agent.id)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={agentStatementPath(agent.id)}>
            <FileText className="h-4 w-4" />
            Statement
          </Link>
        </Button>
        <Button variant="secondary" size="sm" onClick={() => void toggleActive()}>
          {agent.active ? "Deactivate" : "Activate"}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total activities", value: String(summary.count) },
          { label: "Total PAX", value: String(summary.totalPax) },
          { label: "Total amount", value: formatInr(summary.revenue) },
          { label: "Total paid", value: formatInr(summary.collected) },
          {
            label: "Outstanding",
            value: formatInr(summary.outstanding),
          },
        ].map((m) => (
          <Card key={m.label}>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-slate-500">
                {m.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {agent.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600">
            {agent.notes}
          </CardContent>
        </Card>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Activity history</h2>
          <p className="text-xs text-slate-500">
            Recent · month starts {monthRange.start.toLocaleDateString("en-IN")}
          </p>
        </div>
        {activities.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-slate-500">
              No activities for this agent yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {activities.map((a) => (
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
    </div>
  );
}


export default function AgentDetailPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-slate-500">Loading…</div>}>
      <AgentDetailPageContent />
    </Suspense>
  );
}
