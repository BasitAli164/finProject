// components/accounts/accounts-dashboard.tsx
"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { RefreshCw, Plus, ArrowUpRight, ArrowDownRight, DollarSign, CreditCard, Edit, Trash, Eye, Download, TrendingUp, TrendingDown, Building, Users } from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ExpenseForm } from "./forms/expense-form"
import { IncomeForm } from "./forms/income-form"
import { LiabilityForm } from "./forms/liability-form"
import { RequirePermission } from "@/components/RequirePermission"
import { getMonthlyFinancials, getExpenseBreakdown, getRevenueExpensesTrend, getRevenueTrends } from '@/lib/reports'
import { getIncomeData, getLiabilities, getLiabilityBreakdown, getDashboardStats, getExpenseData, updateIncome, deleteIncome, getAssets, getOwnerEquities, updateExpense, deleteExpense, deleteLiability, updateLiability, createAsset, updateAsset, deleteAsset, updateOwnerEquity, deleteOwnerEquity } from '@/lib/accounts'
import { reconnectSocket, socket } from '@/lib/socket'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts'
import { AssetForm } from "./forms/asset-form"
import { OwnerEquityForm } from "./forms/owner-equity-form"
import { TransactionTable } from './transaction-table'
import { IncomeTransactionTable } from './income-transaction-table'
import { generatePDF, convertChartDataToTable } from "@/lib/pdf-generator"

interface DashboardStats {
  totalRevenue: number
  totalExpenses: number
  totalLiabilities: number
  totalAssets: number
  totalOwnerEquity: number
  netProfit: number
  pendingPayments: number
  pendingInvoices: number
  revenueChange: number
  expenseChange: number
  profitChange: number
}

interface MonthlyFinancial {
  month: string
  revenue: number
  expenses: number
  profit: number
}

interface ExpenseBreakdown {
  name: string
  value: number
}

export interface Transaction {
  dueDate: string
  id: string
  date: string
  amount: number
  category: string
  description: string
  title?: string
  paymentMethod?: string
  reference?: string
  notes?: string
  source?: string
  status?: 'received' | 'pending' | 'active' | 'paid' | 'completed' | 'cancelled'
  type?: string
  user: {
    id: string
    name: string
  } | null
  createdBy: {
    id: string
    name: string
  } | null
  createdAt?: string
  updatedAt?: string
  value?: number
  assetType?: string
  
  // Project-specific fields
  projectName?: string
  clientName?: string
  clientId?: string
  projectType?: string
  department?: string
  teamMembers?: any[]
  projectManager?: string
  distribution?: any
  hrAllocation?: any
  trainerAllocation?: any
  progress?: number
  estimatedHours?: number
}

interface LiabilityBreakdown {
  name: string
  value: number
  percent: number
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d"]

// Enhanced project data parsing function with robust error handling
const parseProjectDataFromNotes = (notes: string) => {
  if (!notes) return null;

  try {
    const projectDataMatch = notes.match(
      /Project Data:\s*(\{[\s\S]*?\})(?:\n|$)/
    );
    if (projectDataMatch && projectDataMatch[1]) {
      let jsonString = projectDataMatch[1].trim();

      console.log("Raw JSON string to parse:", jsonString);

      // First, try to complete the JSON if it's truncated
      // Count opening and closing braces to check for completeness
      const openBraces = (jsonString.match(/{/g) || []).length;
      const closeBraces = (jsonString.match(/}/g) || []).length;
      
      // If we have more opening braces than closing, add missing closing braces
      if (openBraces > closeBraces) {
        const missingBraces = openBraces - closeBraces;
        jsonString += '}'.repeat(missingBraces);
        console.log("Added missing closing braces:", jsonString);
      }

      // Enhanced JSON cleaning
      jsonString = jsonString
        // Remove trailing commas before } and ]
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]")
        // Fix unquoted property names (more robust version)
        .replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)(\s*:)/g, '$1"$2"$3')
        // Fix single quotes to double quotes, but be careful with apostrophes
        .replace(/(?<!\\)'/g, '"')
        // Remove single-line comments
        .replace(/\/\/.*$/gm, "")
        // Remove multi-line comments
        .replace(/\/\*[\s\S]*?\*\//g, "")
        // Fix common JSON issues with boolean and null values
        .replace(/:\s*true\b/g, ': true')
        .replace(/:\s*false\b/g, ': false')
        .replace(/:\s*null\b/g, ': null')
        // Ensure proper array formatting
        .replace(/,(\s*])/g, '$1');

      console.log("Cleaned JSON string:", jsonString);

      // Try to parse the JSON with error recovery
      try {
        const parsedData = JSON.parse(jsonString);
        console.log("Successfully parsed project data:", parsedData);
        return parsedData;
      } catch (parseError) {
        console.error("Initial JSON parse failed, attempting recovery:", parseError);
        
        // Attempt JSON recovery by parsing incrementally
        return attemptJSONRecovery(jsonString);
      }
    }
  } catch (error) {
    console.error("Error parsing project data:", error);
    console.error(
      "Problematic JSON string:",
      notes.match(/Project Data:\s*(\{[\s\S]*?\})(?:\n|$)/)?.[1]
    );

    // Fallback: Try to extract basic project info without full JSON parsing
    return extractBasicProjectInfo(notes);
  }
  return null;
};

// Helper function to attempt JSON recovery
const attemptJSONRecovery = (jsonString: string) => {
  try {
    // Try to parse as is first
    return JSON.parse(jsonString);
  } catch (e) {
    // If that fails, try various recovery strategies
    console.log("Attempting JSON recovery strategies...");
    
    // Strategy 1: Try to complete truncated objects
    let recoveredString = jsonString;
    
    // Ensure the string ends properly
    if (!recoveredString.endsWith('}')) {
      // Count open vs close braces to determine how many are missing
      const openCount = (recoveredString.match(/{/g) || []).length;
      const closeCount = (recoveredString.match(/}/g) || []).length;
      const missingCloses = openCount - closeCount;
      
      if (missingCloses > 0) {
        recoveredString += '}'.repeat(missingCloses);
      }
    }
    
    // Strategy 2: Remove any incomplete trailing objects/arrays
    recoveredString = recoveredString.replace(/,[^,}]*$/, '');
    
    // Strategy 3: Ensure all opened brackets are closed
    const stack = [];
    let result = '';
    
    for (let i = 0; i < recoveredString.length; i++) {
      const char = recoveredString[i];
      result += char;
      
      if (char === '{' || char === '[') {
        stack.push(char);
      } else if (char === '}' || char === ']') {
        if (stack.length > 0) {
          stack.pop();
        }
      }
    }
    
    // Add missing closing brackets
    while (stack.length > 0) {
      const openChar = stack.pop();
      result += openChar === '{' ? '}' : ']';
    }
    
    try {
      const recoveredData = JSON.parse(result);
      console.log("JSON recovery successful:", recoveredData);
      return recoveredData;
    } catch (recoveryError) {
      console.error("JSON recovery failed:", recoveryError);
      return extractBasicProjectInfoFromString(jsonString);
    }
  }
};

