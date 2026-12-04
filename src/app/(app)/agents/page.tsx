"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { listAgents } from "@/lib/firebase/firestore";
import { agentPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { Agent } from "@/types";

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listAgents(true);
      setAgents(list);
    } catch {
      setError("Failed to load agents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = agents.filter((a) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      a.name.toLowerCase().includes(s) ||
      (a.phone || "").toLowerCase().includes(s) ||
      (a.email || "").toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Agents</h1>
        <Button asChild>
          <Link href="/agents/new">
            <Plus className="h-4 w-4" />
            Add
          </Link>
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-9"
          placeholder="Search agents…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-red-600">
            {error}
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No agents found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((agent) => (
            <Link
              key={agent.id}
              href={agentPath(agent.id)}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 hover:bg-sky-50/40"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {agent.name}
                </p>
                <p className="truncate text-sm text-slate-500">
                  {agent.phone || agent.email || "No contact"}
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                  agent.active
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {agent.active ? "Active" : "Inactive"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
