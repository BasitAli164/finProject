// components/accounts/income-transaction-table.tsx
"use client";

import { Button } from "@/components/ui/button";
import {
  Eye,
  Edit,
  Trash,
  Calendar,
  User,
  Tag,
  DollarSign,
  Building,
  Users,
  Briefcase,
  Target,
  PieChart,
  BarChart3,
  MapPin,
  Clock,
  CreditCard,
  FileText,
  BadgeIcon,
  ArrowRight,
  Percent,
  Users as UsersIcon,
  Layers,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { DateRange } from "react-day-picker";
import { addDays } from "date-fns";
import { useState } from "react";
import type { Transaction } from "./accounts-dashboard";
import { format } from "date-fns";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { RequirePermission } from "../RequirePermission";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface IncomeTransactionTableProps {
  incomes: Transaction[];
  onEdit: (income: Transaction) => void;
  onView: (income: Transaction) => void;
  onDelete: (income: Transaction) => void;
  deleteLoading: boolean;
}

// Enhanced robust parsing function for frontend
function parseProjectData(notes: string) {
  if (!notes) return null;

  try {
    const projectDataMatch = notes.match(
      /Project Data:\s*(\{[\s\S]*?\})(?:\n|$)/
    );
    if (projectDataMatch && projectDataMatch[1]) {
      let jsonString = projectDataMatch[1].trim();

      // Clean the JSON - remove trailing commas and fix common issues
      jsonString = jsonString.replace(/,\s*}/g, "}");
      jsonString = jsonString.replace(/,\s*]/g, "]");
      jsonString = jsonString.replace(
        /(['"])?([a-zA-Z0-9_]+)(['"])?:/g,
        '"$2":'
      ); // Ensure proper quotes

      return JSON.parse(jsonString);
    }
  } catch (error) {
    console.error("Error parsing project data:", error);
    // Try to extract what we can from malformed JSON with more aggressive cleaning
    try {
      const projectDataMatch = notes.match(/Project Data:\s*(\{[\s\S]*)/);
      if (projectDataMatch && projectDataMatch[1]) {
        let jsonString = projectDataMatch[1].trim();

        // More aggressive cleaning for malformed JSON
        jsonString = jsonString.replace(/(\w+):/g, '"$1":'); // Add quotes to keys
        jsonString = jsonString.replace(/'/g, '"'); // Replace single quotes with double quotes
        jsonString = jsonString.replace(/,\s*([}\]])/g, "$1"); // Remove trailing commas
        jsonString = jsonString.replace(
          /([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g,
          '$1"$2":'
        ); // Ensure keys are quoted

        // Try to find the end of the JSON object
        let braceCount = 0;
        let inString = false;
        let escapeNext = false;
        let endIndex = 0;

        for (let i = 0; i < jsonString.length; i++) {
          const char = jsonString[i];

          if (escapeNext) {
            escapeNext = false;
            continue;
          }

          if (char === "\\") {
            escapeNext = true;
            continue;
          }

          if (char === '"') {
            inString = !inString;
            continue;
          }

          if (!inString) {
            if (char === "{") braceCount++;
            if (char === "}") braceCount--;

            if (braceCount === 0 && i > 0) {
              endIndex = i + 1;
              break;
            }
          }
        }

        if (endIndex > 0) {
          const validJson = jsonString.substring(0, endIndex);
          return JSON.parse(validJson);
        }
      }
    } catch (fallbackError) {
      console.error("Fallback parsing also failed:", fallbackError);
      return null;
    }
  }

  return null;
}

export function IncomeTransactionTable({
  incomes,
  onEdit,
  onView,
  onDelete,
  deleteLoading,
}: IncomeTransactionTableProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const cSymbol =
    typeof window !== "undefined"
      ? window.localStorage.getItem("currency") || "Rs"
      : "Rs";

  // Section-specific date filter state
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined,
  });

  // Filtered transactions
  const filteredIncomes =
    dateRange && dateRange.from && dateRange.to
      ? incomes.filter((income) => {
          const incomeDate = new Date(income.date);
          return (
            incomeDate >= dateRange.from! &&
            incomeDate <= addDays(dateRange.to!, 1)
          );
        })
      : incomes;

  // Pagination state
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.ceil(filteredIncomes.length / pageSize);
  const paginatedIncomes = filteredIncomes.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  // Project data extraction helper
  const getProjectData = (income: Transaction) => {
    try {
      if (income.description && income.description.includes(" - ")) {
        const [projectName, clientName] = income.description.split(" - ");
        return { projectName, clientName };
      }
      return { projectName: income.description || "N/A", clientName: "N/A" };
    } catch {
      return { projectName: "N/A", clientName: "N/A" };
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: {
      [key: string]: {
        variant: "default" | "secondary" | "destructive" | "outline";
        label: string;
        color: string;
      };
    } = {
      active: {
        variant: "default",
        label: "Active",
        color: "bg-green-100 text-green-800 border-green-200",
      },
      completed: {
        variant: "secondary",
        label: "Completed",
        color: "bg-blue-100 text-blue-800 border-blue-200",
      },
      pending: {
        variant: "outline",
        label: "Pending",
        color: "bg-yellow-100 text-yellow-800 border-yellow-200",
      },
      cancelled: {
        variant: "destructive",
        label: "Cancelled",
        color: "bg-red-100 text-red-800 border-red-200",
      },
    };

    const statusInfo = statusMap[status] || {
      variant: "outline" as const,
      label: status,
      color: "bg-gray-100 text-gray-800 border-gray-200",
    };
    return (
      <Badge variant={statusInfo.variant} className={statusInfo.color}>
        {statusInfo.label}
      </Badge>
    );
  };

  // Enhanced details component with fixed HTML nesting
  const TransactionDetails = ({
    transaction,
  }: {
    transaction: Transaction;
  }) => {
    const projectData = parseProjectData(transaction.notes || "");

    return (
      <div className="space-y-6 max-h-[80vh] overflow-y-auto">
        {/* Header with basic info */}
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Building className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {transaction.description}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {transaction.category}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span>
                      {transaction.date
                        ? format(new Date(transaction.date), "PPP")
                        : "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4 text-gray-500" />
                    <span>{transaction.user?.name || "Unknown"}</span>
                  </div>
                  {getStatusBadge(transaction.status || "active")}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-green-600">
                  {cSymbol}
                  {transaction.amount?.toLocaleString()}
                </div>
                <p className="text-sm text-gray-600">Total Amount</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="distribution">Budget Distribution</TabsTrigger>
            <TabsTrigger value="team">Team Allocation</TabsTrigger>
            <TabsTrigger value="details">Project Details</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Project Information */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Briefcase className="h-5 w-5 text-blue-600" />
                  Project Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <Building className="h-5 w-5 text-gray-600" />
        <div>
          <div className="text-sm font-medium text-gray-600">Project Name</div>
          <div className="font-semibold">{projectData?.projectName || transaction.projectName || "N/A"}</div>
        </div>
      </div>
      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <Tag className="h-5 w-5 text-gray-600" />
        <div>
          <div className="text-sm font-medium text-gray-600">Project Type</div>
          <div className="font-semibold capitalize">{projectData?.projectType || transaction.projectType || "N/A"}</div>
        </div>
      </div>
    </div>
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <Users className="h-5 w-5 text-gray-600" />
        <div>
          <div className="text-sm font-medium text-gray-600">Client</div>
          <div className="font-semibold">{projectData?.clientName || transaction.clientName || "N/A"}</div>
        </div>
      </div>
      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <MapPin className="h-5 w-5 text-gray-600" />
        <div>
          <div className="text-sm font-medium text-gray-600">Department</div>
          <div className="font-semibold capitalize">{projectData?.department || transaction.department || "N/A"}</div>
        </div>
      </div>
    </div>
  </div>
</CardContent>
            </Card>

            {/* Financial Summary */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  Financial Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                    <DollarSign className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <div className="text-sm text-green-600 font-medium">
                      Total Revenue
                    </div>
                    <div className="text-xl font-bold text-green-700">
                      {cSymbol}
                      {transaction.amount?.toLocaleString()}
                    </div>
                  </div>
                  {projectData?.distribution && (
                    <>
                      <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <UsersIcon className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                        <div className="text-sm text-blue-600 font-medium">
                          HR Cost
                        </div>
                        <div className="text-xl font-bold text-blue-700">
                          {cSymbol}
                          {projectData.distribution.hrCost?.amount?.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                        <Layers className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                        <div className="text-sm text-orange-600 font-medium">
                          Operational Cost
                        </div>
                        <div className="text-xl font-bold text-orange-700">
                          {cSymbol}
                          {projectData.distribution.operationalCost?.amount?.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <Target className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                        <div className="text-sm text-purple-600 font-medium">
                          Profit
                        </div>
                        <div className="text-xl font-bold text-purple-700">
                          {cSymbol}
                          {projectData.distribution.profit?.amount?.toLocaleString()}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="distribution" className="space-y-6">
            {projectData?.distribution && (
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <PieChart className="h-5 w-5 text-blue-600" />
                    Budget Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(projectData.distribution).map(
                      ([key, value]: [string, any]) => (
                        <div
                          key={key}
                          className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-100 rounded">
                                <DollarSign className="h-4 w-4 text-blue-600" />
                              </div>
                              <div>
                                <h4 className="font-semibold capitalize">
                                  {key.replace(/([A-Z])/g, " $1").trim()}
                                </h4>
                                <div className="text-sm text-gray-600 flex items-center gap-2">
                                  <span>
                                    {value.percentage}% of total budget
                                  </span>
                                  {value.editable !== undefined && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {value.editable ? "Editable" : "Fixed"}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-900">
                                {cSymbol}
                                {value.amount?.toLocaleString()}
                              </div>
                              <div className="w-32 bg-gray-200 rounded-full h-2 mt-1">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ width: `${value.percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                          {value.min && (
                            <div className="text-xs text-gray-500 mt-1">
                              Minimum: {value.min}%
                            </div>
                          )}
                          {value.max && (
                            <div className="text-xs text-gray-500 mt-1">
                              Maximum: {value.max}%
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="team" className="space-y-6">
            {projectData?.hrAllocation && (
              <>
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <UsersIcon className="h-5 w-5 text-green-600" />
                      Team Allocation Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <DollarSign className="h-6 w-6 text-green-600 mx-auto mb-2" />
                        <div className="text-sm text-green-600">
                          Total HR Budget
                        </div>
                        <div className="text-xl font-bold text-green-700">
                          {cSymbol}
                          {projectData.hrAllocation.totalHR?.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <Users className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                        <div className="text-sm text-blue-600">
                          Team Members
                        </div>
                        <div className="text-xl font-bold text-blue-700">
                          {projectData.hrAllocation.individualAllocations
                            ?.length || 0}
                        </div>
                      </div>
                      <div className="text-center p-4 bg-purple-50 rounded-lg">
                        <BarChart3 className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                        <div className="text-sm text-purple-600">
                          Departments
                        </div>
                        <div className="text-xl font-bold text-purple-700">
                          {projectData.hrAllocation.departmentBreakdown
                            ?.length || 0}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Users className="h-5 w-5 text-blue-600" />
                      Individual Allocations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {projectData.hrAllocation.individualAllocations?.map(
                        (member: any, index: number) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                <User className="h-5 w-5 text-blue-600" />
                              </div>
                              <div>
                                <h4 className="font-semibold">
                                  {member.employeeName}
                                </h4>
                                <div className="text-sm text-gray-600">
                                  {member.role} • {member.department}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {member.shareType}
                                  </Badge>
                                  <span className="text-xs text-gray-500">
                                    {member.percentageOfHR}% of HR
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-900">
                                {cSymbol}
                                {member.allocatedAmount?.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <MapPin className="h-5 w-5 text-orange-600" />
                      Department Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {projectData.hrAllocation.departmentBreakdown?.map(
                        (dept: any, index: number) => (
                          <div key={index} className="p-4 border rounded-lg">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <h4 className="font-semibold capitalize">
                                  {dept.department}
                                </h4>
                                <div className="text-sm text-gray-600">
                                  {dept.employeeCount} member
                                  {dept.employeeCount !== 1 ? "s" : ""} •{" "}
                                  {dept.roles?.join(", ")}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold">
                                  {cSymbol}
                                  {dept.totalAmount?.toLocaleString()}
                                </div>
                                <div className="text-sm text-gray-600">
                                  ~{cSymbol}
                                  {dept.perPerson?.toLocaleString()}/person
                                </div>
                              </div>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-orange-600 h-2 rounded-full"
                                style={{
                                  width: `${
                                    (dept.totalAmount /
                                      projectData.hrAllocation.totalHR) *
                                    100
                                  }%`,
                                }}
                              ></div>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          <TabsContent value="details" className="space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-gray-600" />
                  Transaction Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">
                      Basic Information
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Transaction ID</span>
                        <span className="font-medium">{transaction.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Payment Method</span>
                        <span className="font-medium">
                          {transaction.paymentMethod || "Not specified"}
                        </span>
                      </div>
                      
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">Timestamps</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Created</span>
                        <span className="font-medium">
                          {transaction.createdAt
                            ? format(new Date(transaction.createdAt), "PPp")
                            : "-"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Last Updated</span>
                        <span className="font-medium">
                          {transaction.updatedAt
                            ? format(new Date(transaction.updatedAt), "PPp")
                            : "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  // Rest of the component remains the same...
  return (
    <div className="rounded-md border">
      {/* Section-specific date filter UI */}
      <div className="flex items-center gap-2 p-4 border-b bg-muted/30">
        <span className="font-medium">Filter by date:</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              {dateRange?.from ? format(dateRange.from, "MMM d, yyyy") : "From"}
              {dateRange?.to ? ` - ${format(dateRange.to, "MMM d, yyyy")}` : ""}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <CalendarComponent
              mode="range"
              selected={dateRange}
              onSelect={setDateRange}
              numberOfMonths={2}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setDateRange({ from: undefined, to: undefined })}
        >
          Clear
        </Button>
        <div className="ml-auto text-sm text-muted-foreground">
          {filteredIncomes.length} records found
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-3 text-left font-medium">Date</th>
              <th className="p-3 text-left font-medium">Project</th>
              <th className="p-3 text-left font-medium">Client</th>
              <th className="p-3 text-left font-medium">Amount</th>
              <th className="p-3 text-left font-medium">Category</th>
              <th className="p-3 text-left font-medium">Status</th>
              <th className="p-3 text-left font-medium">Payment Method</th>
              <th className="p-3 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedIncomes.map((income: Transaction) => {
              const { projectName, clientName } = getProjectData(income);

              return (
                <tr
                  key={income.id}
                  className="border-b hover:bg-muted/30 transition-colors"
                >
                  <td className="p-3">
                    <div className="text-sm font-medium">
                      {income.date
                        ? format(new Date(income.date), "yyyy-MM-dd")
                        : ""}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2 max-w-[200px]">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate" title={projectName}>
                        {projectName}
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2 max-w-[150px]">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate" title={clientName}>
                        {clientName}
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-green-700">
                        {cSymbol}
                        {typeof income.amount !== "undefined"
                          ? income.amount.toLocaleString()
                          : "0"}
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    <Badge variant="outline" className="capitalize">
                      {income.category || "Project Income"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    {getStatusBadge(income.status || "active")}
                  </td>
                  <td className="p-3">
                    <div className="text-sm text-muted-foreground">
                      {income.paymentMethod || "-"}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex space-x-1">
                      <RequirePermission permission="view_accounts">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedTransaction(income);
                            setShowDetails(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </RequirePermission>
                      <RequirePermission permission="edit_accounts">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(income)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </RequirePermission>
                      <RequirePermission permission="delete_accounts">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedTransaction(income);
                            setShowDeleteConfirm(true);
                          }}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </RequirePermission>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {paginatedIncomes.length === 0 && (
        <div className="w-full py-12 text-center">
          <div className="text-muted-foreground">No income records found</div>
        </div>
      )}

      {/* Pagination Controls */}
      {paginatedIncomes.length > 0 && (
        <div className="flex items-center justify-between p-4 border-t bg-muted/50">
          <span className="text-sm text-muted-foreground">
            Showing {(page - 1) * pageSize + 1} to{" "}
            {Math.min(page * pageSize, filteredIncomes.length)} of{" "}
            {filteredIncomes.length} entries
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || totalPages === 0}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Enhanced Income Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Eye className="h-5 w-5" />
              Project Income Details
            </DialogTitle>
          </DialogHeader>
          {selectedTransaction && (
            <TransactionDetails transaction={selectedTransaction} />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Confirmation</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this income record? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedTransaction && (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
                <div className="p-2 bg-red-100 rounded">
                  <Trash className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <div className="font-semibold">
                    {selectedTransaction.description}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {selectedTransaction.date
                      ? format(new Date(selectedTransaction.date), "PPP")
                      : ""}{" "}
                    •{cSymbol} {selectedTransaction.amount?.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(false)}
            >
              Cancel
            </Button>
            <RequirePermission permission="delete_accounts">
              <Button
                variant="destructive"
                disabled={deleteLoading}
                onClick={async () => {
                  if (selectedTransaction) {
                    await onDelete(selectedTransaction);
                    setShowDeleteConfirm(false);
                  }
                }}
              >
                {deleteLoading ? "Deleting..." : "Delete Income"}
              </Button>
            </RequirePermission>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
