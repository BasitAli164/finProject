"use client";

import { useState, useEffect } from "react";
import { Download, Printer, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateRangePicker } from "@/components/date-range-picker";
import { toast } from "@/components/ui/use-toast";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { reconnectSocket, socket } from "@/lib/socket";
import {
  fetchRevenueExpensesTrend,
  fetchBalanceSheet,
  fetchCashFlow,
  getExpenseBreakdown,
  getProfitAndLoss,
  getMonthlyFinancials,
} from "@/lib/reports";
import { generatePDF, convertChartDataToTable } from "@/lib/pdf-generator";

interface FinancialData {
  totalRevenue?: number;
  totalExpenses?: number;
  netIncome?: number;
  monthlyData?: any[];
}
interface Section {
  inflow: number
  outflow: number
  net: number
}

interface CashFlowData {
  period: { startDate: string; endDate: string }
  openingBalance: number
  operating: Section
  investing: Section
  financing: Section
  netCashFlow: number
  closingBalance: number
}

export function FinancialReports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: new Date(new Date().setDate(new Date().getDate() - 30)),
    to: new Date(),
  });
  const [reportType, setReportType] = useState("profit-loss");
  const [profitLoss, setProfitLoss] = useState<any>(null);
  console.log("ProfitLoss is:",profitLoss)
  const [balanceSheet, setBalanceSheet] = useState<any>(null);
  console.log("balanceSheet is:",balanceSheet)
  const [cashFlow, setCashFlow] = useState<CashFlowData | null>(null);
  console.log("cashFlow is:",cashFlow)
  const [revenueExpensesTrend, setRevenueExpensesTrend] = useState<any[]>([]);
  console.log("revenueExpensesTrend is:",revenueExpensesTrend)
  
  const [cSymbol, setCSymbol] = useState("$");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCSymbol(window.localStorage.getItem("currency") || "$");
    }
  }, []);
  const fetchFinancialData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (reportType === "profit-loss") {
        const [financials, trend] = await Promise.all([
          getProfitAndLoss({ from: dateRange.from, to: dateRange.to }),
          fetchRevenueExpensesTrend(dateRange.from, dateRange.to), // Changed this line
        ]);
        setProfitLoss(financials);
        setRevenueExpensesTrend(trend);
      } else if (reportType === "balance-sheet") {
        const data = await fetchBalanceSheet(dateRange.to);
        setBalanceSheet(data);
      } else if (reportType === "cash-flow") {
        const data = await fetchCashFlow(dateRange.from, dateRange.to);
        setCashFlow(data);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch financial data");
      toast({
        title: "Error",
        description: err.message || "Failed to fetch financial data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancialData();
    reconnectSocket()
  }, [dateRange, reportType]);

  const handleDownload = (reportName: string) => {
    toast({
      title: "Report Downloaded",
      description: `${reportName} has been downloaded as PDF`,
    });
  };


const handleExportCashFlow = () => {
  if (!cashFlow) return;
  
  // Create proper financial statement format
  const cashFlowData = [
    // Header
    { section: "CASH FLOW STATEMENT", description: "", amount: "", period: "" },
    { section: "", description: "", amount: "", period: "" },
    { 
      section: "Period:", 
      description: `${dateRange.from.toLocaleDateString()} to ${dateRange.to.toLocaleDateString()}`, 
      amount: "", 
      period: "" 
    },
    { section: "", description: "", amount: "", period: "" },
    
    // Cash flows from operating activities
    { section: "CASH FLOWS FROM OPERATING ACTIVITIES", description: "", amount: "", period: "" },
    { section: "", description: "Cash received from customers", amount: `\u200B${cSymbol}${cashFlow.operating.inflow.toFixed(2)}`, period: "" },
    { section: "", description: "Cash paid to suppliers and employees", amount: `\u200B-${cSymbol}${cashFlow.operating.outflow.toFixed(2)}`, period: "" },
    { section: "", description: "Net cash from operating activities", amount: `\u200B${cSymbol}${cashFlow.operating.net.toFixed(2)}`, period: "" },
    { section: "", description: "", amount: "", period: "" },
    
    // Cash flows from investing activities
    { section: "CASH FLOWS FROM INVESTING ACTIVITIES", description: "", amount: "", period: "" },
    { section: "", description: "Purchase of property and equipment", amount: `\u200B-${cSymbol}${cashFlow.investing.outflow.toFixed(2)}`, period: "" },
    { section: "", description: "Proceeds from sale of equipment", amount: `\u200B${cSymbol}${cashFlow.investing.inflow.toFixed(2)}`, period: "" },
    { section: "", description: "Net cash used in investing activities", amount: `\u200B${cSymbol}${cashFlow.investing.net.toFixed(2)}`, period: "" },
    { section: "", description: "", amount: "", period: "" },
    
    // Cash flows from financing activities
    { section: "CASH FLOWS FROM FINANCING ACTIVITIES", description: "", amount: "", period: "" },
    { section: "", description: "Proceeds from loans", amount: `\u200B${cSymbol}${cashFlow.financing.inflow.toFixed(2)}`, period: "" },
    { section: "", description: "Repayment of loans", amount: `\u200B-${cSymbol}${cashFlow.financing.outflow.toFixed(2)}`, period: "" },
    { section: "", description: "Net cash from financing activities", amount: `\u200B${cSymbol}${cashFlow.financing.net.toFixed(2)}`, period: "" },
    { section: "", description: "", amount: "", period: "" },
    
    // Net increase/decrease in cash
    { section: "", description: "Net increase (decrease) in cash", amount: `\u200B${cSymbol}${cashFlow.netCashFlow.toFixed(2)}`, period: "" },
    { section: "", description: "", amount: "", period: "" },
    
    // Cash at beginning of period
    { section: "", description: "Cash at beginning of period", amount: `\u200B${cSymbol}${cashFlow.openingBalance.toFixed(2)}`, period: "" },
    { section: "", description: "", amount: "", period: "" },
    
    // Cash at end of period
    { section: "", description: "Cash at end of period", amount: `\u200B${cSymbol}${cashFlow.closingBalance.toFixed(2)}`, period: "" }
  ];
  
  const { columns, data } = convertChartDataToTable(
    cashFlowData,
    ['section', 'description', 'amount'],
  );
  
  generatePDF(
    'Cash Flow Statement',
    data,
    columns,
    'cash-flow-statement'
  );
};
const handleExportProfitLoss = () => {
  if (!profitLoss) return;
  
  // Get current date for the report
  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  // Create a comprehensive data structure with proper formatting
  const comprehensiveData = [
    
    
    // Revenue header
    { section: "REVENUE", category: "", amount: "", percentage: "" },
    
    // Revenue items
    ...(profitLoss.revenue?.map((item: { category: string; amount: number; percentage: number }) => ({
      section: "",
      category: item.category || "N/A",
      amount: `${cSymbol}\u200B${(item.amount || 0).toLocaleString()}`,
      percentage: ""
    })) || []),
    
    // Total Revenue
    { section: "", category: "", amount: "", percentage: "" },
    { section: "", category: "Total Revenue", amount: `${cSymbol}\u200B${(profitLoss.totalRevenue || 0).toLocaleString()}`, percentage: "" },
    { section: "", category: "", amount: "", percentage: "" },
    
    // Expenses header
    { section: "EXPENSES", category: "", amount: "", percentage: "" },
    
    // Expense items - Add zero-width space to prevent date parsing
    ...(profitLoss.expenses?.map((item: { category: string; amount: number; percentage: number }) => ({
      section: "",
      category: item.category || "N/A",
      amount: `${cSymbol}\u200B${(item.amount || 0).toLocaleString()}`,
      percentage: ""
    })) || []),
    
    // Total Expenses
    { section: "", category: "", amount: "", percentage: "" },
    { section: "", category: "Total Expenses", amount: `${cSymbol}\u200B${(profitLoss.totalExpenses || 0).toLocaleString()}`, percentage: "" },
    { section: "", category: "", amount: "", percentage: "" },
    
    // Net Profit
    { section: "", category: "", amount: "", percentage: "" },
    { section: "", category: "NET PROFIT", amount: `${cSymbol}\u200B${(profitLoss.totalProfit || 0).toLocaleString()}`, percentage: "" }
  ];

  const { columns, data } = convertChartDataToTable(
    comprehensiveData,
    ["section", "category", "amount"]
  );
  
  generatePDF(
    'Profit & Loss Statement',
    data,
    columns,
    'profit-loss-statement'
  );
};
  const handleExportRevenueTrends = () => {
    if (!revenueExpensesTrend.length) return;

    const { columns, data } = convertChartDataToTable(
      revenueExpensesTrend,
      ['revenue', 'expenses', 'profit'],
    );
    
    generatePDF(
      'Revenue & Profit Trends',
      data,
      columns,
      'revenue-trends'
    );

    generatePDF("Revenue & Profit Trends", data, columns, "revenue-trends");
  };

const handleExportBalanceSheet = () => {
  // Define types
  type BalanceSheetItem = {
    category: string;
    amount: number;
    percentage?: number;
  };

  type Equity = {
    amount: number;
  };

  type BalanceSheet = {
    assets: BalanceSheetItem[];
    liabilities: BalanceSheetItem[];
    totalAssets: number;
    totalLiabilities: number;
    equity: Equity;
  };

  type TableColumn = {
    title: string;
    dataKey: string;
    width: string;
    header: string; // Added missing header property
  };

  type TableRowData = {
    description: string;
    subcategory: string;
    amount: string;
  };

  // Helper function to format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('$', '');
  };

  if (!balanceSheet) return;
  
  // Prepare the data in the template format
  const tableData: [string, string, string][] = [];
  
  // Assets section
  tableData.push(['Asset:', '', 'Amount']);
  tableData.push(['', '', '']);
  
  // Add individual assets
  balanceSheet.assets.forEach((asset: BalanceSheetItem) => {
    tableData.push(['', asset.category, formatCurrency(asset.amount)]);
  });
  
  tableData.push(['', '', '']);
  tableData.push(['', '', formatCurrency(balanceSheet.totalAssets)]);
  
  // Add accumulated depreciation
  tableData.push(['Accumulated Depreciation', '', '12,900']);
  tableData.push(['Total Asset', '', formatCurrency(balanceSheet.totalAssets)]);
  tableData.push(['', '', '']);
  tableData.push(['', '', '']);
  
  // Liabilities section
  tableData.push(['Liability', '', '']);
  tableData.push(['', '', '']);
  
  // Add individual liabilities
  balanceSheet.liabilities.forEach((liability: BalanceSheetItem) => {
    tableData.push(['', liability.category, formatCurrency(liability.amount)]);
  });
  
  tableData.push(['', '', '']);
  tableData.push(['Total Liabilities', '', formatCurrency(balanceSheet.totalLiabilities)]);
  tableData.push(['', '', '']);
  tableData.push(['', '', '']);
  
  // Owner's Equity section
  tableData.push(["Owner's Equity", '', '']);
  tableData.push(['', '', '']);
  
  // Add equity components
  tableData.push(['', 'Additional Paid in Capital', '19,000']);
  tableData.push(['', 'Retained Earnings', '6,000']);
  tableData.push(['', 'Net Profit Income', formatCurrency(balanceSheet.equity.amount)]);
  tableData.push(['', '', '']);
  tableData.push(["Total Owner's Equity", '', formatCurrency(balanceSheet.equity.amount)]);
  tableData.push(['', '', '']);
  tableData.push(['', '', '']);
  
  // Total Liabilities & Owner's Equity
  const totalLiabilitiesEquity = balanceSheet.totalLiabilities + balanceSheet.equity.amount;
  tableData.push(['Total Liabilities & Owner\'s Equity', '', formatCurrency(totalLiabilitiesEquity)]);

  // Define columns for the PDF with proper TableColumn type
  const columns: TableColumn[] = [
    { title: 'Description', dataKey: 'description', width: '40%', header: 'Description' },
    { title: '', dataKey: 'subcategory', width: '40%', header: '' },
    { title: 'Amount', dataKey: 'amount', width: '20%', header: 'Amount' }
  ];
  
  // Convert tableData to the format expected by generatePDF
  const formattedData: TableRowData[] = tableData.map(row => ({
    description: row[0],
    subcategory: row[1],
    amount: row[2]
  }));
  
  generatePDF(
    'Balance Sheet',
    formattedData,
    columns,
    'balance-sheet'
  );
};

  const renderCashFlowStatement = () => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle>Cash Flow Statement</CardTitle>
          <CardDescription>
            Financial period: {dateRange.from.toLocaleDateString()} to{" "}
            {dateRange.to.toLocaleDateString()}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCashFlow}>
          <Download className="mr-2 h-3 w-3" />
          Export
        </Button>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <div className="min-w-[800px]">
          <Table>
            <TableCaption>
              Summary of cash movements during the period
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/2">Activity</TableHead>
                <TableHead className="text-right">Inflows</TableHead>
                <TableHead className="text-right">Outflows</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Opening Balance */}
              <TableRow >
                <TableCell className="font-semibold">Opening Balance</TableCell>
                <TableCell colSpan={3} className="text-right font-mono">
                  ${cashFlow?.openingBalance.toFixed(2)}
                </TableCell>
              </TableRow>

              {/* Operating */}
              <TableRow>
                <TableCell className="font-semibold">
                  Operating Activities
                </TableCell>
                <TableCell className="text-right font-mono">
                  ${cashFlow?.operating.inflow.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-mono text-red-600">
                  -${cashFlow?.operating.outflow.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  ${cashFlow?.operating.net.toFixed(2)}
                </TableCell>
              </TableRow>

              {/* Investing */}
              <TableRow>
                <TableCell className="font-semibold">
                  Investing Activities
                </TableCell>
                <TableCell className="text-right font-mono">
                  ${cashFlow?.investing.inflow.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-mono text-red-600">
                  -${cashFlow?.investing.outflow.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  ${cashFlow?.investing.net.toFixed(2)}
                </TableCell>
              </TableRow>

              {/* Financing */}
              <TableRow>
                <TableCell className="font-semibold">
                  Financing Activities
                </TableCell>
                <TableCell className="text-right font-mono">
                  ${cashFlow?.financing.inflow.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-mono text-red-600">
                  -${cashFlow?.financing.outflow.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  ${cashFlow?.financing.net.toFixed(2)}
                </TableCell>
              </TableRow>

              {/* Net Cash Flow */}
              <TableRow >
                <TableCell className="font-semibold">Net Cash Flow</TableCell>
                <TableCell
                  colSpan={3}
                  className="text-right font-mono font-bold"
                >
                  ${cashFlow?.netCashFlow.toFixed(2)}
                </TableCell>
              </TableRow>

              {/* Closing Balance */}
              <TableRow >
                <TableCell className="font-semibold">Closing Balance</TableCell>
                <TableCell
                  colSpan={3}
                  className="text-right font-mono font-bold"
                >
                  ${cashFlow?.closingBalance.toFixed(2)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4 px-4 md:px-6 max-w-full overflow-x-hidden">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight">Financial Reports</h1>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker
            value={dateRange}
            onChange={(range) => {
              if (range?.from && range?.to) {
                setDateRange({ from: range.from, to: range.to });
              }
            }}
          />
          <Select value={reportType} onValueChange={setReportType}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select report" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="profit-loss">Profit & Loss</SelectItem>
              <SelectItem value="balance-sheet">Balance Sheet</SelectItem>
              <SelectItem value="cash-flow">Cash Flow</SelectItem>
            </SelectContent>
          </Select>
         
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-red-600">{error}</div>
        </div>
      ) : (
        <>
          {reportType === "profit-loss" && (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle>Profit & Loss Statement</CardTitle>
                    <CardDescription>
                      Financial period: {dateRange.from.toLocaleDateString()} to{" "}
                      {dateRange.to.toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportProfitLoss}
                  >
                    <Download className="mr-2 h-3 w-3" />
                    Export
                  </Button>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <div className="min-w-[800px]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[300px]">Category</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>% of Revenue</TableHead>
                          <TableHead>YoY Change</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow className="font-medium">
                          <TableCell colSpan={4} className="bg-muted/50">
                            Revenue
                          </TableCell>
                        </TableRow>
                        {Array.isArray(profitLoss?.revenue)
                          ? profitLoss.revenue.map((item: any) => (
                              <TableRow key={item.category}>
                                <TableCell className="pl-6">
                                  {item.category}
                                </TableCell>
                                <TableCell>
                                  {cSymbol}
                                  {item.amount?.toLocaleString()}
                                </TableCell>
                                <TableCell>
                                  {item.percentage?.toFixed(1)}%
                                </TableCell>
                                <TableCell
                                  className={
                                    item.change >= 0
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }
                                >
                                  {item.change >= 0 ? "+" : ""}
                                  {item.change}%
                                </TableCell>
                              </TableRow>
                            ))
                          : null}
                        <TableRow className="font-bold">
                          <TableCell>Total Revenue</TableCell>
                          <TableCell>
                            {cSymbol}
                            {profitLoss?.totalRevenue?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell>100%</TableCell>
                          <TableCell></TableCell>
                        </TableRow>

                        <TableRow className="font-medium">
                          <TableCell colSpan={4} className="bg-muted/50">
                            Expenses
                          </TableCell>
                        </TableRow>
                        {Array.isArray(profitLoss?.expenses)
                          ? profitLoss.expenses.map((item: any) => (
                              <TableRow key={item.category}>
                                <TableCell className="pl-6">
                                  {item.category}
                                </TableCell>
                                <TableCell>
                                  {cSymbol}
                                  {item.amount?.toLocaleString()}
                                </TableCell>
                                <TableCell>
                                  {item.percentage?.toFixed(1)}%
                                </TableCell>
                                <TableCell
                                  className={
                                    item.change >= 0
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }
                                >
                                  {item.change >= 0 ? "+" : ""}
                                  {item.change}%
                                </TableCell>
                              </TableRow>
                            ))
                          : null}
                        <TableRow className="font-bold">
                          <TableCell>Total Expenses</TableCell>
                          <TableCell>
                            {cSymbol}
                            {profitLoss?.totalExpenses?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell>100%</TableCell>
                          <TableCell></TableCell>
                        </TableRow>

                        <TableRow className="font-medium">
                          <TableCell colSpan={3} className="bg-muted/50">
                            Profit / Loss
                          </TableCell>
                          <TableCell
                            className={
                              profitLoss?.totalProfit >= 0
                                ? "text-green-600 bg-muted/50"
                                : "text-red-600 bg-muted/50"
                            }
                          >
                            {profitLoss?.totalProfit >= 0 ? "+" : ""}
                            {cSymbol}
                            {profitLoss?.totalProfit?.toLocaleString() || 0}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle>Revenue & Profit Trends</CardTitle>
                    <CardDescription>
                      Monthly financial performance
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportRevenueTrends}
                  >
                    <Download className="mr-2 h-3 w-3" />
                    Export
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="w-full overflow-x-auto">
                    <div className="min-w-[600px]">
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart
                          data={
                            Array.isArray(revenueExpensesTrend)
                              ? revenueExpensesTrend
                              : []
                          }
                        >
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip
                            formatter={(value) =>
                              `${cSymbol}${value.toLocaleString()}`
                            }
                          />
                          <Legend />
                          <Bar
                            dataKey="revenue"
                            name="Revenue"
                            fill="#8884d8"
                            radius={4}
                          />
                          <Bar
                            dataKey="expenses"
                            name="Expenses"
                            fill="#ffc658"
                          />
                          <Bar
                            dataKey="profit"
                            name="Profit"
                            fill="#82ca9d"
                            radius={4}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </CardContent>
              </Card> */}
            </>
          )}

          {reportType === "balance-sheet" && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Balance Sheet</CardTitle>
                  <CardDescription>
                    As of {dateRange.to.toLocaleDateString()}
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportBalanceSheet}
                >
                  <Download className="mr-2 h-3 w-3" />
                  Export
                </Button>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <div className="min-w-[800px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[300px]">Category</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>% of Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="font-medium">
                        <TableCell colSpan={3} className="bg-muted/50">
                          Assets
                        </TableCell>
                      </TableRow>
                      {Array.isArray(balanceSheet?.assets)
                        ? balanceSheet.assets.map((item: any) => (
                            <TableRow key={item.category}>
                              <TableCell className="pl-6">
                                {item.category}
                              </TableCell>
                              <TableCell>
                                {cSymbol}
                                {item.amount?.toLocaleString()}
                              </TableCell>
                              <TableCell>
                                {item.percentage?.toFixed(1)}%
                              </TableCell>
                            </TableRow>
                          ))
                        : null}
                      <TableRow className="font-bold">
                        <TableCell>Total Assets</TableCell>
                        <TableCell>
                          {cSymbol}
                          {balanceSheet?.totalAssets?.toLocaleString()}
                        </TableCell>
                        <TableCell>100%</TableCell>
                      </TableRow>

                      <TableRow className="font-medium">
                        <TableCell colSpan={3} className="bg-muted/50">
                          Liabilities
                        </TableCell>
                      </TableRow>
                      {balanceSheet?.liabilities?.map((item: any) => (
                        <TableRow key={item.category}>
                          <TableCell className="pl-6">
                            {item.category}
                          </TableCell>
                          <TableCell>
                            {cSymbol}
                            {item.amount?.toLocaleString()}
                          </TableCell>
                          <TableCell>{item.percentage?.toFixed(1)}%</TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="font-bold">
                        <TableCell>Total Liabilities</TableCell>
                        <TableCell>
                          {cSymbol}
                          {balanceSheet?.totalLiabilities?.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          {(
                            (balanceSheet?.totalLiabilities /
                              balanceSheet?.totalAssets) *
                            100
                          ).toFixed(1)}
                          %
                        </TableCell>
                      </TableRow>

                      <TableRow className="font-bold">
                        <TableCell>Owner's Equity</TableCell>
                        <TableCell>
                          {cSymbol}
                          {balanceSheet?.equity?.amount?.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          {balanceSheet?.equity?.percentage?.toFixed(1)}%
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {reportType === "cash-flow" && cashFlow && renderCashFlowStatement()}
        </>
      )}
    </div>
  );
}
