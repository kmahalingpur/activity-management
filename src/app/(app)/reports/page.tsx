"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, FileDown } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateField } from "@/components/ui/date-field";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { REPORT_DATE_PRESETS } from "@/lib/constants";
import {
  endOfThisMonth,
  endOfThisWeek,
  endOfToday,
  formatDisplayDate,
  startOfThisMonth,
  startOfThisWeek,
  startOfToday,
} from "@/lib/dates";
import { exportActivitiesToExcel, exportSuccessMessage } from "@/lib/exports/excel";
import { exportReportPdf } from "@/lib/exports/pdf";
import {
  activityDateToJs,
  listActivitiesInRange,
  listAgents,
} from "@/lib/firebase/firestore";
import { summarizeActivities, summarizeByAgent } from "@/lib/summaries";
import { formatInr, formatInrPdf, formatCompactInr } from "@/lib/utils";
import type { Activity, Agent } from "@/types";

type Preset = (typeof REPORT_DATE_PRESETS)[number]["value"];

export default function ReportsPage() {
  const [preset, setPreset] = useState<Preset>("month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [agentId, setAgentId] = useState("all");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const range = useMemo(() => {
    if (preset === "today") {
      return { start: startOfToday(), end: endOfToday(), label: "Today" };
    }
    if (preset === "week") {
      return {
        start: startOfThisWeek(),
        end: endOfThisWeek(),
        label: "This week",
      };
    }
    if (preset === "custom" && customStart && customEnd) {
      return {
        start: new Date(`${customStart}T00:00:00`),
        end: new Date(`${customEnd}T23:59:59`),
        label: `${formatDisplayDate(customStart)} – ${formatDisplayDate(customEnd)}`,
      };
    }
    return {
      start: startOfThisMonth(),
      end: endOfThisMonth(),
      label: "This month",
    };
  }, [preset, customStart, customEnd]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [agentList, items] = await Promise.all([
        listAgents(),
        listActivitiesInRange(
          range.start,
          range.end,
          agentId === "all" ? undefined : agentId
        ),
      ]);
      setAgents(agentList);
      setActivities(items);
    } catch {
      toast.error("Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [range.start, range.end, agentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = summarizeActivities(activities);
  const byAgent = summarizeByAgent(activities);

  const paxChart = [
    { name: "BTG/KKG/ZRBG", value: summary.btgKkgZrbgPax },
    { name: "Zipline", value: summary.ziplinePax },
    { name: "Short Raft", value: summary.shortRaftPax },
    { name: "Mid Raft", value: summary.midRaftPax },
  ];

  const outstandingChart = byAgent
    .filter((a) => a.balance > 0)
    .slice(0, 8)
    .map((a) => ({ name: a.agentName, balance: a.balance }));

  async function handleExcel() {
    try {
      const result = await exportActivitiesToExcel(
        activities,
        "activity-mgmt-report.xlsx"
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
        title: "Operations report",
        period: range.label,
        summary: [
          { label: "Activities", value: String(summary.count) },
          { label: "PAX", value: String(summary.totalPax) },
          { label: "Revenue", value: formatInrPdf(summary.revenue) },
          { label: "Collected", value: formatInrPdf(summary.collected) },
          { label: "Outstanding", value: formatInrPdf(summary.outstanding) },
          { label: "Expenses", value: formatInrPdf(summary.expenses) },
          { label: "Net", value: formatInrPdf(summary.net) },
        ],
        rows: activities.map((a) => [
          formatDisplayDate(activityDateToJs(a)),
          a.agentNameSnapshot,
          a.totalPax,
          formatInrPdf(a.amount),
          formatInrPdf(a.paidAmount),
          formatInrPdf(a.balanceAmount),
        ]),
      });
      toast.success(exportSuccessMessage(result, "PDF"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/cancel|dismiss/i.test(msg)) return;
      toast.error("PDF export failed");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-bold">Reports</h1>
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

      <div className="flex flex-wrap gap-2">
        {REPORT_DATE_PRESETS.map((p) => (
          <Button
            key={p.value}
            size="sm"
            variant={preset === p.value ? "default" : "outline"}
            onClick={() => setPreset(p.value)}
          >
            {p.label}
          </Button>
        ))}
      </div>

      <div className="space-y-3">
        {preset === "custom" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1">
              <Label className="text-xs">From</Label>
              <DateField
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
            </div>
            <div className="min-w-0 space-y-1">
              <Label className="text-xs">To</Label>
              <DateField
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </div>
          </div>
        )}
        <div className="min-w-0 space-y-1 sm:max-w-xs">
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
      </div>

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
            {[
              { label: "Activities", value: String(summary.count) },
              { label: "Total PAX", value: String(summary.totalPax) },
              { label: "Revenue", value: formatCompactInr(summary.revenue) },
              { label: "Collected", value: formatCompactInr(summary.collected) },
              {
                label: "Outstanding",
                value: formatCompactInr(summary.outstanding),
              },
              { label: "Expenses", value: formatCompactInr(summary.expenses) },
              { label: "Net", value: formatCompactInr(summary.net) },
            ].map((m) => (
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

          <Card>
            <CardHeader>
              <CardTitle>Activity-wise PAX</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
              {paxChart.map((p) => (
                <div
                  key={p.name}
                  className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"
                >
                  <span>{p.name}</span>
                  <span className="font-medium">{p.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {summary.totalPax > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>PAX by activity type</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paxChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {outstandingChart.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Outstanding by agent</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outstandingChart} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={100}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip formatter={(v) => formatInr(Number(v))} />
                    <Bar
                      dataKey="balance"
                      fill="#f59e0b"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Agent summary</CardTitle>
            </CardHeader>
            <CardContent>
              {byAgent.length === 0 ? (
                <p className="text-sm text-slate-500">No data for this period.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-3">Agent</th>
                        <th className="py-2 pr-3">Activities</th>
                        <th className="py-2 pr-3">PAX</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Paid</th>
                        <th className="py-2">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byAgent.map((row) => {
                        const agentPax = activities
                          .filter((a) => a.agentId === row.agentId)
                          .reduce((s, a) => s + a.totalPax, 0);
                        return (
                          <tr key={row.agentId} className="border-t border-slate-100">
                            <td className="py-2 pr-3 font-medium">
                              {row.agentName}
                            </td>
                            <td className="py-2 pr-3">{row.count}</td>
                            <td className="py-2 pr-3">{agentPax}</td>
                            <td className="py-2 pr-3">{formatInr(row.amount)}</td>
                            <td className="py-2 pr-3">{formatInr(row.paid)}</td>
                            <td className="py-2">{formatInr(row.balance)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
