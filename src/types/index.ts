import type { Timestamp } from "firebase/firestore";
import type { ExpenseType, PaymentStatus, UserRole } from "@/lib/constants";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface Agent {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
  active: boolean;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface ActivityExpense {
  id: string;
  type: ExpenseType | string;
  amount: number;
  notes?: string;
}

export interface PaymentEntry {
  id: string;
  amount: number;
  method: string;
  notes?: string;
  paidAt: Timestamp | Date;
  collectedBy: string;
  collectedByName: string;
}

export interface Activity {
  id: string;
  activityDate: Timestamp | Date;
  agentId: string;
  agentNameSnapshot: string;
  stay: boolean;
  totalPax: number;
  btgKkgZrbgPax: number;
  ziplinePax: number;
  shortRaftPax: number;
  midRaftPax: number;
  vehicleInfo?: string;
  vehicleTrips: number;
  labourSalary: number;
  amount: number;
  paidAmount: number;
  balanceAmount: number;
  expenses: ActivityExpense[];
  paymentHistory?: PaymentEntry[];
  notes?: string;
  paymentStatus: PaymentStatus;
  createdBy: string;
  createdByName: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface AppSettings {
  currency: "INR";
  activityTypes: string[];
  expenseTypes: string[];
}

export type ActivityInput = Omit<
  Activity,
  "id" | "createdAt" | "updatedAt" | "balanceAmount" | "paymentStatus"
> & {
  balanceAmount?: number;
  paymentStatus?: PaymentStatus;
};
