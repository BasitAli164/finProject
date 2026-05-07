import RequireAuth from "@/components/RequireAuth";
import type { Metadata } from "next"
import { FinancialReports } from "@/components/reports/financial-reports"

export const metadata: Metadata = {
  title: "Reports",
  description: "View and generate reports for your hotel",
}

export default function ReportsPage() {
  return (

    <FinancialReports/>
  )
}
