import ExcelJS from "exceljs";
import type { Activity } from "@/types";
import { activityDateToJs } from "@/lib/firebase/firestore";
import {
  calculateNetAmount,
  calculateTotalExpenses,
} from "@/lib/calculations";
import { formatDisplayDate } from "@/lib/dates";
import {
  exportSuccessMessage,
  saveExportedFile,
  type SaveFileResult,
} from "@/lib/exports/save-file";

const COLUMNS = [
  "Date",
  "Agent Name",
  "Stay",
  "No of PAX",
  "BTG/KKG/ZRBG",
  "Zipline",
  "Short Raft",
  "Mid Raft",
  "Total No. of PAX",
  "Vehicle Info",
  "Vehicle Trips",
  "Labour Salary",
  "Amount",
  "Paid Amount",
  "Balance Amount",
  "Expenses",
  "Net Amount",
] as const;

export async function exportActivitiesToExcel(
  activities: Activity[],
  filename = "activity-mgmt-export.xlsx"
): Promise<SaveFileResult> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Activity Mgmt";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Activities");
  sheet.addRow([...COLUMNS]);

  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE0F2FE" },
  };

  for (const activity of activities) {
    const expensesTotal = calculateTotalExpenses(activity.expenses);
    const net = calculateNetAmount(activity.amount, activity.expenses);
    sheet.addRow([
      formatDisplayDate(activityDateToJs(activity)),
      activity.agentNameSnapshot,
      activity.stay ? "Yes" : "No",
      activity.totalPax,
      activity.btgKkgZrbgPax,
      activity.ziplinePax,
      activity.shortRaftPax,
      activity.midRaftPax,
      activity.totalPax,
      activity.vehicleInfo || "",
      activity.vehicleTrips,
      activity.labourSalary,
      activity.amount,
      activity.paidAmount,
      activity.balanceAmount,
      expensesTotal,
      net,
    ]);
  }

  sheet.columns.forEach((col) => {
    col.width = 16;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const result = await saveExportedFile(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename
  );
  return result;
}

export { exportSuccessMessage };
