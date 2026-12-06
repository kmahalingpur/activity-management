import type { Activity } from "@/types";
import {
  calculateNetAmount,
  calculateTotalExpenses,
} from "@/lib/calculations";

export type ActivitySummary = {
  count: number;
  totalPax: number;
  btgKkgZrbgPax: number;
  ziplinePax: number;
  shortRaftPax: number;
  midRaftPax: number;
  revenue: number;
  collected: number;
  outstanding: number;
  expenses: number;
  net: number;
  labourSalary: number;
};

export function summarizeActivities(activities: Activity[]): ActivitySummary {
  return activities.reduce<ActivitySummary>(
    (acc, a) => {
      const expenses = calculateTotalExpenses(a.expenses);
      return {
        count: acc.count + 1,
        totalPax: acc.totalPax + (a.totalPax || 0),
        btgKkgZrbgPax: acc.btgKkgZrbgPax + (a.btgKkgZrbgPax || 0),
        ziplinePax: acc.ziplinePax + (a.ziplinePax || 0),
        shortRaftPax: acc.shortRaftPax + (a.shortRaftPax || 0),
        midRaftPax: acc.midRaftPax + (a.midRaftPax || 0),
        revenue: acc.revenue + (a.amount || 0),
        collected: acc.collected + (a.paidAmount || 0),
        outstanding: acc.outstanding + (a.balanceAmount || 0),
        expenses: acc.expenses + expenses,
        net: acc.net + calculateNetAmount(a.amount, a.expenses),
        labourSalary: acc.labourSalary + (a.labourSalary || 0),
      };
    },
    {
      count: 0,
      totalPax: 0,
      btgKkgZrbgPax: 0,
      ziplinePax: 0,
      shortRaftPax: 0,
      midRaftPax: 0,
      revenue: 0,
      collected: 0,
      outstanding: 0,
      expenses: 0,
      net: 0,
      labourSalary: 0,
    }
  );
}

export type AgentBalanceRow = {
  agentId: string;
  agentName: string;
  count: number;
  amount: number;
  paid: number;
  balance: number;
};

export function summarizeByAgent(activities: Activity[]): AgentBalanceRow[] {
  const map = new Map<string, AgentBalanceRow>();
  for (const a of activities) {
    const existing = map.get(a.agentId);
    if (existing) {
      existing.count += 1;
      existing.amount += a.amount || 0;
      existing.paid += a.paidAmount || 0;
      existing.balance += a.balanceAmount || 0;
    } else {
      map.set(a.agentId, {
        agentId: a.agentId,
        agentName: a.agentNameSnapshot,
        count: 1,
        amount: a.amount || 0,
        paid: a.paidAmount || 0,
        balance: a.balanceAmount || 0,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.balance - a.balance);
}
