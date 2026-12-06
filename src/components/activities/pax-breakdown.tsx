import type { Activity } from "@/types";
import { cn } from "@/lib/utils";

type PaxFields = Pick<
  Activity,
  "btgKkgZrbgPax" | "ziplinePax" | "shortRaftPax" | "midRaftPax"
>;

export function PaxBreakdown({
  activity,
  className,
}: {
  activity: PaxFields;
  className?: string;
}) {
  const parts = [
    { label: "BTG", value: activity.btgKkgZrbgPax },
    { label: "Zipline", value: activity.ziplinePax },
    { label: "Short Raft", value: activity.shortRaftPax },
    { label: "Mid Raft", value: activity.midRaftPax },
  ];

  return (
    <p className={cn("text-xs text-slate-500", className)}>
      {parts.map((p) => `${p.label} ${p.value || 0}`).join(" · ")}
    </p>
  );
}
