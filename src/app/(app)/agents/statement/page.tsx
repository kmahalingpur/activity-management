"use client";

import {useCallback, useEffect, useMemo, useState, Suspense} from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateField } from "@/components/ui/date-field";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  endOfThisMonth,
  formatDisplayDate,
  startOfThisMonth,
} from "@/lib/dates";
import { exportActivitiesToExcel, exportSuccessMessage } from "@/lib/exports/excel";
import { exportReportPdf } from "@/lib/exports/pdf";
import {
  activityDateToJs,
  getAgent,
  listActivitiesInRange,
} from "@/lib/firebase/firestore";
import { summarizeActivities } from "@/lib/summaries";
import { formatInr, formatInrPdf } from "@/lib/utils";
import type { Activity, Agent } from "@/types";

function AgentStatementPageContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const [agent, setAgent] = useState<Agent | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(
    () => startOfThisMonth().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(
    () => endOfThisMonth().toISOString().slice(0, 10)
  );

  const load = useCallback(async () => {
    if (!id) {
      toast.error("Missing agent id");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const a = await getAgent(id);
      setAgent(a);
      if (!a) return;
      const items = await listActivitiesInRange(
        new Date(`${startDate}T00:00:00`),
        new Date(`${endDate}T23:59:59`),
        id
      );
      setActivities(items);
    } catch {
      toast.error("Failed to load statement");
    } finally {
      setLoading(false);
    }
  }, [id, startDate, endDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => summarizeActivities(activities), [activities]);
  const periodLabel = `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`;

  async function handleExcel() {
    try {
      const result = await exportActivitiesToExcel(
        activities,
        `statement-${agent?.name || "agent"}.xlsx`
      );
      toast.success(exportSuccessMessage(result, "Excel"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/cancel|dismiss/i.test(msg)) return;
      toast.error("Excel export failed");
    }
  }

  async function handlePdf() {
    try {
      const result = await exportReportPdf({
        title: `Agent statement — ${agent?.name || ""}`,
        period: periodLabel,
        summary: [
          { label: "Activities", value: String(summary.count) },
          { label: "PAX", value: String(summary.totalPax) },
          { label: "Amount", value: formatInrPdf(summary.revenue) },
          { label: "Paid", value: formatInrPdf(summary.collected) },
          { label: "Balance", value: formatInrPdf(summary.outstanding) },
        ],
        columns: ["Date", "PAX", "Amount", "Paid", "Balance"],
        rows: activities.map((a) => [
          formatDisplayDate(activityDateToJs(a)),
          a.totalPax,
          formatInrPdf(a.amount),
          formatInrPdf(a.paidAmount),
          formatInrPdf(a.balanceAmount),
        ]),
        filename: `statement-${agent?.name || "agent"}.pdf`,
      });
      toast.success(exportSuccessMessage(result, "PDF"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/cancel|dismiss/i.test(msg)) return;
      toast.error("PDF export failed");
    }
  }

  if (loading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!agent) {
    return <p className="text-sm text-red-600">Agent not found.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Statement</h1>
          <p className="text-sm text-slate-500">{agent.name}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleExcel()}>
            <Download className="h-4 w-4" />
            Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handlePdf()}>
            <FileDown className="h-4 w-4" />
            PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-2 gap-3 pt-4">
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
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          { label: "Activities", value: String(summary.count) },
          { label: "PAX", value: String(summary.totalPax) },
          { label: "Amount", value: formatInr(summary.revenue) },
          { label: "Paid", value: formatInr(summary.collected) },
          { label: "Balance", value: formatInr(summary.outstanding) },
        ].map((m) => (
          <Card key={m.label}>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs text-slate-500">{m.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-semibold">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {activities.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No activities in this period.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">PAX</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Balance</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id} className="border-b border-slate-50">
                  <td className="px-4 py-3">
                    {formatDisplayDate(activityDateToJs(a))}
                  </td>
                  <td className="px-4 py-3">{a.totalPax}</td>
                  <td className="px-4 py-3">{formatInr(a.amount)}</td>
                  <td className="px-4 py-3">{formatInr(a.paidAmount)}</td>
                  <td className="px-4 py-3">{formatInr(a.balanceAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


export default function AgentStatementPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-slate-500">Loading…</div>}>
      <AgentStatementPageContent />
    </Suspense>
  );
}
