import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";

export function startOfToday(): Date {
  return startOfDay(new Date());
}

export function endOfToday(): Date {
  return endOfDay(new Date());
}

export function startOfYesterday(): Date {
  return startOfDay(subDays(new Date(), 1));
}

export function endOfYesterday(): Date {
  return endOfDay(subDays(new Date(), 1));
}

export function startOfThisWeek(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 1 });
}

export function endOfThisWeek(): Date {
  return endOfWeek(new Date(), { weekStartsOn: 1 });
}

export function startOfThisMonth(): Date {
  return startOfMonth(new Date());
}

export function endOfThisMonth(): Date {
  return endOfMonth(new Date());
}

export function formatDisplayDate(
  value: Date | string | { toDate: () => Date } | null | undefined
): string {
  if (!value) return "—";
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    date = new Date(value);
  } else if (typeof value === "object" && "toDate" in value) {
    date = value.toDate();
  } else {
    return "—";
  }
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "d MMM yyyy");
}

export function toInputDate(
  value: Date | string | { toDate: () => Date } | null | undefined
): string {
  if (!value) return format(new Date(), "yyyy-MM-dd");
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    date = new Date(value);
  } else {
    date = value.toDate();
  }
  if (Number.isNaN(date.getTime())) return format(new Date(), "yyyy-MM-dd");
  return format(date, "yyyy-MM-dd");
}