// Helper function to extract basic project info from JSON string
const extractBasicProjectInfoFromString = (jsonString: string) => {
  const fallbackData: any = {};

  try {
    // Extract project name using more flexible regex
    const projectNameMatch = jsonString.match(/"projectName"\s*:\s*"([^"]*)"/);
    if (projectNameMatch) fallbackData.projectName = projectNameMatch[1];

    // Extract project type
    const projectTypeMatch = jsonString.match(/"projectType"\s*:\s*"([^"]*)"/);
    if (projectTypeMatch) fallbackData.projectType = projectTypeMatch[1];

    // Extract client name
    const clientNameMatch = jsonString.match(/"clientName"\s*:\s*"([^"]*)"/);
    if (clientNameMatch) fallbackData.clientName = clientNameMatch[1];

    // Extract client ID
    const clientIdMatch = jsonString.match(/"clientId"\s*:\s*"([^"]*)"/);
    if (clientIdMatch) fallbackData.clientId = clientIdMatch[1];

    // Extract department
    const departmentMatch = jsonString.match(/"department"\s*:\s*"([^"]*)"/);
    if (departmentMatch) fallbackData.department = departmentMatch[1];

    // Extract project manager
    const projectManagerMatch = jsonString.match(/"projectManager"\s*:\s*"([^"]*)"/);
    if (projectManagerMatch) fallbackData.projectManager = projectManagerMatch[1];

    // Extract team members (array) - more robust extraction
    const teamMembersMatch = jsonString.match(/"teamMembers"\s*:\s*(\[[^\]]*\])/);
    if (teamMembersMatch) {
      try {
        // Clean the array string and parse it
        let arrayString = teamMembersMatch[1]
          .replace(/'/g, '"')
          .replace(/(\w+)(?=\s*[,}\]])/g, '"$1"'); // Ensure all values are quoted
        
        fallbackData.teamMembers = JSON.parse(arrayString);
      } catch (e) {
        // If array parsing fails, try to extract individual IDs
        const idMatches = teamMembersMatch[1].match(/"([^"]*)"/g);
        if (idMatches) {
          fallbackData.teamMembers = idMatches.map((item: string) =>
            item.replace(/"/g, "")
          );
        } else {
          // Last resort: extract any strings that look like IDs
          const simpleMatches = teamMembersMatch[1].match(/\b\d+\b/g);
          if (simpleMatches) {
            fallbackData.teamMembers = simpleMatches;
          }
        }
      }
    }

    console.log("Fallback parsed data from string:", fallbackData);

    // Only return if we found at least some data
    return Object.keys(fallbackData).length > 0 ? fallbackData : null;
  } catch (fallbackError) {
    console.error("Fallback parsing from string failed:", fallbackError);
    return null;
  }
};

// Original fallback function (keep this as backup)
const extractBasicProjectInfo = (notes: string) => {
  const fallbackData: any = {};

  try {
    // Extract project name
    const projectNameMatch = notes.match(/"projectName":\s*"([^"]*)"/);
    if (projectNameMatch) fallbackData.projectName = projectNameMatch[1];

    // Extract project type
    const projectTypeMatch = notes.match(/"projectType":\s*"([^"]*)"/);
    if (projectTypeMatch) fallbackData.projectType = projectTypeMatch[1];

    // Extract client name
    const clientNameMatch = notes.match(/"clientName":\s*"([^"]*)"/);
    if (clientNameMatch) fallbackData.clientName = clientNameMatch[1];

    // Extract client ID
    const clientIdMatch = notes.match(/"clientId":\s*"([^"]*)"/);
    if (clientIdMatch) fallbackData.clientId = clientIdMatch[1];

    // Extract department
    const departmentMatch = notes.match(/"department":\s*"([^"]*)"/);
    if (departmentMatch) fallbackData.department = departmentMatch[1];

    // Extract team members (array)
    const teamMembersMatch = notes.match(/"teamMembers":\s*(\[[^\]]*\])/);
    if (teamMembersMatch) {
      try {
        fallbackData.teamMembers = JSON.parse(
          teamMembersMatch[1].replace(/'/g, '"')
        );
      } catch (e) {
        // If array parsing fails, try to extract as comma-separated string
        const simpleArrayMatch = teamMembersMatch[1].match(/"([^"]*)"/g);
        if (simpleArrayMatch) {
          fallbackData.teamMembers = simpleArrayMatch.map((item: string) =>
            item.replace(/"/g, "")
          );
        }
      }
    }

    console.log("Fallback parsed data from notes:", fallbackData);

    // Only return if we found at least some data
    return Object.keys(fallbackData).length > 0 ? fallbackData : null;
  } catch (fallbackError) {
    console.error("Fallback parsing also failed:", fallbackError);
    return null;
  }
};



// Safe chart data utilities
const ensureArray = (data: any): any[] => {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') return [data]
  return []
}

const safeChartData = (data: any[]): any[] => {
  return ensureArray(data).map(item => {
    if (item && typeof item === 'object') {
      return {
        ...item,
        month: String(item.month || 'Unknown'),
        revenue: Number(item.revenue) || 0,
        expenses: Number(item.expenses) || 0,
        profit: Number(item.profit) || 0,
        amount: Number(item.amount) || 0,
        value: Number(item.value) || 0,
        name: String(item.name || 'Unknown')
      }
    }
    return { month: 'Unknown', revenue: 0, expenses: 0, profit: 0, amount: 0, value: 0, name: 'Unknown' }
  })
}

