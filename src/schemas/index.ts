import { z } from "zod";
import { USER_ROLES } from "@/lib/constants";
import { calculateActivityPax } from "@/lib/calculations";

export const expenseSchema = z.object({
  id: z.string(),
  type: z.string().min(1, "Expense type is required"),
  amount: z.coerce.number().min(0, "Expense amount must be ≥ 0"),
  notes: z.string().optional(),
});

export const activityFormSchema = z
  .object({
    activityDate: z.string().min(1, "Date is required"),
    agentId: z.string().min(1, "Agent is required"),
    stay: z.boolean(),
    totalPax: z.coerce.number().min(0, "PAX must be ≥ 0"),
    btgKkgZrbgPax: z.coerce.number().min(0),
    ziplinePax: z.coerce.number().min(0),
    shortRaftPax: z.coerce.number().min(0),
    midRaftPax: z.coerce.number().min(0),
    vehicleInfo: z.string().optional(),
    vehicleTrips: z.coerce.number().min(0),
    labourSalary: z.coerce.number().min(0),
    amount: z.coerce.number().min(0, "Amount must be ≥ 0"),
    paidAmount: z.coerce.number().min(0, "Paid amount must be ≥ 0"),
    expenses: z.array(expenseSchema).default([]),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const calculated = calculateActivityPax(data);
    if (calculated !== data.totalPax) {
      ctx.addIssue({
        code: "custom",
        message: "Activity PAX total does not match the total PAX.",
        path: ["totalPax"],
      });
    }
    if (data.paidAmount > data.amount) {
      ctx.addIssue({
        code: "custom",
        message: "Paid amount cannot exceed amount",
        path: ["paidAmount"],
      });
    }
  });

export type ActivityFormValues = z.infer<typeof activityFormSchema>;

export const agentFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  notes: z.string().optional(),
  active: z.boolean(),
});

export type AgentFormValues = z.infer<typeof agentFormSchema>;

export const userFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
  role: z.enum(USER_ROLES),
  active: z.boolean(),
});

export type UserFormValues = z.infer<typeof userFormSchema>;

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
