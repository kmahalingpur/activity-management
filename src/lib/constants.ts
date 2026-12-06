/** Dropdown / enum values */

export const EXPENSE_TYPES = [
  "Vehicle",
  "Labour",
  "Food",
  "Fuel",
  "Maintenance",
  "Other",
] as const;

export type ExpenseType = (typeof EXPENSE_TYPES)[number];

export const PAYMENT_METHODS = [
  "Cash",
  "UPI",
  "Bank transfer",
  "Card",
  "Other",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["paid", "partial", "pending"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const USER_ROLES = ["admin", "staff"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACTIVITY_TYPE_LABELS = [
  "BTG / KKG / ZRBG",
  "Zipline",
  "Short Raft",
  "Mid Raft",
] as const;

export const DASHBOARD_DATE_PRESETS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "custom", label: "Custom date range" },
] as const;

export const REPORT_DATE_PRESETS = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom range" },
] as const;

export const APP_NAME = "Activity Mgmt";

export const SEED_ADMIN = {
  email: "REPLACE_WITH_ADMIN_EMAIL",
  password: "<set password while running the script>",
  name: "Admin",
} as const;