export function AccountsDashboard() {
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("overview")
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [showIncomeForm, setShowIncomeForm] = useState(false)
  const [showLiabilityForm, setShowLiabilityForm] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [showTransactionDetails, setShowTransactionDetails] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalRevenue: 0,
    totalExpenses: 0,
    totalLiabilities: 0,
    totalAssets: 0,
    totalOwnerEquity: 0,
    netProfit: 0,
    pendingPayments: 0,
    pendingInvoices: 0,
    revenueChange: 0,
    expenseChange: 0,
    profitChange: 0
  })
  
  // Initialize with empty arrays to prevent undefined errors
  const [monthlyFinancials, setMonthlyFinancials] = useState<MonthlyFinancial[]>([])
  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseBreakdown[]>([])
  const [expenses, setExpenses] = useState<Transaction[]>([])
  const [liabilities, setLiabilities] = useState<Transaction[]>([])
  const [isStatsLoading, setIsStatsLoading] = useState(true)
  const [isChartLoading, setIsChartLoading] = useState(true)
  const [isExpensesLoading, setIsExpensesLoading] = useState(true)
  
  const [incomeData, setIncomeData] = useState<Transaction[]>([])
  const [incomeTrends, setIncomeTrends] = useState<any[]>([])
  const [isIncomeLoading, setIsIncomeLoading] = useState(true)
  const [isIncomeTrendsLoading, setIsIncomeTrendsLoading] = useState(true)
  
  const [liabilityBreakdown, setLiabilityBreakdown] = useState<any[]>([])
  const [isLiabilitiesLoading, setIsLiabilitiesLoading] = useState(true)
  const [isLiabilityBreakdownLoading, setIsLiabilityBreakdownLoading] = useState(true)
  
  const [revenueExpensesTrend, setRevenueExpensesTrend] = useState<any[]>([])
  const [isRevenueExpensesTrendLoading, setIsRevenueExpensesTrendLoading] = useState(true)
  
  const [assets, setAssets] = useState<any[]>([])
  const [ownerEquities, setOwnerEquities] = useState<any[]>([])
  const [isAssetsLoading, setIsAssetsLoading] = useState(true)
  const [isOwnerEquitiesLoading, setIsOwnerEquitiesLoading] = useState(true)
  const [showAssetForm, setShowAssetForm] = useState(false)
  const [showOwnerEquityForm, setShowOwnerEquityForm] = useState(false)

  const [showEditIncomeDialog, setShowEditIncomeDialog] = useState(false)
  const [editIncomeData, setEditIncomeData] = useState<Transaction | null>(null)

  const [showEditExpenseDialog, setShowEditExpenseDialog] = useState(false)
  const [editExpenseData, setEditExpenseData] = useState<Transaction | null>(null)

  const [expenseError, setExpenseError] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const [showExpenseDetails, setShowExpenseDetails] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<Transaction | null>(null)

  const [showEditLiabilityDialog, setShowEditLiabilityDialog] = useState(false)
  const [editLiabilityData, setEditLiabilityData] = useState<Transaction | null>(null)

  const [showLiabilityDetails, setShowLiabilityDetails] = useState(false)
  const [selectedLiability, setSelectedLiability] = useState<Transaction | null>(null)

  const [showAssetDetails, setShowAssetDetails] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState<Transaction | null>(null)
  const [showEditAssetDialog, setShowEditAssetDialog] = useState(false)
  const [editAssetData, setEditAssetData] = useState<Transaction | null>(null)

  const [showEditOwnerEquityDialog, setShowEditOwnerEquityDialog] = useState(false)
  const [editOwnerEquityData, setEditOwnerEquityData] = useState<Transaction | null>(null)

  const cSymbol = typeof window !== "undefined" ? window.localStorage.getItem('currency') || "Rs" : "Rs"

  const fetchDashboardStats = async () => {
    try {
      setIsStatsLoading(true)
      const stats = await getDashboardStats()
      setDashboardStats(stats)
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
      toast({
        title: "Error",
        description: "Failed to fetch dashboard statistics",
        variant: "destructive"
      })
    } finally {
      setIsStatsLoading(false)
    }
  }

  const fetchChartData = async () => {
    try {
      setIsChartLoading(true)
      const [monthlyData, expensesData] = await Promise.all([
        getMonthlyFinancials({}),
        getExpenseBreakdown({})
      ])
      
      // Use safe data formatting
      setMonthlyFinancials(safeChartData(monthlyData) as MonthlyFinancial[])
      setExpenseBreakdown(safeChartData(expensesData) as ExpenseBreakdown[])
    } catch (error) {
      console.error('Error fetching chart data:', error)
      toast({
        title: "Error",
        description: "Failed to fetch chart data",
        variant: "destructive"
      })
      // Set empty arrays as fallback
      setMonthlyFinancials([])
      setExpenseBreakdown([])
    } finally {
      setIsChartLoading(false)
    }
  }

  const fetchExpenses = async () => {
    setIsExpensesLoading(true)
    setExpenseError(null)
    try {
      const data = await getExpenseData({})
      setExpenses(Array.isArray(data) ? data.map(exp => ({ ...exp, id: Number(exp.id) })) : [])
    } catch (err: any) {
      console.error('Error fetching expenses:', err)
      setExpenseError(err?.message || 'Failed to fetch expenses')
      setExpenses([])
    } finally {
      setIsExpensesLoading(false)
    }
  }

  const fetchIncomeData = async () => {
    try {
      setIsIncomeLoading(true)
      const data = await getIncomeData({})
      setIncomeData(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error fetching income data:', error)
      toast({
        title: "Error",
        description: "Failed to fetch income data",
        variant: "destructive"
      })
      setIncomeData([])
    } finally {
      setIsIncomeLoading(false)
    }
  }

  const fetchIncomeTrends = async () => {
    try {
      setIsIncomeTrendsLoading(true)
      const trends = await getRevenueTrends({})
      setIncomeTrends(safeChartData(trends))
    } catch (error) {
      console.error('Error fetching income trends:', error)
      toast({
        title: "Error",
        description: "Failed to fetch income trends",
        variant: "destructive"
      })
      setIncomeTrends([])
    } finally {
      setIsIncomeTrendsLoading(false)
    }
  }

  const fetchLiabilities = async () => {
    try {
      setIsLiabilitiesLoading(true)
      const data = await getLiabilities({})
      setLiabilities(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error fetching liabilities:', error)
      toast({
        title: "Error",
        description: "Failed to fetch liabilities",
        variant: "destructive"
      })
      setLiabilities([])
    } finally {
      setIsLiabilitiesLoading(false)
    }
  }

  const fetchLiabilityBreakdown = async () => {
    try {
      setIsLiabilityBreakdownLoading(true)
      const data = await getLiabilityBreakdown()
      setLiabilityBreakdown(safeChartData(data))
    } catch (error) {
      console.error('Error fetching liability breakdown:', error)
      toast({
        title: "Error",
        description: "Failed to fetch liability breakdown",
        variant: "destructive"
      })
      setLiabilityBreakdown([])
    } finally {
      setIsLiabilityBreakdownLoading(false)
    }
  }

  const fetchRevenueExpensesTrend = async () => {
    try {
      setIsRevenueExpensesTrendLoading(true)
      const trend = await getRevenueExpensesTrend({})
      setRevenueExpensesTrend(safeChartData(trend))
    } catch (error) {
      console.error('Error fetching revenue/expenses trend:', error)
      toast({
        title: "Error",
        description: "Failed to fetch revenue/expenses trend",
        variant: "destructive"
      })
      setRevenueExpensesTrend([])
    } finally {
      setIsRevenueExpensesTrendLoading(false)
    }
  }

  const fetchAssets = async () => {
    setIsAssetsLoading(true)
    try {
      const data = await getAssets({})
      setAssets(Array.isArray(data) ? data as any[] : [])
    } catch (error) {
      console.error('Error fetching assets:', error)
      toast({ title: 'Error', description: 'Failed to fetch assets', variant: 'destructive' })
      setAssets([])
    } finally {
      setIsAssetsLoading(false)
    }
  } 

  const fetchOwnerEquities = async () => {
    setIsOwnerEquitiesLoading(true)
    try {
      const data = await getOwnerEquities({})
      setOwnerEquities(Array.isArray(data) ? (data as any[]).map(eq => ({ ...eq, paymentMethod: eq.paymentMethod || '-' })) : [])
    } catch (error) {
      console.error('Error fetching owner equities:', error)
      toast({ title: 'Error', description: 'Failed to fetch owner equity', variant: 'destructive' })
      setOwnerEquities([])
    } finally {
      setIsOwnerEquitiesLoading(false)
    }
  }

  useEffect(() => {
    // Initial data fetch
    const loadData = async () => {
      try {
        await Promise.all([
          fetchDashboardStats(),
          fetchChartData(),
          fetchExpenses(),
          fetchIncomeData(),
          fetchIncomeTrends(),
          fetchLiabilities(),
          fetchLiabilityBreakdown(),
          fetchRevenueExpensesTrend(),
          fetchAssets(),
          fetchOwnerEquities()
        ])
      } catch (error) {
        console.error('Error loading initial data:', error)
      }
    }

    reconnectSocket()
    loadData()

    // Real-time updates for all financial data
    const handleAssetUpdated = (payload: any) => {
      fetchAssets()
      fetchDashboardStats()
    }
    const handleExpenseUpdated = (payload: any) => {
      fetchExpenses()
      fetchDashboardStats()
    }
    const handleLiabilityUpdated = (payload: any) => {
      fetchLiabilities()
      fetchDashboardStats()
    }
    const handleIncomeUpdated = (payload: any) => {
      fetchIncomeData()
      fetchDashboardStats()
    }
    const handleOwnerEquityUpdated = (payload: any) => {
      fetchOwnerEquities()
      fetchDashboardStats()
    }

    socket.on('asset_updated', handleAssetUpdated)
    socket.on('expense_updated', handleExpenseUpdated)
    socket.on('liability_updated', handleLiabilityUpdated)
    socket.on('income_updated', handleIncomeUpdated)
    socket.on('owner_equity_updated', handleOwnerEquityUpdated)

    return () => {
      socket.off('asset_updated', handleAssetUpdated)
      socket.off('expense_updated', handleExpenseUpdated)
      socket.off('liability_updated', handleLiabilityUpdated)
      socket.off('income_updated', handleIncomeUpdated)
      socket.off('owner_equity_updated', handleOwnerEquityUpdated)
    }
  }, [])

  const handleRefresh = async () => {
    setIsLoading(true)
    try {
      await Promise.all([
        fetchDashboardStats(),
        fetchChartData(),
        fetchExpenses(),
        fetchIncomeData(),
        fetchIncomeTrends(),
        fetchLiabilities(),
        fetchLiabilityBreakdown(),
        fetchRevenueExpensesTrend(),
        fetchAssets(),
        fetchOwnerEquities()
      ])
      toast({
        title: "Accounts data refreshed",
        description: "Latest financial data has been loaded successfully.",
      })
    } catch (error) {
      console.error('Error refreshing data:', error)
      toast({
        title: "Error",
        description: "Failed to refresh data",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Chart Components with proper error boundaries
  const FinancialPerformanceChart = () => {
    const data = safeChartData(monthlyFinancials)
    
    if (data.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center text-muted-foreground border rounded-lg">
          No financial data available for the selected period
        </div>
      )
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip formatter={(value) => `${cSymbol}${Number(value).toLocaleString()}`} />
          <Legend />
          <Bar dataKey="revenue" name="Income" fill="#0088FE" />
          <Bar dataKey="expenses" name="Expenses" fill="#FF8042" />
          <Bar dataKey="profit" name="Profit" fill="#00C49F" />
        </BarChart>
      </ResponsiveContainer>
    )
  }

  const ExpenseBreakdownChart = () => {
    const data = safeChartData(expenseBreakdown)
    
    if (data.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center text-muted-foreground border rounded-lg">
          No expense breakdown data available
        </div>
      )
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => `${cSymbol}${Number(value).toLocaleString()}`} />
        </PieChart>
      </ResponsiveContainer>
    )
  }

  const RevenueExpensesTrendChart = () => {
    const data = safeChartData(revenueExpensesTrend)
    
    if (data.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center text-muted-foreground border rounded-lg">
          No revenue/expenses trend data available
        </div>
      )
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip formatter={(value) => `${cSymbol}${Number(value).toLocaleString()}`} />
          <Legend />
          <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#0088FE" strokeWidth={2} />
          <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#FF8042" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    )
  }

  const IncomeTrendsChart = () => {
    const data = safeChartData(incomeTrends)
    
    if (data.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center text-muted-foreground border rounded-lg">
          No income trend data available
        </div>
      )
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0088FE" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#0088FE" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <XAxis dataKey="month" />
          <YAxis />
          <CartesianGrid strokeDasharray="3 3" />
          <Tooltip formatter={(value) => `${cSymbol}${Number(value).toLocaleString()}`} />
          <Area type="monotone" dataKey="amount" stroke="#0088FE" fillOpacity={1} fill="url(#colorIncome)" />
        </AreaChart>
      </ResponsiveContainer>
    )
  }

  const handleExportOverview = () => {
    const data = safeChartData(monthlyFinancials)
    if (data.length === 0) {
      toast({ title: "No data", description: "No data available to export", variant: "destructive" })
      return
    }
    
    const { columns, data: tableData } = convertChartDataToTable(
      data,
      ['month', 'revenue', 'expenses', 'profit'],
    )
    
    generatePDF(
      'Financial Overview Report',
      tableData,
      columns,
      'financial-overview'
    )
  }

  const handleExportIncome = () => {
    if (incomeData.length === 0) {
      toast({ title: "No data", description: "No income data available to export", variant: "destructive" })
      return
    }
    
    const { columns, data } = convertChartDataToTable(
      incomeData,
      ['date', 'amount', 'category', 'description', 'paymentMethod'],
    )
    
    generatePDF(
      'Income Report',
      data,
      columns,
      'income-report'
    )
  }

  const handleExportExpenses = () => {
    if (expenses.length === 0) {
      toast({ title: "No data", description: "No expense data available to export", variant: "destructive" })
      return
    }
    
    const { columns, data } = convertChartDataToTable(
      expenses,
      ['date', 'amount', 'category', 'description', 'paymentMethod'],
    )
    
    generatePDF(
      'Expenses Report',
      data,
      columns,
      'expenses-report'
    )
  }

  const handleExportLiabilities = () => {
    if (liabilities.length === 0) {
      toast({ title: "No data", description: "No liability data available to export", variant: "destructive" })
      return
    }
    
    const { columns, data } = convertChartDataToTable(
      liabilities,
      ['date', 'amount', 'category', 'description', 'paymentMethod'],
    )
    
    generatePDF(
      'Liabilities Report',
      data,
      columns,
      'liabilities-report'
    )
  }

  const handleExportAssets = () => {
    if (assets.length === 0) {
      toast({ title: "No data", description: "No asset data available to export", variant: "destructive" })
      return
    }
    
    const { columns, data } = convertChartDataToTable(
      assets,
      ['date', 'value', 'category', 'description', 'assetType'],
    )
    
    generatePDF(
      'Assets Report',
      data,
      columns,
      'assets-report'
    )
  }

  const handleExportOwnerEquity = () => {
    if (ownerEquities.length === 0) {
      toast({ title: "No data", description: "No owner equity data available to export", variant: "destructive" })
      return
    }
    
    const { columns, data } = convertChartDataToTable(
      ownerEquities,
      ['date', 'amount', 'category', 'description', 'paymentMethod'],
    )
    
    generatePDF(
      'Owner Equity Report',
      data,
      columns,
      'owner-equity-report'
    )
  }

  const handleViewTransaction = (transaction: Transaction) => {
    setSelectedTransaction(transaction)
    setShowTransactionDetails(true)
  }

  const handleEditTransaction = (transaction: Transaction) => {
    if (transaction.category.toLowerCase().includes('expense')) {
      setEditExpenseData(transaction)
      setShowEditExpenseDialog(true)
    } else if (transaction.category.toLowerCase().includes('income')) {
      handleEditIncome(transaction)
    } else if (transaction.category.toLowerCase().includes('liability')) {
      setEditLiabilityData(transaction)
      setShowEditLiabilityDialog(true)
    } else if (activeTab === 'ownerEquity' || transaction.category.toLowerCase().includes('equity')) {
      setEditOwnerEquityData(transaction)
      setShowEditOwnerEquityDialog(true)
    } else if (activeTab === 'assets' || transaction.assetType) {
      setEditAssetData(transaction)
      setShowEditAssetDialog(true)
    }
  }

  const handleDeleteTransaction = async (transaction: Transaction) => {
    try {
      if (transaction.category.toLowerCase().includes('expense')) {
        await deleteExpense(Number(transaction.id))
        await fetchExpenses()
        toast({ title: "Expense deleted", description: "The expense record has been successfully deleted." })
      } else if (transaction.category.toLowerCase().includes('income')) {
        await deleteIncome(Number(transaction.id))
        await fetchIncomeData()
        toast({ title: "Income deleted", description: "The income record has been successfully deleted." })
      } else if (transaction.category.toLowerCase().includes('liability')) {
        await deleteLiability(Number(transaction.id))
        await fetchLiabilities()
        toast({ title: "Liability deleted", description: "The liability record has been successfully deleted." })
      } else if (activeTab === 'ownerEquity' || transaction.category.toLowerCase().includes('equity')) {
        await deleteOwnerEquity(Number(transaction.id))
        await fetchOwnerEquities()
        toast({ title: "Owner's equity deleted", description: "The owner's equity record has been successfully deleted." })
      } else if (activeTab === 'assets' || transaction.assetType) {
        await deleteAsset(Number(transaction.id))
        await fetchAssets()
        toast({ title: "Asset deleted", description: "The asset record has been successfully deleted." })
      }
      setShowDeleteConfirm(false)
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete the record.", variant: "destructive" })
    }
  }

  // Fixed handleEditIncome function
  const handleEditIncome = (income: Transaction) => {
    const projectData = parseProjectDataFromNotes(income.notes || '')
    
    console.log('Editing income - Raw data:', income)
    console.log('Editing income - Parsed project data:', projectData)
    console.log('Editing income - Direct projectType:', income.projectType)
    
    // Create merged data with proper project type extraction
    const mergedData: Transaction = {
      ...income,
      // Use parsed project data first, then direct fields as fallback
      projectType: projectData?.projectType || income.projectType || "",
      projectName: projectData?.projectName || income.projectName || "",
      clientName: projectData?.clientName || income.clientName || "",
      clientId: projectData?.clientId || income.clientId || "",
      department: projectData?.department || income.department || "",
      teamMembers: projectData?.teamMembers || income.teamMembers || [],
      projectManager: projectData?.projectManager || income.projectManager || "",
      status: projectData?.status || income.status || "active",
      progress: projectData?.progress || income.progress || 0,
      estimatedHours: projectData?.estimatedHours || income.estimatedHours || 0,
      distribution: projectData?.distribution || income.distribution || null,
      hrAllocation: projectData?.hrAllocation || income.hrAllocation || null,
      trainerAllocation: projectData?.trainerAllocation || income.trainerAllocation || null,
    }
    
    console.log('Editing income - Final merged data with projectType:', mergedData.projectType)
    
    setEditIncomeData(mergedData)
    setShowEditIncomeDialog(true)
  }

  const handleDeleteIncome = async (income: Transaction) => {
    try {
      await deleteIncome(Number(income.id))
      setIncomeData(incomeData.filter(t => t.id !== income.id))
      toast({
        title: "Income deleted",
        description: "The income record has been successfully deleted.",
      })
      setShowDeleteConfirm(false)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete the record.",
        variant: "destructive"
      })
    }
  }

  const handleAddExpense = async (data: any) => {
    try {
      await updateExpense(Number(data.id), data)
      fetchExpenses()
      setShowExpenseForm(false)
      toast({ title: 'Expense updated', description: 'Expense record updated.' })
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update expense', variant: 'destructive' })
    }
  }

  const handleDeleteExpense = async (expense: Transaction) => {
    setDeleteLoading(true)
    try {
      await deleteExpense(Number(expense.id))
      fetchExpenses()
      toast({ title: 'Expense deleted', description: 'Expense record deleted.' })
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to delete expense', variant: 'destructive' })
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleEditExpense = async (id: number, data: any) => {
    try {
      await updateExpense(id, data)
      fetchExpenses()
      setEditExpenseData(null)
      toast({ title: 'Expense updated', description: 'Expense record updated.' })
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update expense', variant: 'destructive' })
    }
  }

  const handleEditLiability = (liability: Transaction) => {
    setEditLiabilityData(liability)
    setShowEditLiabilityDialog(true)
  }

  const handleViewLiability = (liability: Transaction) => {
    setSelectedLiability(liability)
    setShowLiabilityDetails(true)
  }

  const handleDeleteLiability = async (liability: Transaction) => {
    setDeleteLoading(true)
    try {
      await deleteLiability(Number(liability.id))
      fetchLiabilities()
      toast({ title: 'Liability deleted', description: 'Liability record deleted.' })
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to delete liability', variant: 'destructive' })
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleUpdateLiability = async (id: number, data: any) => {
    try {
      await updateLiability(id, data)
      fetchLiabilities()
      setEditLiabilityData(null)
      setShowEditLiabilityDialog(false)
      fetchLiabilityBreakdown()
      fetchDashboardStats()
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update liability', variant: 'destructive' })
    }
  }

  const handleViewAsset = (asset: Transaction) => {
    setSelectedAsset(asset)
    setShowAssetDetails(true)
  }

  const handleEditAsset = (asset: Transaction) => {
    setEditAssetData(asset)
    setShowEditAssetDialog(true)
  }

  const handleDeleteAsset = async (asset: Transaction) => {
    setDeleteLoading(true)
    try {
      await deleteAsset(Number(asset.id))
      fetchAssets()
      toast({ title: 'Asset deleted', description: 'Asset record deleted.' })
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to delete asset', variant: 'destructive' })
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleUpdateAsset = async (id: number, data: any) => {
    try {
      await updateAsset(id, data)
      fetchAssets()
      setEditAssetData(null)
      setShowEditAssetDialog(false)
      fetchDashboardStats()
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update asset', variant: 'destructive' })
    }
  }

  const handleUpdateOwnerEquity = async (id: number, data: any) => {
    try {
      await updateOwnerEquity(id, data)
      fetchOwnerEquities()
      setEditOwnerEquityData(null)
      setShowEditOwnerEquityDialog(false)
      fetchDashboardStats()
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to update owner equity', variant: 'destructive' })
    }
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4 text-green-600" />
    if (change < 0) return <TrendingDown className="h-4 w-4 text-red-600" />
    return null
  }

  const getChangeColor = (change: number) => {
    if (change > 0) return "text-green-600"
    if (change < 0) return "text-red-600"
    return "text-muted-foreground"
  }

  // Parse project data from notes for editing
  const parseProjectDataForEdit = (transaction: Transaction) => {
    try {
      // If we have direct project data fields, use them
      if (transaction.projectName || transaction.projectType) {
        return {
          projectName: transaction.projectName,
          clientName: transaction.clientName,
          clientId: transaction.clientId,
          projectType: transaction.projectType,
          department: transaction.department,
          teamMembers: transaction.teamMembers || [],
          projectManager: transaction.projectManager,
          distribution: transaction.distribution,
          hrAllocation: transaction.hrAllocation,
          trainerAllocation: transaction.trainerAllocation,
          status: transaction.status,
          progress: transaction.progress,
          estimatedHours: transaction.estimatedHours
        }
      }
      
      // Otherwise try to parse from notes
      if (transaction.notes) {
        const projectDataMatch = transaction.notes.match(/Project Data: ({.*})/)
        if (projectDataMatch && projectDataMatch[1]) {
          return JSON.parse(projectDataMatch[1])
        }
      }
      
      return null
    } catch (error) {
      console.error('Error parsing project data for edit:', error)
      return null
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Financial Management</h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage your company's financial performance
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            {isLoading ? "Refreshing..." : "Refresh Data"}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
                <div className="mt-1 h-4 w-24 bg-muted rounded" />
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold truncate max-w-full break-words">
                  {cSymbol}{typeof dashboardStats.totalRevenue === 'number' && isFinite(dashboardStats.totalRevenue) ? dashboardStats.totalRevenue.toLocaleString() : '0'}
                </div>
                <div className={`flex items-center text-xs ${getChangeColor(dashboardStats.revenueChange)}`}>
                  {getChangeIcon(dashboardStats.revenueChange)}
                  <span className="ml-1">
                    {dashboardStats.revenueChange > 0 ? '+' : ''}{dashboardStats.revenueChange}% from last period
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <CreditCard className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
                <div className="mt-1 h-4 w-24 bg-muted rounded" />
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold truncate max-w-full break-words">
                  {cSymbol}{typeof dashboardStats.totalExpenses === 'number' && isFinite(dashboardStats.totalExpenses) ? dashboardStats.totalExpenses.toLocaleString() : '0'}
                </div>
                <div className={`flex items-center text-xs ${getChangeColor(dashboardStats.expenseChange)}`}>
                  {getChangeIcon(dashboardStats.expenseChange)}
                  <span className="ml-1">
                    {dashboardStats.expenseChange > 0 ? '+' : ''}{dashboardStats.expenseChange}% from last period
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
                <div className="mt-1 h-4 w-24 bg-muted rounded" />
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold truncate max-w-full break-words">
                  {cSymbol}{typeof dashboardStats.netProfit === 'number' && isFinite(dashboardStats.netProfit) ? dashboardStats.netProfit.toLocaleString() : '0'}
                </div>
                <div className={`flex items-center text-xs ${getChangeColor(dashboardStats.profitChange)}`}>
                  {getChangeIcon(dashboardStats.profitChange)}
                  <span className="ml-1">
                    {dashboardStats.profitChange > 0 ? '+' : ''}{dashboardStats.profitChange}% from last period
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
            <Building className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
                <div className="mt-1 h-4 w-24 bg-muted rounded" />
              </div>
            ) : (
              <div className="text-2xl font-bold truncate max-w-full break-words">
                {cSymbol}{typeof dashboardStats.totalAssets === 'number' && isFinite(dashboardStats.totalAssets) ? dashboardStats.totalAssets.toLocaleString() : '0'}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats Row */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Liabilities</CardTitle>
            <CreditCard className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
              </div>
            ) : (
              <div className="text-2xl font-bold truncate max-w-full break-words">
                {cSymbol}{typeof dashboardStats.totalLiabilities === 'number' && isFinite(dashboardStats.totalLiabilities) ? dashboardStats.totalLiabilities.toLocaleString() : '0'}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Owner's Equity</CardTitle>
            <Users className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
              </div>
            ) : (
              <div className="text-2xl font-bold truncate max-w-full break-words">
                {cSymbol}{typeof dashboardStats.totalOwnerEquity === 'number' && isFinite(dashboardStats.totalOwnerEquity) ? dashboardStats.totalOwnerEquity.toLocaleString() : '0'}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <Eye className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            {isStatsLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-28 bg-muted rounded" />
              </div>
            ) : (
              <div className="text-2xl font-bold truncate max-w-full break-words">
                {cSymbol}{typeof dashboardStats.pendingInvoices === 'number' && isFinite(dashboardStats.pendingInvoices) ? dashboardStats.pendingInvoices.toLocaleString() : '0'}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-6 md:w-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="income">Income</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="liabilities">Liabilities</TabsTrigger>
          <TabsTrigger value="assets">Assets</TabsTrigger>
          <TabsTrigger value="ownerEquity">Owner's Equity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Financial Overview</h3>
            <Button variant="outline" size="sm" onClick={handleExportOverview}>
              <Download className="mr-2 h-3 w-3" />
              Export Report
            </Button>
          </div>
          
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Financial Performance</CardTitle>
                <CardDescription>Monthly income, expenses, and profit trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] relative">
                  {isChartLoading ? (
                    <div className="h-full w-full flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">Loading chart data...</div>
                    </div>
                  ) : (
                    <FinancialPerformanceChart />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Expense Breakdown</CardTitle>
                <CardDescription>Distribution of expenses by category</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] relative">
                  {isChartLoading ? (
                    <div className="h-full w-full flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">Loading chart data...</div>
                    </div>
                  ) : (
                    <ExpenseBreakdownChart />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue vs Expenses Trend</CardTitle>
                <CardDescription>Monthly comparison of revenue and expenses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] relative">
                  {isRevenueExpensesTrendLoading ? (
                    <div className="h-full w-full flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">Loading trend data...</div>
                    </div>
                  ) : (
                    <RevenueExpensesTrendChart />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Income Trends</CardTitle>
                <CardDescription>Monthly income growth</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] relative">
                  {isIncomeTrendsLoading ? (
                    <div className="h-full w-full flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">Loading income trends...</div>
                    </div>
                  ) : (
                    <IncomeTrendsChart />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="income" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Income Management</h2>
              <Button variant="outline" size="sm" onClick={handleExportIncome}>
                <Download className="mr-2 h-3 w-3" />
                Export
              </Button>
            </div>
            <Dialog open={showIncomeForm} onOpenChange={setShowIncomeForm}>
              <DialogTrigger asChild>
                <RequirePermission permission="edit_accounts">
                  <Button onClick={() => setShowIncomeForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Income
                  </Button>
                </RequirePermission>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Project Income</DialogTitle>
                  <DialogDescription>
                    Create a new project income with detailed distribution and team allocation.
                  </DialogDescription>
                </DialogHeader>
                <IncomeForm 
                  onSubmit={() => {
                    setShowIncomeForm(false)
                    fetchIncomeData()
                    fetchDashboardStats()
                    toast({
                      title: "Project Created",
                      description: "Project income has been successfully recorded.",
                    })
                  }}
                  onCancel={() => setShowIncomeForm(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Project Income Records</CardTitle>
              <CardDescription>
                Track and manage all project income transactions with team allocations and distribution details
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isIncomeLoading ? (
                <div className="w-full py-8 text-center">
                  <div className="animate-pulse text-muted-foreground">Loading income data...</div>
                </div>
              ) : incomeData.length === 0 ? (
                <div className="w-full py-8 text-center text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <DollarSign className="h-12 w-12 text-muted-foreground/50" />
                    <p>No project income records found</p>
                    <p className="text-sm">Create your first project income to get started</p>
                  </div>
                </div>
              ) : (
                <IncomeTransactionTable
                  incomes={incomeData}
                  onEdit={handleEditIncome}
                  onView={(income) => {
                    setSelectedTransaction(income)
                    setShowTransactionDetails(true)
                  }}
                  onDelete={async (income) => {
                    try {
                      await deleteIncome(Number(income.id))
                      await fetchIncomeData()
                      toast({
                        title: "Income Deleted",
                        description: "The income record has been successfully deleted.",
                      })
                    } catch (error) {
                      toast({
                        title: "Error",
                        description: "Failed to delete the income record.",
                        variant: "destructive"
                      })
                    }
                  }}
                  deleteLoading={deleteLoading}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Expense Management</h2>
              <Button variant="outline" size="sm" onClick={handleExportExpenses}>
                <Download className="mr-2 h-3 w-3" />
                Export
              </Button>
            </div>
            <div className="flex gap-2">
              <Dialog open={showExpenseForm} onOpenChange={setShowExpenseForm}>
                <DialogTrigger asChild>
                  <RequirePermission permission="edit_accounts">
                    <Button onClick={() => setShowExpenseForm(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Expense
                    </Button>
                  </RequirePermission>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle>Add New Expense</DialogTitle>
                    <DialogDescription>Enter the details of the new expense transaction.</DialogDescription>
                  </DialogHeader>
                  <RequirePermission permission="edit_accounts">
                    <ExpenseForm onSubmit={async () => {
                      await fetchExpenses()
                      setShowExpenseForm(false)
                      fetchDashboardStats()
                    }} />
                  </RequirePermission>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {isExpensesLoading ? (
            <div className="p-4 text-center text-muted-foreground">Loading expenses...</div>
          ) : expenses.length === 0 ? (
            <div className="w-full py-8 text-center text-muted-foreground">
              No expense records found
            </div>
          ) : (
            <TransactionTable
              expenses={expenses}
              onEdit={expense => {
                setEditExpenseData(expense)
                setShowEditExpenseDialog(true)
              }}
              onView={expense => {
                setSelectedExpense(expense)
                setShowExpenseDetails(true)
              }}
              onDelete={handleDeleteExpense}
              deleteLoading={deleteLoading}
            />
          )}
        </TabsContent>

        <TabsContent value="liabilities" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Liability Management</h2>
              <Button variant="outline" size="sm" onClick={handleExportLiabilities}>
                <Download className="mr-2 h-3 w-3" />
                Export
              </Button>
            </div>
            <Dialog open={showLiabilityForm} onOpenChange={setShowLiabilityForm}>
              <DialogTrigger asChild>
                <RequirePermission permission="edit_accounts">
                  <Button onClick={() => setShowLiabilityForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Liability
                  </Button>
                </RequirePermission>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Add New Liability</DialogTitle>
                  <DialogDescription>Enter the details of the new liability.</DialogDescription>
                </DialogHeader>
                <LiabilityForm onSubmit={() => {
                  setShowLiabilityForm(false)
                  fetchLiabilities()
                  fetchLiabilityBreakdown()
                  fetchDashboardStats()
                }} />
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Liability Transactions</CardTitle>
              <CardDescription>All liability records</CardDescription>
            </CardHeader>
            <CardContent>
              {isLiabilitiesLoading ? (
                <div className="w-full py-8 text-center">
                  <div className="animate-pulse text-muted-foreground">Loading liabilities data...</div>
                </div>
              ) : liabilities.length === 0 ? (
                <div className="w-full py-8 text-center text-muted-foreground">
                  No liabilities found
                </div>
              ) : (
                <TransactionTable
                  expenses={liabilities}
                  onEdit={handleEditLiability}
                  onView={handleViewLiability}
                  onDelete={handleDeleteLiability}
                  deleteLoading={deleteLoading}
                />
              )}
            </CardContent>
          </Card>

          <Dialog open={showLiabilityDetails} onOpenChange={setShowLiabilityDetails}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Liability Details</DialogTitle>
              </DialogHeader>
              {selectedLiability && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Date</p>
                      <p>{selectedLiability.date ? new Date(selectedLiability.date).toLocaleDateString() : "-"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Amount</p>
                      <p>{cSymbol}{selectedLiability.amount?.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Category</p>
                      <p>{selectedLiability.category}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Created By</p>
                      <p>{typeof selectedLiability.createdBy === 'string'
                        ? selectedLiability.createdBy
                        : selectedLiability.user?.name || (selectedLiability.createdBy && typeof selectedLiability.createdBy === 'object' ? selectedLiability.createdBy.name : '-')}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Description</p>
                    <p>{selectedLiability.description}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                    <p>{selectedLiability.paymentMethod || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Notes</p>
                    <p>{selectedLiability.notes || '-'}</p>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          <Dialog open={showEditLiabilityDialog} onOpenChange={setShowEditLiabilityDialog}>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Edit Liability</DialogTitle>
                <DialogDescription>Update the details of the liability.</DialogDescription>
              </DialogHeader>
              {editLiabilityData && (
                <LiabilityForm
                  initialData={editLiabilityData}
                  onSubmit={async () => {
                    if (editLiabilityData) {
                      await handleUpdateLiability(Number(editLiabilityData.id), editLiabilityData)
                    }
                    setShowEditLiabilityDialog(false)
                    fetchLiabilities()
                    fetchLiabilityBreakdown()
                    fetchDashboardStats()
                  }}
                />
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="assets" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Asset Management</h2>
              <Button variant="outline" size="sm" onClick={handleExportAssets}>
                <Download className="mr-2 h-3 w-3" />
                Export
              </Button>
            </div>
            <Dialog open={showAssetForm} onOpenChange={setShowAssetForm}>
              <DialogTrigger asChild>
                <RequirePermission permission="edit_accounts">
                  <Button onClick={() => setShowAssetForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Asset
                  </Button>
                </RequirePermission>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Add New Asset</DialogTitle>
                  <DialogDescription>Enter the details of the new asset.</DialogDescription>
                </DialogHeader>
                <AssetForm onSubmit={async () => {
                  await fetchAssets()
                  setShowAssetForm(false)
                  fetchDashboardStats()
                }} />
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Asset Transactions</CardTitle>
              <CardDescription>All asset records</CardDescription>
            </CardHeader>
            <CardContent>
              {isAssetsLoading ? (
                <div className="w-full py-8 text-center">
                  <div className="animate-pulse text-muted-foreground">Loading assets data...</div>
                </div>
              ) : assets.length === 0 ? (
                <div className="w-full py-8 text-center text-muted-foreground">
                  No assets found
                </div>
              ) : (
                <TransactionTable
                  expenses={assets}
                  onEdit={handleEditAsset}
                  onView={handleViewAsset}
                  onDelete={handleDeleteAsset}
                  deleteLoading={deleteLoading}
                />
              )}
            </CardContent>
          </Card>

          <Dialog open={showAssetDetails} onOpenChange={setShowAssetDetails}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Asset Details</DialogTitle>
              </DialogHeader>
              {selectedAsset && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Date</p>
                      <p>{selectedAsset.date ? new Date(selectedAsset.date).toLocaleDateString() : "-"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Value</p>
                      <p>{cSymbol}{typeof selectedAsset.value !== 'undefined' ? selectedAsset.value?.toLocaleString() : selectedAsset.amount?.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Category</p>
                      <p>{selectedAsset.category}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Asset Type</p>
                      <p>{selectedAsset.assetType || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                      <p>{selectedAsset.paymentMethod || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Created By</p>
                      <p>{typeof selectedAsset.createdBy === 'string'
                        ? selectedAsset.createdBy
                        : selectedAsset.user?.name || (selectedAsset.createdBy && typeof selectedAsset.createdBy === 'object' ? selectedAsset.createdBy.name : '-')}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Description</p>
                    <p>{selectedAsset.description || '-'}</p>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          <Dialog open={showEditAssetDialog} onOpenChange={setShowEditAssetDialog}>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Edit Asset</DialogTitle>
                <DialogDescription>Update the details of the asset.</DialogDescription>
              </DialogHeader>
              {editAssetData && (
                <AssetForm
                  initialData={editAssetData}
                  onSubmit={async (data) => {
                    const assetData = {
                      date: data.date,
                      value: Number(data.value),
                      category: data.category,
                      paymentMethod: data.paymentMethod,
                      description: data.description,
                      notes: data.notes,
                      createdBy: data.user?.id,
                      assetType: data.type,
                      assetCode: data.code,
                      location: data.location,
                      acquisitionDate: data.acquisitionDate,
                      usefulLife: data.usefulLife ? Number(data.usefulLife) : undefined,
                      depreciationMethod: data.depreciationMethod,
                      salvageValue: data.salvageValue ? Number(data.salvageValue) : undefined,
                      status: data.status
                    }
                    await handleUpdateAsset(Number(editAssetData.id), assetData)
                    setShowEditAssetDialog(false)
                  }}
                />
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="ownerEquity" className="space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Owner's Equity Management</h2>
              <Button variant="outline" size="sm" onClick={handleExportOwnerEquity}>
                <Download className="mr-2 h-3 w-3" />
                Export
              </Button>
            </div>
            <Dialog open={showOwnerEquityForm} onOpenChange={setShowOwnerEquityForm}>
              <DialogTrigger asChild>
                <RequirePermission permission="edit_accounts">
                  <Button onClick={() => setShowOwnerEquityForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Owner's Equity
                  </Button>
                </RequirePermission>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Add New Owner's Equity</DialogTitle>
                  <DialogDescription>Enter the details of the new owner's equity transaction.</DialogDescription>
                </DialogHeader>
                <OwnerEquityForm onSubmit={() => {
                  setShowOwnerEquityForm(false)
                  fetchOwnerEquities()
                  fetchDashboardStats()
                }} />
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Owner's Equity</CardTitle>
              <CardDescription>Track and manage owner's equity</CardDescription>
            </CardHeader>
            <CardContent>
              {isOwnerEquitiesLoading ? (
                <div className="w-full py-8 text-center">
                  <div className="animate-pulse text-muted-foreground">Loading owner's equity data...</div>
                </div>
              ) : ownerEquities.length === 0 ? (
                <div className="w-full py-8 text-center text-muted-foreground">
                  No owner's equity records found
                </div>
              ) : (
                <TransactionTable
                  expenses={ownerEquities}
                  onEdit={handleEditTransaction}
                  onView={handleViewTransaction}
                  onDelete={handleDeleteTransaction}
                  deleteLoading={deleteLoading}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Transaction Details Dialog */}
      <Dialog open={showTransactionDetails} onOpenChange={setShowTransactionDetails}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
          </DialogHeader>
          {selectedTransaction && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Date</p>
                  <p>{new Date(selectedTransaction.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Amount</p>
                  <p>{cSymbol}{selectedTransaction.amount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Category</p>
                  <p>{selectedTransaction.category}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                  <p>{selectedTransaction.paymentMethod || '-'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Created By</p>
                  <p>{typeof selectedTransaction.createdBy === 'string'
                    ? selectedTransaction.createdBy
                    : selectedTransaction.user?.name || (selectedTransaction.createdBy && typeof selectedTransaction.createdBy === 'object' ? selectedTransaction.createdBy.name : '-')}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Description</p>
                <p>{selectedTransaction.description}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Confirmation</DialogTitle>
            <DialogDescription>Are you sure you want to delete this record? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={async () => {
              if (selectedTransaction) {
                if (activeTab === 'income') {
                  await handleDeleteIncome(selectedTransaction)
                } else if (activeTab === 'expenses') {
                  await handleDeleteExpense(selectedTransaction)
                } else if (activeTab === 'liabilities') {
                  await handleDeleteTransaction(selectedTransaction)
                }
              }
              setShowDeleteConfirm(false)
            }}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Income Dialog */}
      <Dialog open={showEditIncomeDialog} onOpenChange={setShowEditIncomeDialog}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Project Income</DialogTitle>
            <DialogDescription>
              Update the project income details, distribution, and team allocation.
            </DialogDescription>
          </DialogHeader>
          {editIncomeData && (
            <IncomeForm
              initialData={editIncomeData}
              onSubmit={() => {
                setShowEditIncomeDialog(false)
                fetchIncomeData()
                fetchDashboardStats()
                toast({
                  title: "Project Updated",
                  description: "Project income has been successfully updated.",
                })
              }}
              onCancel={() => setShowEditIncomeDialog(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Expense Details Dialog */}
      <Dialog open={showExpenseDetails} onOpenChange={setShowExpenseDetails}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Expense Details</DialogTitle>
          </DialogHeader>
          {selectedExpense && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Date</p>
                  <p>{selectedExpense.date ? new Date(selectedExpense.date).toLocaleDateString() : "-"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Amount</p>
                  <p>{cSymbol}{selectedExpense.amount?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Category</p>
                  <p>{selectedExpense.category}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                  <p>{selectedExpense.paymentMethod || "-"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Created By</p>
                  <p>{typeof selectedExpense.createdBy === 'string'
                    ? selectedExpense.createdBy
                    : selectedExpense.user?.name || (selectedExpense.createdBy && typeof selectedExpense.createdBy === 'object' ? selectedExpense.createdBy.name : '-')}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Description</p>
                <p>{selectedExpense.description || '-'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Notes</p>
                <p>{selectedExpense.notes || '-'}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Expense Dialog */}
      <Dialog open={showEditExpenseDialog} onOpenChange={setShowEditExpenseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Expense</DialogTitle>
          </DialogHeader>
          {editExpenseData && (
            <ExpenseForm
              initialData={editExpenseData}
              onSubmit={async (formData) => {
                await handleEditExpense(Number(editExpenseData.id), formData)
                setShowEditExpenseDialog(false)
              }}
              onCancel={() => setShowEditExpenseDialog(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Owner Equity Dialog */}
      <Dialog open={showEditOwnerEquityDialog} onOpenChange={setShowEditOwnerEquityDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Owner's Equity</DialogTitle>
            <DialogDescription>Update the details of the owner's equity transaction.</DialogDescription>
          </DialogHeader>
          {editOwnerEquityData && (
            <OwnerEquityForm
              initialData={editOwnerEquityData}
              onSubmit={async (formData?: any) => {
                if (formData && editOwnerEquityData) {
                  await updateOwnerEquity(Number(editOwnerEquityData.id), formData)
                  setShowEditOwnerEquityDialog(false)
                  setEditOwnerEquityData(null)
                  fetchOwnerEquities()
                  fetchDashboardStats()
                } else {
                  setShowEditOwnerEquityDialog(false)
                  setEditOwnerEquityData(null)
                }
              }}
              onCancel={() => {
                setShowEditOwnerEquityDialog(false)
                setEditOwnerEquityData(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}