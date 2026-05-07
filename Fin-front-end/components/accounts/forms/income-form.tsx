"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import {
  CalendarIcon,
  Plus,
  Users,
  AlertTriangle,
  CheckCircle,
  Building,
  User,
  Percent,
  Calculator,
  Settings,
  Eye,
  EyeOff,
} from "lucide-react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { RequirePermission } from "@/components/RequirePermission";
import {
  getCategories,
  createCategory,
  getPaymentMethods,
  createPaymentMethod,
  createIncome,
  updateIncome,
} from "@/lib/accounts";
import { useUser } from "@/contexts/user-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

// Enhanced project data parsing function with robust error handling
const parseProjectDataFromNotes = (notes: string) => {
  if (!notes) return null;

  try {
    const projectDataMatch = notes.match(
      /Project Data:\s*(\{[\s\S]*?\})(?:\n|$)/
    );
    if (projectDataMatch && projectDataMatch[1]) {
      let jsonString = projectDataMatch[1].trim();

      // First, try to complete the JSON if it's truncated
      const openBraces = (jsonString.match(/{/g) || []).length;
      const closeBraces = (jsonString.match(/}/g) || []).length;

      // If we have more opening braces than closing, add missing closing braces
      if (openBraces > closeBraces) {
        const missingBraces = openBraces - closeBraces;
        jsonString += "}".repeat(missingBraces);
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
        .replace(/:\s*true\b/g, ": true")
        .replace(/:\s*false\b/g, ": false")
        .replace(/:\s*null\b/g, ": null")
        // Ensure proper array formatting
        .replace(/,(\s*])/g, "$1");

      // Try to parse the JSON with error recovery
      try {
        return JSON.parse(jsonString);
      } catch (parseError) {
        // Attempt JSON recovery by parsing incrementally
        return attemptJSONRecovery(jsonString);
      }
    }
  } catch (error) {
    // Fallback: Try to extract basic project info without full JSON parsing
    return extractBasicProjectInfo(notes);
  }
  return null;
};

// Helper function to attempt JSON recovery
const attemptJSONRecovery = (jsonString: string) => {
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    // Strategy 1: Try to complete truncated objects
    let recoveredString = jsonString;

    // Ensure the string ends properly
    if (!recoveredString.endsWith("}")) {
      const openCount = (recoveredString.match(/{/g) || []).length;
      const closeCount = (recoveredString.match(/}/g) || []).length;
      const missingCloses = openCount - closeCount;

      if (missingCloses > 0) {
        recoveredString += "}".repeat(missingCloses);
      }
    }

    // Strategy 2: Remove any incomplete trailing objects/arrays
    recoveredString = recoveredString.replace(/,[^,}]*$/, "");

    // Strategy 3: Ensure all opened brackets are closed
    const stack = [];
    let result = "";

    for (let i = 0; i < recoveredString.length; i++) {
      const char = recoveredString[i];
      result += char;

      if (char === "{" || char === "[") {
        stack.push(char);
      } else if (char === "}" || char === "]") {
        if (stack.length > 0) {
          stack.pop();
        }
      }
    }

    // Add missing closing brackets
    while (stack.length > 0) {
      const openChar = stack.pop();
      result += openChar === "{" ? "}" : "]";
    }

    try {
      return JSON.parse(result);
    } catch (recoveryError) {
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
    const projectManagerMatch = jsonString.match(
      /"projectManager"\s*:\s*"([^"]*)"/
    );
    if (projectManagerMatch)
      fallbackData.projectManager = projectManagerMatch[1];

    // Extract team members (array) - more robust extraction
    const teamMembersMatch = jsonString.match(
      /"teamMembers"\s*:\s*(\[[^\]]*\])/
    );
    if (teamMembersMatch) {
      try {
        let arrayString = teamMembersMatch[1]
          .replace(/'/g, '"')
          .replace(/(\w+)(?=\s*[,}\]])/g, '"$1"');
        fallbackData.teamMembers = JSON.parse(arrayString);
      } catch (e) {
        const idMatches = teamMembersMatch[1].match(/"([^"]*)"/g);
        if (idMatches) {
          fallbackData.teamMembers = idMatches.map((item: string) =>
            item.replace(/"/g, "")
          );
        } else {
          const simpleMatches = teamMembersMatch[1].match(/\b\d+\b/g);
          if (simpleMatches) {
            fallbackData.teamMembers = simpleMatches;
          }
        }
      }
    }

    return Object.keys(fallbackData).length > 0 ? fallbackData : null;
  } catch (fallbackError) {
    return null;
  }
};

// Original fallback function (keep this as backup)
const extractBasicProjectInfo = (notes: string) => {
  const fallbackData: any = {};

  try {
    const projectNameMatch = notes.match(/"projectName":\s*"([^"]*)"/);
    if (projectNameMatch) fallbackData.projectName = projectNameMatch[1];

    const projectTypeMatch = notes.match(/"projectType":\s*"([^"]*)"/);
    if (projectTypeMatch) fallbackData.projectType = projectTypeMatch[1];

    const clientNameMatch = notes.match(/"clientName":\s*"([^"]*)"/);
    if (clientNameMatch) fallbackData.clientName = clientNameMatch[1];

    const clientIdMatch = notes.match(/"clientId":\s*"([^"]*)"/);
    if (clientIdMatch) fallbackData.clientId = clientIdMatch[1];

    const departmentMatch = notes.match(/"department":\s*"([^"]*)"/);
    if (departmentMatch) fallbackData.department = departmentMatch[1];

    const teamMembersMatch = notes.match(/"teamMembers":\s*(\[[^\]]*\])/);
    if (teamMembersMatch) {
      try {
        fallbackData.teamMembers = JSON.parse(
          teamMembersMatch[1].replace(/'/g, '"')
        );
      } catch (e) {
        const simpleArrayMatch = teamMembersMatch[1].match(/"([^"]*)"/g);
        if (simpleArrayMatch) {
          fallbackData.teamMembers = simpleArrayMatch.map((item: string) =>
            item.replace(/"/g, "")
          );
        }
      }
    }

    return Object.keys(fallbackData).length > 0 ? fallbackData : null;
  } catch (fallbackError) {
    return null;
  }
};

interface IncomeFormProps {
  onSubmit: () => void;
  initialData?: any;
  onCancel?: () => void;
}

interface Category {
  id: string;
  name: string;
}

interface PaymentMethod {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
}

interface Client {
  id: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  address?: string;
}

interface ProjectType {
  value: string;
  label: string;
  department: string;
  category:
    | "design"
    | "marketing"
    | "development"
    | "collaborative"
    | "training";
  allowedRoles: string[];
  hrDistribution: {
    design?: number;
    marketing?: number;
    development?: number;
    manager?: number;
    training?: number;
  };
}

interface DistributionItem {
  amount: number;
  percentage: number;
  editable: boolean;
  max?: number;
  min?: number;
}

interface Distribution {
  operationalCost: DistributionItem;
  hrCost: DistributionItem;
  profit: DistributionItem;
  salesCommission: DistributionItem;
  marketingBudget: DistributionItem;
  contingencyFund: DistributionItem;
}

interface HRAllocation {
  totalHR: number;
  distribution: {
    design?: number;
    marketing?: number;
    development?: number;
    manager?: number;
    training?: number;
  };
  individualAllocations: Array<{
    employeeId: string;
    employeeName: string;
    role: string;
    department: string;
    allocatedAmount: number;
    percentageOfHR: number;
    shareType: "design" | "marketing" | "development" | "manager" | "training";
  }>;
  departmentBreakdown: Array<{
    department: string;
    totalAmount: number;
    perPerson: number;
    employeeCount: number;
    roles: string[];
  }>;
}

interface TrainerAllocation {
  totalAmount: number;
  individualAllocations: Array<{
    employeeId: string;
    employeeName: string;
    role: string;
    department: string;
    allocatedAmount: number;
    percentageOfTotal: number;
  }>;
  departmentBreakdown: Array<{
    department: string;
    totalAmount: number;
    perPerson: number;
    employeeCount: number;
    roles: string[];
  }>;
}

export function IncomeForm({
  onSubmit,
  initialData,
  onCancel,
}: IncomeFormProps) {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState("project");
  const [date, setDate] = useState<Date>(new Date());
  const [projectName, setProjectName] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientId, setClientId] = useState("");
  const [projectType, setProjectType] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [categoryInput, setCategoryInput] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentInput, setPaymentInput] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  // Dynamic state
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [teamMembers, setTeamMembers] = useState<Employee[]>([]);
  const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projectTypes, setProjectTypes] = useState<ProjectType[]>([]);
  const [selectedTeamMembers, setSelectedTeamMembers] = useState<string[]>([]);
  const [projectManager, setProjectManager] = useState("");
  const [autoDistribution, setAutoDistribution] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customDistribution, setCustomDistribution] = useState(false);
  const [showDistributionBreakdown, setShowDistributionBreakdown] =
    useState(false);
  const [distributionInputMode, setDistributionInputMode] = useState<
    "slider" | "numeric"
  >("slider");
  const [showHRAllocationDetails, setShowHRAllocationDetails] = useState(false);

  // Dialog states
  const [showClientDialog, setShowClientDialog] = useState(false);
  const [showProjectTypeDialog, setShowProjectTypeDialog] = useState(false);
  const [newClient, setNewClient] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    address: "",
  });
  const [newProjectType, setNewProjectType] = useState({
    label: "",
    department: "design",
    category: "design" as
      | "design"
      | "marketing"
      | "development"
      | "collaborative"
      | "training",
  });

  const initializedRef = useRef(false);

  // Distribution state with proper typing
  const [distribution, setDistribution] = useState<Distribution>({
    operationalCost: { amount: 0, percentage: 30, max: 30, editable: false },
    hrCost: { amount: 0, percentage: 40, min: 40, editable: false },
    profit: { amount: 0, percentage: 20, min: 20, editable: false },
    salesCommission: { amount: 0, percentage: 5, editable: true },
    marketingBudget: { amount: 0, percentage: 3, editable: true },
    contingencyFund: { amount: 0, percentage: 2, editable: true },
  });

  // Mock data - COMPLETE AND FUNCTIONAL DUMMY DATA
  const mockEmployees: Employee[] = [
    {
      id: "1",
      name: "John Designer",
      role: "Designer",
      department: "design",
      email: "john@company.com",
    },
    {
      id: "2",
      name: "Jane Designer",
      role: "Designer",
      department: "design",
      email: "jane@company.com",
    },
    {
      id: "3",
      name: "Mike Developer",
      role: "Developer",
      department: "development",
      email: "mike@company.com",
    },
    {
      id: "4",
      name: "Sarah Developer",
      role: "Developer",
      department: "development",
      email: "sarah@company.com",
    },
    {
      id: "5",
      name: "Tom Marketer",
      role: "Marketer",
      department: "marketing",
      email: "tom@company.com",
    },
    {
      id: "6",
      name: "Lisa Marketer",
      role: "Marketer",
      department: "marketing",
      email: "lisa@company.com",
    },
    {
      id: "7",
      name: "David Manager",
      role: "Project Manager",
      department: "development",
      email: "david@company.com",
    },
    {
      id: "8",
      name: "Emma Manager",
      role: "Team Lead",
      department: "design",
      email: "emma@company.com",
    },
    {
      id: "9",
      name: "Alex Trainer",
      role: "Design Trainer",
      department: "training",
      email: "alex@company.com",
    },
    {
      id: "10",
      name: "Sophia Trainer",
      role: "Marketing Trainer",
      department: "training",
      email: "sophia@company.com",
    },
    {
      id: "11",
      name: "Ryan Trainer",
      role: "Development Trainer",
      department: "training",
      email: "ryan@company.com",
    },
  ];

  const initialClients: Client[] = [
    {
      id: "1",
      name: "Acme Corp",
      company: "Acme Corporation",
      email: "contact@acme.com",
      phone: "+1-555-0101",
    },
    {
      id: "2",
      name: "Globex Inc",
      company: "Globex Industries",
      email: "info@globex.com",
      phone: "+1-555-0102",
    },
    {
      id: "3",
      name: "Stark Industries",
      company: "Stark Industries",
      email: "tony@stark.com",
      phone: "+1-555-0103",
    },
  ];

  // UPDATED PROJECT TYPES WITH TRAINING CATEGORY
  const initialProjectTypes: ProjectType[] = [
    {
      value: "logo-design",
      label: "Logo Design",
      department: "design",
      category: "design",
      allowedRoles: ["Designer", "Marketer"],
      hrDistribution: { design: 100 },
    },
    {
      value: "brand-identity",
      label: "Brand Identity",
      department: "design",
      category: "design",
      allowedRoles: ["Designer", "Marketer"],
      hrDistribution: { design: 100 },
    },
    {
      value: "social-media-campaign",
      label: "Social Media Campaign",
      department: "marketing",
      category: "collaborative",
      allowedRoles: ["Designer", "Marketer"],
      hrDistribution: { design: 50, marketing: 50 },
    },
    {
      value: "social-media-management",
      label: "Social Media Management",
      department: "marketing",
      category: "collaborative",
      allowedRoles: ["Designer", "Marketer"],
      hrDistribution: { design: 50, marketing: 50 },
    },
    {
      value: "seo-optimization",
      label: "SEO Optimization",
      department: "marketing",
      category: "marketing",
      allowedRoles: ["Marketer"],
      hrDistribution: { marketing: 100 },
    },
    {
      value: "web-development",
      label: "Web Development",
      department: "development",
      category: "development",
      allowedRoles: ["Developer", "Designer", "Project Manager", "Team Lead"],
      hrDistribution: { development: 80, manager: 17, design: 3 },
    },
    {
      value: "mobile-app",
      label: "Mobile App Development",
      department: "development",
      category: "development",
      allowedRoles: ["Developer", "Designer", "Project Manager", "Team Lead"],
      hrDistribution: { development: 80, manager: 17, design: 3 },
    },
    {
      value: "software-development",
      label: "Software Development",
      department: "development",
      category: "development",
      allowedRoles: ["Developer", "Designer", "Project Manager", "Team Lead"],
      hrDistribution: { development: 80, manager: 17, design: 3 },
    },
    // NEW TRAINING PROJECT TYPES
    {
      value: "design-course",
      label: "Design Course",
      department: "training",
      category: "training",
      allowedRoles: ["Design Trainer"],
      hrDistribution: { training: 100 },
    },
    {
      value: "marketing-course",
      label: "Marketing Course",
      department: "training",
      category: "training",
      allowedRoles: ["Marketing Trainer"],
      hrDistribution: { training: 100 },
    },
    {
      value: "development-course",
      label: "Development Course",
      department: "training",
      category: "training",
      allowedRoles: ["Development Trainer"],
      hrDistribution: { training: 100 },
    },
  ];

  // Enhanced categories data
  const enhancedCategories: Category[] = [
    { id: "1", name: "Development" },
    { id: "2", name: "Design" },
    { id: "3", name: "Marketing" },
    { id: "4", name: "Training" },
    { id: "5", name: "Consulting" },
    { id: "6", name: "Software Development" },
    { id: "7", name: "Web Development" },
    { id: "8", name: "Mobile App Development" },
    { id: "9", name: "Brand Identity" },
    { id: "10", name: "Social Media Management" },
  ];

  // Enhanced payment methods data
  const enhancedPaymentMethods: PaymentMethod[] = [
    { id: "1", name: "Bank Transfer" },
    { id: "2", name: "Credit Card" },
    { id: "3", name: "Debit Card" },
    { id: "4", name: "Cash" },
    { id: "5", name: "Cheque" },
    { id: "6", name: "Digital Wallet" },
    { id: "7", name: "UPI Payment" },
    { id: "8", name: "Net Banking" },
  ];

  useEffect(() => {
    const loadDynamicData = async () => {
      try {
        // Set all data directly from dummy data
        setClients(initialClients);
        setProjectTypes(initialProjectTypes);
        setAllEmployees(mockEmployees);

        // Use enhanced categories and payment methods
        setCategories(enhancedCategories);
        setPaymentMethods(enhancedPaymentMethods);

      } catch (error) {
        console.error("Error loading dynamic data:", error);
        // Set fallback data directly
        setClients(initialClients);
        setProjectTypes(initialProjectTypes);
        setAllEmployees(mockEmployees);
        setCategories(enhancedCategories);
        setPaymentMethods(enhancedPaymentMethods);
      }
    };

    loadDynamicData();
  }, []);

  // FIXED: Enhanced useEffect for initial data loading with project types dependency
  useEffect(() => {
    if (initialData && !initializedRef.current && projectTypes.length > 0) {
      initializedRef.current = true;

      // Parse project data
      const projectData = parseProjectDataFromNotes(initialData.notes || "");

      // Extract critical data
      const extractedProjectType =
        projectData?.projectType || initialData.projectType || "";
      const teamArray = Array.isArray(
        projectData?.teamMembers || initialData.teamMembers
      )
        ? projectData?.teamMembers || initialData.teamMembers
        : [];

      // Set ALL states in one go
      setDate(initialData.date ? new Date(initialData.date) : new Date());
      setAmount(initialData.amount ? String(initialData.amount) : "");
      setDescription(initialData.description || "");
      setNotes(initialData.notes || "");
      setCategory(initialData.category || "");
      setPaymentMethod(initialData.paymentMethod || "");
      setProjectName(projectData?.projectName || initialData.projectName || "");
      setClientName(projectData?.clientName || initialData.clientName || "");
      setClientId(projectData?.clientId || initialData.clientId || "");
      setSelectedDepartment(
        projectData?.department || initialData.department || ""
      );
      setProjectManager(
        projectData?.projectManager || initialData.projectManager || ""
      );
      setSelectedTeamMembers(teamArray);

      // SET PROJECT TYPE LAST - this will trigger team filtering
      setTimeout(() => {
        setProjectType(extractedProjectType);
      }, 100);
    }
  }, [initialData, projectTypes]);

  // Calculate distribution amounts based on current percentages and project amount
  const calculateDistributionAmounts = useCallback(
    (projectAmount: number, dist: Distribution) => {
      const calculatedDistribution = {
        operationalCost: {
          ...dist.operationalCost,
          amount: projectAmount * (dist.operationalCost.percentage / 100),
        },
        hrCost: {
          ...dist.hrCost,
          amount: projectAmount * (dist.hrCost.percentage / 100),
        },
        profit: {
          ...dist.profit,
          amount: projectAmount * (dist.profit.percentage / 100),
        },
        salesCommission: {
          ...dist.salesCommission,
          amount: projectAmount * (dist.salesCommission.percentage / 100),
        },
        marketingBudget: {
          ...dist.marketingBudget,
          amount: projectAmount * (dist.marketingBudget.percentage / 100),
        },
        contingencyFund: {
          ...dist.contingencyFund,
          amount: projectAmount * (dist.contingencyFund.percentage / 100),
        },
      };

      return calculatedDistribution;
    },
    []
  );

  // Update distribution when amount changes (only when autoDistribution is enabled)
  useEffect(() => {
    if (amount && autoDistribution && !customDistribution) {
      const projectAmount = parseFloat(amount);
      if (!isNaN(projectAmount)) {
        const updatedDistribution = calculateDistributionAmounts(
          projectAmount,
          distribution
        );
        setDistribution(updatedDistribution);
      }
    }
  }, [
    amount,
    autoDistribution,
    customDistribution,
    calculateDistributionAmounts,
  ]);

  // Team filtering effect
  useEffect(() => {
    if (!projectType) {
      return;
    }

    const selectedProject = projectTypes.find((p) => p.value === projectType);
    if (!selectedProject) {
      return;
    }

    if (selectedProject.allowedRoles) {
      setSelectedDepartment(selectedProject.department);

      // Filter employees based on allowed roles
      const allowedRoles = selectedProject.allowedRoles || [];
      const allowedEmployees = allEmployees.filter((emp) =>
        allowedRoles.includes(emp.role)
      );
      setTeamMembers(allowedEmployees);

      // Auto-select project manager for development projects
      if (selectedProject.category === "development" && !projectManager) {
        const manager = allowedEmployees.find(
          (emp) => emp.role === "Project Manager" || emp.role === "Team Lead"
        );
        if (manager) {
          setProjectManager(manager.id);
        }
      }
    }
  }, [projectType, projectTypes, allEmployees, projectManager]);

  const handlePercentageChange = (key: keyof Distribution, value: number[]) => {
    if (!customDistribution) return;

    const newPercentage = value[0];
    const updatedDistribution = {
      ...distribution,
      [key]: { ...distribution[key], percentage: newPercentage },
    };

    setDistribution(updatedDistribution);

    if (amount && autoDistribution) {
      const projectAmount = parseFloat(amount);
      if (!isNaN(projectAmount)) {
        const recalculatedDistribution = calculateDistributionAmounts(
          projectAmount,
          updatedDistribution
        );
        setDistribution(recalculatedDistribution);
      }
    }
  };

  const handleNumericPercentageChange = (
    key: keyof Distribution,
    value: string
  ) => {
    if (!customDistribution) return;

    const newPercentage = parseFloat(value) || 0;
    const updatedDistribution = {
      ...distribution,
      [key]: { ...distribution[key], percentage: newPercentage },
    };

    setDistribution(updatedDistribution);

    if (amount && autoDistribution) {
      const projectAmount = parseFloat(amount);
      if (!isNaN(projectAmount)) {
        const recalculatedDistribution = calculateDistributionAmounts(
          projectAmount,
          updatedDistribution
        );
        setDistribution(recalculatedDistribution);
      }
    }
  };

  const handleAmountChange = (value: string) => {
    setAmount(value);

    if (value && autoDistribution && !customDistribution) {
      const projectAmount = parseFloat(value);
      if (!isNaN(projectAmount)) {
        const updatedDistribution = calculateDistributionAmounts(
          projectAmount,
          distribution
        );
        setDistribution(updatedDistribution);
      }
    }
  };

  const handleProjectTypeChange = (type: string) => {
    setProjectType(type);
  };

  const handleTeamMemberToggle = (employeeId: string) => {
    setSelectedTeamMembers((prev) =>
      prev.includes(employeeId)
        ? prev.filter((id) => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const handleClientSelect = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    if (client) {
      setClientId(clientId);
      setClientName(client.name);
    }
  };

  const handleAddClient = () => {
    if (!newClient.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Client name is required",
        variant: "destructive",
      });
      return;
    }

    const newClientObj: Client = {
      id: Date.now().toString(),
      name: newClient.name,
      company: newClient.company,
      email: newClient.email,
      phone: newClient.phone,
      address: newClient.address,
    };

    const updatedClients = [...clients, newClientObj];
    setClients(updatedClients);

    setClientId(newClientObj.id);
    setClientName(newClientObj.name);
    setShowClientDialog(false);
    setNewClient({ name: "", company: "", email: "", phone: "", address: "" });

    toast({
      title: "Client Added",
      description: `${newClientObj.name} has been added successfully`,
    });
  };

  const handleAddProjectType = () => {
    if (!newProjectType.label.trim()) {
      toast({
        title: "Validation Error",
        description: "Project type name is required",
        variant: "destructive",
      });
      return;
    }

    const newProjectTypeObj: ProjectType = {
      value: newProjectType.label.toLowerCase().replace(/\s+/g, "-"),
      label: newProjectType.label,
      department: newProjectType.department,
      category: newProjectType.category,
      allowedRoles: getAllowedRolesForCategory(newProjectType.category),
      hrDistribution: getHRDistributionForCategory(newProjectType.category),
    };

    const updatedProjectTypes = [...projectTypes, newProjectTypeObj];
    setProjectTypes(updatedProjectTypes);

    setProjectType(newProjectTypeObj.value);
    setSelectedDepartment(newProjectTypeObj.department);
    setShowProjectTypeDialog(false);
    setNewProjectType({ label: "", department: "design", category: "design" });

    toast({
      title: "Project Type Added",
      description: `${newProjectTypeObj.label} has been added successfully`,
    });
  };

  const getAllowedRolesForCategory = (category: string): string[] => {
    switch (category) {
      case "design":
        return ["Designer", "Marketer"];
      case "marketing":
        return ["Marketer"];
      case "development":
        return ["Developer", "Designer", "Project Manager", "Team Lead"];
      case "collaborative":
        return ["Designer", "Marketer"];
      case "training":
        return ["Design Trainer", "Marketing Trainer", "Development Trainer"];
      default:
        return [];
    }
  };

  const getHRDistributionForCategory = (category: string) => {
    switch (category) {
      case "design":
        return { design: 100 };
      case "marketing":
        return { marketing: 100 };
      case "development":
        return { development: 80, manager: 17, design: 3 };
      case "collaborative":
        return { design: 50, marketing: 50 };
      case "training":
        return { training: 100 };
      default:
        return {};
    }
  };

  const resetForm = () => {
    setDate(new Date());
    setAmount("");
    setCategory("");
    setPaymentMethod("");
    setDescription("");
    setNotes("");
    setProjectName("");
    setClientName("");
    setClientId("");
    setProjectType("");
    setSelectedDepartment("");
    setSelectedTeamMembers([]);
    setProjectManager("");
    setActiveTab("project");
    setCustomDistribution(false);
    setDistribution({
      operationalCost: { amount: 0, percentage: 30, max: 30, editable: false },
      hrCost: { amount: 0, percentage: 40, min: 40, editable: false },
      profit: { amount: 0, percentage: 20, min: 20, editable: false },
      salesCommission: { amount: 0, percentage: 5, editable: true },
      marketingBudget: { amount: 0, percentage: 3, editable: true },
      contingencyFund: { amount: 0, percentage: 2, editable: true },
    });
  };

  const getDistributionValidation = () => {
    const totalDistributed = Object.values(distribution).reduce(
      (sum, item) => sum + item.amount,
      0
    );
    const projectAmount = parseFloat(amount) || 0;
    const difference = projectAmount - totalDistributed;

    const operationalExceeded =
      distribution.operationalCost.percentage >
      (distribution.operationalCost.max || 30);
    const hrBelowMin =
      distribution.hrCost.percentage < (distribution.hrCost.min || 40);
    const profitBelowMin =
      distribution.profit.percentage < (distribution.profit.min || 20);
    const totalPercentage = Object.values(distribution).reduce(
      (sum, item) => sum + item.percentage,
      0
    );

    return {
      isValid:
        !operationalExceeded &&
        !hrBelowMin &&
        !profitBelowMin &&
        Math.abs(difference) < 0.01 &&
        Math.abs(totalPercentage - 100) < 1,
      operationalExceeded,
      hrBelowMin,
      profitBelowMin,
      totalDistributed,
      difference,
      totalPercentage,
    };
  };

  // Trainer Allocation - Full project amount divided equally among trainers
  const calculateTrainerAllocation = (): TrainerAllocation | null => {
    if (!projectType || !amount || selectedTeamMembers.length === 0)
      return null;

    const selectedProject = projectTypes.find((p) => p.value === projectType);
    if (!selectedProject || selectedProject.category !== "training")
      return null;

    const projectAmount = parseFloat(amount);
    if (isNaN(projectAmount)) return null;

    const selectedTrainers = teamMembers.filter(
      (emp) =>
        selectedTeamMembers.includes(emp.id) &&
        (emp.role === "Design Trainer" ||
          emp.role === "Marketing Trainer" ||
          emp.role === "Development Trainer")
    );

    if (selectedTrainers.length === 0) return null;

    const perTrainer = projectAmount / selectedTrainers.length;

    const allocation: TrainerAllocation = {
      totalAmount: projectAmount,
      individualAllocations: [],
      departmentBreakdown: [],
    };

    // Group trainers by their specialty
    const trainersBySpecialty = selectedTrainers.reduce((acc, trainer) => {
      const specialty = trainer.role.replace(" Trainer", "").toLowerCase();
      if (!acc[specialty]) {
        acc[specialty] = [];
      }
      acc[specialty].push(trainer);
      return acc;
    }, {} as Record<string, Employee[]>);

    // Create individual allocations
    selectedTrainers.forEach((trainer) => {
      allocation.individualAllocations.push({
        employeeId: trainer.id,
        employeeName: trainer.name,
        role: trainer.role,
        department: trainer.department,
        allocatedAmount: perTrainer,
        percentageOfTotal: (perTrainer / projectAmount) * 100,
      });
    });

    // Create department breakdown by specialty
    Object.entries(trainersBySpecialty).forEach(
      ([specialty, specialtyTrainers]) => {
        const specialtyTotal = perTrainer * specialtyTrainers.length;
        allocation.departmentBreakdown.push({
          department: `${specialty} training`,
          totalAmount: specialtyTotal,
          perPerson: perTrainer,
          employeeCount: specialtyTrainers.length,
          roles: [...new Set(specialtyTrainers.map((trainer) => trainer.role))],
        });
      }
    );

    return allocation;
  };

  // Intelligent HR Allocation with training logic
  const calculateHRAllocation = (): HRAllocation | null => {
    if (
      !projectType ||
      !distribution.hrCost.amount ||
      selectedTeamMembers.length === 0
    )
      return null;

    const selectedProject = projectTypes.find((p) => p.value === projectType);
    if (!selectedProject?.hrDistribution) return null;

    // For training projects, HR allocation is not applicable
    if (selectedProject.category === "training") return null;

    const hrAmount = distribution.hrCost.amount;
    const selectedEmployees = teamMembers.filter((emp) =>
      selectedTeamMembers.includes(emp.id)
    );

    const allocation: HRAllocation = {
      totalHR: hrAmount,
      distribution: { ...selectedProject.hrDistribution },
      individualAllocations: [],
      departmentBreakdown: [],
    };

    // Group selected employees by role type
    const developers = selectedEmployees.filter(
      (emp) => emp.role === "Developer"
    );
    const managers = selectedEmployees.filter(
      (emp) => emp.role === "Project Manager" || emp.role === "Team Lead"
    );
    const designers = selectedEmployees.filter(
      (emp) => emp.role === "Designer"
    );
    const marketers = selectedEmployees.filter(
      (emp) => emp.role === "Marketer"
    );

    if (selectedProject.category === "development") {
      // DEVELOPMENT LOGIC: 80% developers, 17% managers, 3% designers
      const devAmount = hrAmount * 0.8;
      const managerAmount = hrAmount * 0.17;
      const designAmount = hrAmount * 0.03;

      // Allocate to developers
      if (developers.length > 0) {
        const perDeveloper = devAmount / developers.length;
        developers.forEach((dev) => {
          allocation.individualAllocations.push({
            employeeId: dev.id,
            employeeName: dev.name,
            role: dev.role,
            department: dev.department,
            allocatedAmount: perDeveloper,
            percentageOfHR: (perDeveloper / hrAmount) * 100,
            shareType: "development",
          });
        });
        allocation.departmentBreakdown.push({
          department: "development",
          totalAmount: devAmount,
          perPerson: perDeveloper,
          employeeCount: developers.length,
          roles: ["Developer"],
        });
      }

      // Allocate to managers
      if (managers.length > 0) {
        const perManager = managerAmount / managers.length;
        managers.forEach((manager) => {
          allocation.individualAllocations.push({
            employeeId: manager.id,
            employeeName: manager.name,
            role: manager.role,
            department: manager.department,
            allocatedAmount: perManager,
            percentageOfHR: (perManager / hrAmount) * 100,
            shareType: "manager",
          });
        });
        allocation.departmentBreakdown.push({
          department: "management",
          totalAmount: managerAmount,
          perPerson: perManager,
          employeeCount: managers.length,
          roles: ["Project Manager", "Team Lead"],
        });
      }

      // Allocate to designers
      if (designers.length > 0) {
        const perDesigner = designAmount / designers.length;
        designers.forEach((designer) => {
          allocation.individualAllocations.push({
            employeeId: designer.id,
            employeeName: designer.name,
            role: designer.role,
            department: designer.department,
            allocatedAmount: perDesigner,
            percentageOfHR: (perDesigner / hrAmount) * 100,
            shareType: "design",
          });
        });
        allocation.departmentBreakdown.push({
          department: "design",
          totalAmount: designAmount,
          perPerson: perDesigner,
          employeeCount: designers.length,
          roles: ["Designer"],
        });
      }
    } else if (selectedProject.category === "design") {
      // DESIGN LOGIC: Equal distribution among all selected team members
      const totalSelected = selectedEmployees.length;
      if (totalSelected > 0) {
        const perPerson = hrAmount / totalSelected;

        // Group by department for breakdown
        const employeesByDept = selectedEmployees.reduce((acc, emp) => {
          if (!acc[emp.department]) {
            acc[emp.department] = [];
          }
          acc[emp.department].push(emp);
          return acc;
        }, {} as Record<string, Employee[]>);

        // Create individual allocations
        selectedEmployees.forEach((employee) => {
          allocation.individualAllocations.push({
            employeeId: employee.id,
            employeeName: employee.name,
            role: employee.role,
            department: employee.department,
            allocatedAmount: perPerson,
            percentageOfHR: (perPerson / hrAmount) * 100,
            shareType: employee.department as
              | "design"
              | "marketing"
              | "development"
              | "manager"
              | "training",
          });
        });

        // Create department breakdown
        Object.entries(employeesByDept).forEach(([dept, deptEmployees]) => {
          const deptTotal = perPerson * deptEmployees.length;
          allocation.departmentBreakdown.push({
            department: dept,
            totalAmount: deptTotal,
            perPerson: perPerson,
            employeeCount: deptEmployees.length,
            roles: [...new Set(deptEmployees.map((emp) => emp.role))],
          });
        });

        // Update distribution to reflect actual allocation
        allocation.distribution = {};
        Object.entries(employeesByDept).forEach(([dept, deptEmployees]) => {
          allocation.distribution[
            dept as keyof typeof allocation.distribution
          ] = (deptEmployees.length / totalSelected) * 100;
        });
      }
    } else {
      // Original logic for other project types
      const employeesByDept = selectedEmployees.reduce((acc, emp) => {
        if (!acc[emp.department]) {
          acc[emp.department] = [];
        }
        acc[emp.department].push(emp);
        return acc;
      }, {} as Record<string, Employee[]>);

      let totalAllocatedPercentage = 0;
      let totalAllocatedAmount = 0;

      Object.entries(selectedProject.hrDistribution).forEach(
        ([dept, plannedPercentage]) => {
          const deptEmployees = employeesByDept[dept] || [];

          if (deptEmployees.length > 0) {
            const deptAmount = hrAmount * (plannedPercentage / 100);
            const perPerson =
              deptEmployees.length > 0 ? deptAmount / deptEmployees.length : 0;

            totalAllocatedPercentage += plannedPercentage;
            totalAllocatedAmount += deptAmount;

            allocation.departmentBreakdown.push({
              department: dept,
              totalAmount: deptAmount,
              perPerson,
              employeeCount: deptEmployees.length,
              roles: [...new Set(deptEmployees.map((emp) => emp.role))],
            });

            deptEmployees.forEach((employee) => {
              allocation.individualAllocations.push({
                employeeId: employee.id,
                employeeName: employee.name,
                role: employee.role,
                department: employee.department,
                allocatedAmount: perPerson,
                percentageOfHR: (perPerson / hrAmount) * 100,
                shareType: dept as
                  | "design"
                  | "marketing"
                  | "development"
                  | "manager"
                  | "training",
              });
            });
          } else {
            allocation.departmentBreakdown.push({
              department: dept,
              totalAmount: 0,
              perPerson: 0,
              employeeCount: 0,
              roles: [],
            });
          }
        }
      );

      // Redistribute unallocated amount
      if (totalAllocatedAmount < hrAmount && selectedEmployees.length > 0) {
        const remainingAmount = hrAmount - totalAllocatedAmount;
        const perPersonRemaining = remainingAmount / selectedEmployees.length;

        allocation.individualAllocations.forEach((allocationItem) => {
          allocationItem.allocatedAmount += perPersonRemaining;
          allocationItem.percentageOfHR =
            (allocationItem.allocatedAmount / hrAmount) * 100;
        });

        allocation.departmentBreakdown.forEach((dept) => {
          const deptEmployees = employeesByDept[dept.department] || [];
          if (deptEmployees.length > 0) {
            dept.totalAmount += perPersonRemaining * deptEmployees.length;
            dept.perPerson = dept.totalAmount / deptEmployees.length;
          }
        });
      }
    }

    return allocation;
  };

  const getHRDistributionInfo = (selectedProject?: ProjectType) => {
    if (!selectedProject?.hrDistribution)
      return "HR Distribution: Not specified";

    const distribution = selectedProject.hrDistribution;
    const parts: string[] = [];

    if (distribution.design) parts.push(`Design: ${distribution.design}%`);
    if (distribution.marketing)
      parts.push(`Marketing: ${distribution.marketing}%`);
    if (distribution.development)
      parts.push(`Development: ${distribution.development}%`);
    if (distribution.manager) parts.push(`Manager: ${distribution.manager}%`);
    if (distribution.training)
      parts.push(`Training: ${distribution.training}%`);

    return parts.length > 0
      ? `HR Distribution: ${parts.join(", ")}`
      : "HR Distribution: Not specified";
  };

  const getAllowedRolesInfo = (selectedProject?: ProjectType) => {
    if (!selectedProject?.allowedRoles) return "Allowed Roles: Not specified";
    return `Allowed Roles: ${selectedProject.allowedRoles.join(", ")}`;
  };

  // Get actual distribution info based on selected team members
  const getActualDistributionInfo = (
    hrAllocation: HRAllocation | null,
    trainerAllocation: TrainerAllocation | null
  ) => {
    if (trainerAllocation) {
      const parts: string[] = [];
      trainerAllocation.departmentBreakdown.forEach((dept) => {
        const percentage =
          (dept.totalAmount / trainerAllocation.totalAmount) * 100;
        if (percentage > 0) {
          parts.push(`${dept.department}: ${percentage.toFixed(1)}%`);
        }
      });
      return parts.length > 0
        ? `Trainer Distribution: ${parts.join(", ")}`
        : "Trainer Distribution: Not applicable";
    }

    if (!hrAllocation) return "Actual Distribution: Not calculated";

    const parts: string[] = [];

    // Calculate actual distribution based on individual allocations
    const departmentTotals: Record<string, number> = {};
    hrAllocation.individualAllocations.forEach((allocation) => {
      if (!departmentTotals[allocation.department]) {
        departmentTotals[allocation.department] = 0;
      }
      departmentTotals[allocation.department] += allocation.allocatedAmount;
    });

    Object.entries(departmentTotals).forEach(([dept, amount]) => {
      const percentage = (amount / hrAllocation.totalHR) * 100;
      if (percentage > 0) {
        parts.push(
          `${
            dept.charAt(0).toUpperCase() + dept.slice(1)
          }: ${percentage.toFixed(1)}%`
        );
      }
    });

    return parts.length > 0
      ? `Actual Distribution: ${parts.join(", ")}`
      : "Actual Distribution: Not applicable";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = getDistributionValidation();
    const selectedProject = projectTypes.find((p) => p.value === projectType);

    // For training projects, skip distribution validation
    if (selectedProject?.category !== "training" && !validation.isValid) {
      toast({
        title: "Distribution Error",
        description: "Please fix distribution issues before submitting.",
        variant: "destructive",
      });
      return;
    }

    if (
      !projectName ||
      !clientName ||
      !projectType ||
      !selectedTeamMembers.length
    ) {
      toast({
        title: "Missing Information",
        description:
          "Please fill all required project fields and assign team members.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const hrAllocation = calculateHRAllocation();
      const trainerAllocation = calculateTrainerAllocation();

      const incomeData = {
        date: date.toISOString(),
        amount: Number(amount),
        category: category || "Project Income",
        paymentMethod,
        description: `${projectName} - ${clientName}`,
        notes,
        createdBy: user?.id,
        // Project fields
        projectName,
        clientName,
        clientId,
        projectType,
        department: selectedDepartment,
        teamMembers: selectedTeamMembers,
        projectManager,
        // Distribution data
        distribution:
          selectedProject?.category === "training" ? null : distribution,
        hrAllocation,
        trainerAllocation,
        status: "active",
      };

      let result;
      if (initialData && initialData.id) {
        result = await updateIncome(Number(initialData.id), incomeData);
        toast({
          title: "Project updated",
          description: "The project income has been successfully updated.",
        });
      } else {
        result = await createIncome(incomeData);
        toast({
          title: "Project added",
          description: "The project income has been successfully recorded.",
        });
      }
      resetForm();
      onSubmit();
    } catch (err) {
      toast({
        title: "Error",
        description: initialData
          ? "Failed to update project."
          : "Failed to add project.",
        variant: "destructive",
      });
      console.error("IncomeForm: error", err);
    } finally {
      setLoading(false);
    }
  };

  const validation = getDistributionValidation();
  const hrAllocation = calculateHRAllocation();
  const trainerAllocation = calculateTrainerAllocation();
  const selectedProject = projectTypes.find((p) => p.value === projectType);

  return (
    <TooltipProvider>
      <form onSubmit={handleSubmit} className="space-y-6 pt-4">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="project" className="flex items-center gap-2">
              Project
            </TabsTrigger>
            <TabsTrigger value="team" className="flex items-center gap-2">
              Team
            </TabsTrigger>
            <TabsTrigger value="finance" className="flex items-center gap-2">
              Finance
            </TabsTrigger>
          </TabsList>

          {/* Project Tab */}
          <TabsContent value="project" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Project Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="projectName"
                      className="flex items-center gap-2"
                    >
                      Project Name *
                      <Tooltip>
                        <TooltipTrigger type="button">
                          <AlertTriangle className="h-3 w-3 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Enter a descriptive project name</p>
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    <Input
                      id="projectName"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="e.g., Company Website Redesign"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="client">Client *</Label>
                    <Select value={clientId} onValueChange={handleClientSelect}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            <div className="flex items-center gap-2">
                              <span>{client.name}</span>
                              {client.company && (
                                <Badge variant="outline" className="text-xs">
                                  {client.company}
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                        <div className="p-2 border-t">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={() => setShowClientDialog(true)}
                          >
                            Add New Client
                          </Button>
                        </div>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="projectType">Project Type *</Label>
                    <Select
                      value={projectType}
                      onValueChange={handleProjectTypeChange}
                      disabled={projectTypes.length === 0}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            projectTypes.length === 0
                              ? "Loading project types..."
                              : "Select project type"
                          }
                        >
                          {projectType && projectTypes.length > 0 ? (
                            <div className="flex items-center gap-2">
                              <span>
                                {projectTypes.find(
                                  (pt) => pt.value === projectType
                                )?.label || projectType}
                              </span>
                              {initialData && (
                                <Badge variant="outline" className="text-xs">
                                  From Saved Data
                                </Badge>
                              )}
                            </div>
                          ) : projectTypes.length === 0 ? (
                            "Loading..."
                          ) : (
                            "Select project type"
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {projectTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <div className="flex items-center gap-2">
                              <span>{type.label}</span>
                              <Badge
                                variant="secondary"
                                className="text-xs capitalize"
                              >
                                {type.department}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                        <div className="p-2 border-t">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={() => setShowProjectTypeDialog(true)}
                          >
                            Add New Project Type
                          </Button>
                        </div>
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-muted-foreground">
                      {projectType && projectTypes.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <span>Current value:</span>
                          <Badge variant="default" className="text-xs">
                            {projectTypes.find((pt) => pt.value === projectType)
                              ?.label || projectType}
                          </Badge>
                        </div>
                      ) : projectTypes.length === 0 ? (
                        "Loading project types..."
                      ) : (
                        "No project type selected"
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount" className="flex items-center gap-2">
                      Project Value (Rs) *
                      <Tooltip>
                        <TooltipTrigger type="button">
                          <Calculator className="h-3 w-3 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Total project amount before distribution</p>
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min={0}
                      value={amount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                {selectedProject && (
                  <div className="p-3 border rounded bg-blue-50 dark:bg-blue-900/20">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {selectedProject.category}
                        </Badge>
                        <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          {getHRDistributionInfo(selectedProject)}
                        </span>
                      </div>
                      <div className="text-sm text-blue-600 dark:text-blue-400">
                        {getAllowedRolesInfo(selectedProject)}
                      </div>
                      {selectedProject.category === "development" && (
                        <div className="text-sm text-green-600 dark:text-green-400 font-medium">
                          Development HR Distribution: 80% Developers, 17%
                          Managers, 3% Designers
                        </div>
                      )}
                      {selectedProject.category === "design" && (
                        <div className="text-sm text-green-600 dark:text-green-400 font-medium">
                          Design HR Distribution: Equal distribution among all
                          selected team members
                        </div>
                      )}
                      {selectedProject.category === "training" && (
                        <div className="text-sm text-green-600 dark:text-green-400 font-medium">
                          Training Distribution: Full project amount divided
                          equally among selected trainers
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="description">Project Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe project goals, deliverables, timeline, and key requirements..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Project Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={(d) => d && setDate(d)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.name}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method</Label>
                    <Select
                      value={paymentMethod}
                      onValueChange={setPaymentMethod}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentMethods.map((method) => (
                          <SelectItem key={method.id} value={method.name}>
                            {method.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Internal notes, special instructions, or additional context..."
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button
                type="button"
                onClick={() => setActiveTab("team")}
                disabled={!projectName || !clientName || !projectType}
              >
                Next: Team Assignment
              </Button>
            </div>
          </TabsContent>

          {/* Team Tab */}
          <TabsContent value="team" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Team Assignment
                </CardTitle>
                {selectedProject && (
                  <div className="text-sm text-muted-foreground space-y-1">
                    <div>{getHRDistributionInfo(selectedProject)}</div>
                    <div>{getAllowedRolesInfo(selectedProject)}</div>
                    {selectedProject.category === "development" && (
                      <div className="text-green-600 font-medium">
                        Development HR Distribution: 80% Developers, 17%
                        Managers, 3% Designers
                      </div>
                    )}
                    {selectedProject.category === "design" && (
                      <div className="text-green-600 font-medium">
                        Design HR Distribution: Equal distribution among all
                        selected team members
                      </div>
                    )}
                    {selectedProject.category === "training" && (
                      <div className="text-green-600 font-medium">
                        Training Distribution: Full project amount divided
                        equally among selected trainers
                      </div>
                    )}
                    {(hrAllocation || trainerAllocation) && (
                      <div className="text-green-600 font-medium">
                        {getActualDistributionInfo(
                          hrAllocation,
                          trainerAllocation
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {selectedProject?.category === "development" && (
                  <div className="space-y-3">
                    <Label>Project Manager *</Label>
                    <Select
                      value={projectManager}
                      onValueChange={setProjectManager}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select project manager" />
                      </SelectTrigger>
                      <SelectContent>
                        {teamMembers
                          .filter(
                            (emp) =>
                              emp.role === "Project Manager" ||
                              emp.role === "Team Lead"
                          )
                          .map((emp) => (
                            <SelectItem key={emp.id} value={emp.id}>
                              <div className="flex items-center gap-2">
                                <span>{emp.name}</span>
                                <Badge variant="outline" className="text-xs">
                                  {emp.role}
                                </Badge>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground">
                      Project manager receives 17% of HR cost allocation
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  <Label className="flex items-center gap-2">
                    Team Members *
                    <Badge variant="secondary">
                      {selectedTeamMembers.length} selected
                    </Badge>
                  </Label>

                  {teamMembers.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto p-2 border rounded">
                      {teamMembers.map((employee) => (
                        <div
                          key={employee.id}
                          className="flex items-center space-x-2 p-2 hover:bg-muted rounded"
                        >
                          <Checkbox
                            id={`employee-${employee.id}`}
                            checked={selectedTeamMembers.includes(employee.id)}
                            onCheckedChange={() =>
                              handleTeamMemberToggle(employee.id)
                            }
                          />
                          <label
                            htmlFor={`employee-${employee.id}`}
                            className="flex-1 cursor-pointer"
                          >
                            <div className="font-medium text-sm">
                              {employee.name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              <div>{employee.role}</div>
                              <Badge
                                variant="outline"
                                className="text-xs capitalize mt-1"
                              >
                                {employee.department}
                              </Badge>
                            </div>
                          </label>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-4 border-2 border-dashed rounded">
                      <p className="text-sm text-muted-foreground">
                        {projectType
                          ? "No team members available for the selected project type."
                          : "Please select a project type first to see available team members."}
                      </p>
                    </div>
                  )}

                  {selectedTeamMembers.length === 0 &&
                    teamMembers.length > 0 && (
                      <div className="text-center p-4 border-2 border-dashed rounded">
                        <p className="text-sm text-muted-foreground">
                          No team members selected. Please assign at least one
                          team member.
                        </p>
                      </div>
                    )}
                </div>

                {/* Trainer Allocation Preview */}
                {trainerAllocation && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center justify-between">
                        <span>Trainer Allocation Preview</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setShowHRAllocationDetails(!showHRAllocationDetails)
                          }
                        >
                          {showHRAllocationDetails
                            ? "Hide Details"
                            : "Show Details"}
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-3">
                      <div className="space-y-2">
                        {trainerAllocation.departmentBreakdown.map(
                          (dept, index) => (
                            <div
                              key={index}
                              className="flex justify-between items-center"
                            >
                              <div>
                                <span className="font-medium capitalize">
                                  {dept.department}
                                </span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  ({dept.employeeCount}{" "}
                                  {dept.employeeCount === 1
                                    ? "trainer"
                                    : "trainers"}
                                  )
                                </span>
                              </div>
                              <div className="text-right">
                                <div className="font-mono">
                                  Rs {dept.totalAmount.toFixed(2)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  Rs {dept.perPerson.toFixed(2)} each
                                </div>
                              </div>
                            </div>
                          )
                        )}
                      </div>

                      {showHRAllocationDetails &&
                        trainerAllocation.individualAllocations && (
                          <div className="mt-4 pt-4 border-t">
                            <h4 className="font-semibold mb-2">
                              Individual Allocations
                            </h4>
                            <div className="space-y-2">
                              {trainerAllocation.individualAllocations.map(
                                (allocation, index) => (
                                  <div
                                    key={index}
                                    className="flex justify-between items-center py-1 border-b"
                                  >
                                    <div>
                                      <div className="font-medium">
                                        {allocation.employeeName}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {allocation.role} •{" "}
                                        {allocation.department}
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-mono">
                                        Rs{" "}
                                        {allocation.allocatedAmount.toFixed(2)}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {allocation.percentageOfTotal.toFixed(
                                          1
                                        )}
                                        % of total
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                )}

                {/* HR Allocation Preview */}
                {hrAllocation && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center justify-between">
                        <span>HR Cost Allocation Preview</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setShowHRAllocationDetails(!showHRAllocationDetails)
                          }
                        >
                          {showHRAllocationDetails
                            ? "Hide Details"
                            : "Show Details"}
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-3">
                      <div className="space-y-2">
                        {hrAllocation.departmentBreakdown.map((dept, index) => (
                          <div
                            key={index}
                            className="flex justify-between items-center"
                          >
                            <div>
                              <span className="font-medium capitalize">
                                {dept.department}
                              </span>
                              <span className="text-xs text-muted-foreground ml-2">
                                ({dept.employeeCount}{" "}
                                {dept.employeeCount === 1 ? "person" : "people"}
                                )
                              </span>
                            </div>
                            <div className="text-right">
                              <div className="font-mono">
                                Rs {dept.totalAmount.toFixed(2)}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Rs {dept.perPerson.toFixed(2)} each
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {showHRAllocationDetails &&
                        hrAllocation.individualAllocations && (
                          <div className="mt-4 pt-4 border-t">
                            <h4 className="font-semibold mb-2">
                              Individual Allocations
                            </h4>
                            <div className="space-y-2">
                              {hrAllocation.individualAllocations.map(
                                (allocation, index) => (
                                  <div
                                    key={index}
                                    className="flex justify-between items-center py-1 border-b"
                                  >
                                    <div>
                                      <div className="font-medium">
                                        {allocation.employeeName}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {allocation.role} •{" "}
                                        {allocation.department}
                                        <Badge
                                          variant="outline"
                                          className="ml-2 text-xs capitalize"
                                        >
                                          {allocation.shareType}
                                        </Badge>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="font-mono">
                                        Rs{" "}
                                        {allocation.allocatedAmount.toFixed(2)}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {allocation.percentageOfHR.toFixed(1)}%
                                        of HR
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}

                      {showHRAllocationDetails && hrAllocation.distribution && (
                        <div className="mt-4 pt-4 border-t">
                          <h4 className="font-semibold mb-2">
                            Distribution Rules Applied
                          </h4>
                          <div className="space-y-2">
                            {Object.entries(hrAllocation.distribution).map(
                              ([dept, percentage]) => (
                                <div
                                  key={dept}
                                  className="flex justify-between items-center py-1"
                                >
                                  <span className="capitalize">{dept}:</span>
                                  <span className="font-mono">
                                    {percentage}%
                                  </span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveTab("project")}
              >
                Back to Project
              </Button>

              <Button
                type="button"
                onClick={() => setActiveTab("finance")}
                disabled={
                  selectedTeamMembers.length === 0 ||
                  (selectedProject?.category === "development" &&
                    !projectManager)
                }
              >
                Next: Finance
              </Button>
            </div>
          </TabsContent>

          {/* Finance Tab */}
          <TabsContent value="finance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {selectedProject?.category === "training"
                      ? "Trainer Distribution"
                      : "Income Distribution"}
                  </div>
                  {selectedProject?.category !== "training" && (
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={autoDistribution}
                          onCheckedChange={setAutoDistribution}
                        />
                        <Label className="text-sm">Auto Calculate</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={customDistribution}
                          onCheckedChange={setCustomDistribution}
                        />
                        <Label className="text-sm">Customize</Label>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setShowDistributionBreakdown(
                            !showDistributionBreakdown
                          )
                        }
                      >
                        {showDistributionBreakdown
                          ? "Hide Breakdown"
                          : "Show Breakdown"}
                      </Button>
                    </div>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Project Amount</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Label htmlFor="finance-amount">
                          Project Value (Rs)
                        </Label>
                        <Input
                          id="finance-amount"
                          type="number"
                          step="0.01"
                          min={0}
                          value={amount}
                          onChange={(e) => handleAmountChange(e.target.value)}
                          placeholder="0.00"
                          className="text-lg font-semibold"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Trainer Allocation Summary */}
                  {trainerAllocation && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">
                          Trainer Allocation Summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="space-y-2">
                              <div className="font-semibold">Trainers</div>
                              {trainerAllocation.individualAllocations.map(
                                (allocation, index) => (
                                  <div
                                    key={index}
                                    className="flex justify-between border-b pb-1"
                                  >
                                    <span>{allocation.employeeName}</span>
                                    <span className="font-mono">
                                      Rs {allocation.allocatedAmount.toFixed(2)}
                                    </span>
                                  </div>
                                )
                              )}
                            </div>
                            <div className="space-y-2">
                              <div className="font-semibold">
                                Specialty Breakdown
                              </div>
                              {trainerAllocation.departmentBreakdown.map(
                                (dept, index) =>
                                  dept.employeeCount > 0 && (
                                    <div
                                      key={index}
                                      className="flex justify-between border-b pb-1"
                                    >
                                      <span className="capitalize">
                                        {dept.department}
                                      </span>
                                      <span className="font-mono">
                                        Rs {dept.totalAmount.toFixed(2)}
                                      </span>
                                    </div>
                                  )
                              )}
                            </div>
                          </div>
                          <div className="pt-2 border-t">
                            <div className="flex justify-between font-semibold">
                              <span>Total Trainer Allocation:</span>
                              <span className="font-mono">
                                Rs {trainerAllocation.totalAmount.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Team Allocation Summary in Finance Tab */}
                  {hrAllocation && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">
                          Team Allocation Summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="space-y-2">
                              <div className="font-semibold">Team Members</div>
                              {hrAllocation.individualAllocations.map(
                                (allocation, index) => (
                                  <div
                                    key={index}
                                    className="flex justify-between border-b pb-1"
                                  >
                                    <span>{allocation.employeeName}</span>
                                    <span className="font-mono">
                                      Rs {allocation.allocatedAmount.toFixed(2)}
                                    </span>
                                  </div>
                                )
                              )}
                            </div>
                            <div className="space-y-2">
                              <div className="font-semibold">
                                Department Breakdown
                              </div>
                              {hrAllocation.departmentBreakdown.map(
                                (dept, index) =>
                                  dept.employeeCount > 0 && (
                                    <div
                                      key={index}
                                      className="flex justify-between border-b pb-1"
                                    >
                                      <span className="capitalize">
                                        {dept.department}
                                      </span>
                                      <span className="font-mono">
                                        Rs {dept.totalAmount.toFixed(2)}
                                      </span>
                                    </div>
                                  )
                              )}
                            </div>
                          </div>
                          <div className="pt-2 border-t">
                            <div className="flex justify-between font-semibold">
                              <span>Total HR Allocation:</span>
                              <span className="font-mono">
                                Rs {distribution.hrCost.amount.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Distribution Controls - Only for non-training projects */}
                  {selectedProject?.category !== "training" &&
                    customDistribution && (
                      <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold flex items-center gap-2">
                            Custom Distribution Percentages
                          </h4>
                          <RadioGroup
                            value={distributionInputMode}
                            onValueChange={(value: "slider" | "numeric") =>
                              setDistributionInputMode(value)
                            }
                            className="flex space-x-2"
                          >
                            <div className="flex items-center space-x-1">
                              <RadioGroupItem value="slider" id="slider-mode" />
                              <Label
                                htmlFor="slider-mode"
                                className="text-sm cursor-pointer"
                              >
                                Slider
                              </Label>
                            </div>
                            <div className="flex items-center space-x-1">
                              <RadioGroupItem
                                value="numeric"
                                id="numeric-mode"
                              />
                              <Label
                                htmlFor="numeric-mode"
                                className="text-sm cursor-pointer"
                              >
                                Numeric
                              </Label>
                            </div>
                          </RadioGroup>
                        </div>

                        {(
                          Object.entries(distribution) as [
                            keyof Distribution,
                            DistributionItem
                          ][]
                        ).map(([key, item]) => (
                          <div key={key} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <Label className="capitalize">
                                {key.replace(/([A-Z])/g, " $1").trim()}:
                              </Label>
                              <div className="flex items-center gap-2">
                                {distributionInputMode === "numeric" && (
                                  <Input
                                    type="number"
                                    value={item.percentage}
                                    onChange={(e) =>
                                      handleNumericPercentageChange(
                                        key,
                                        e.target.value
                                      )
                                    }
                                    className="w-20 h-8 text-sm"
                                    min={item.min || 0}
                                    max={item.max || 100}
                                    step="0.1"
                                  />
                                )}
                                <span className="text-sm font-mono bg-background px-2 py-1 rounded min-w-12 text-right">
                                  {item.percentage}%
                                </span>
                              </div>
                            </div>

                            {distributionInputMode === "slider" && (
                              <>
                                <Slider
                                  value={[item.percentage]}
                                  onValueChange={(value) =>
                                    handlePercentageChange(key, value)
                                  }
                                  max={item.max || 100}
                                  min={item.min || 0}
                                  step={0.1}
                                  disabled={
                                    !item.editable && !customDistribution
                                  }
                                  className={cn(
                                    !item.editable &&
                                      !customDistribution &&
                                      "opacity-50"
                                  )}
                                />
                                <div className="flex justify-between text-xs text-muted-foreground">
                                  <span>
                                    {item.max && `Max: ${item.max}%`}
                                    {item.min && `Min: ${item.min}%`}
                                  </span>
                                  <span>Rs {item.amount.toFixed(2)}</span>
                                </div>
                              </>
                            )}
                          </div>
                        ))}

                        <div className="pt-2 border-t">
                          <div className="flex justify-between font-semibold">
                            <span>Total Percentage:</span>
                            <span
                              className={cn(
                                "font-mono",
                                Math.abs(validation.totalPercentage - 100) > 1
                                  ? "text-red-500"
                                  : "text-green-500"
                              )}
                            >
                              {validation.totalPercentage.toFixed(1)}%
                            </span>
                          </div>
                          {Math.abs(validation.totalPercentage - 100) > 1 && (
                            <p className="text-xs text-red-500 mt-1">
                              Total must equal 100%
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                  {/* Distribution Cards - Only for non-training projects */}
                  {selectedProject?.category !== "training" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(
                        Object.entries(distribution) as [
                          keyof Distribution,
                          DistributionItem
                        ][]
                      ).map(([key, item]) => (
                        <div
                          key={key}
                          className={cn(
                            "p-4 border rounded-lg transition-all duration-200",
                            validation.operationalExceeded &&
                              key === "operationalCost" &&
                              "border-red-500 bg-red-50 dark:bg-red-900/20",
                            validation.hrBelowMin &&
                              key === "hrCost" &&
                              "border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20",
                            validation.profitBelowMin &&
                              key === "profit" &&
                              "border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20",
                            !validation.operationalExceeded &&
                              !validation.hrBelowMin &&
                              !validation.profitBelowMin &&
                              "border-green-200 bg-green-50 dark:bg-green-900/20"
                          )}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <Label className="font-semibold text-sm capitalize">
                              {key.replace(/([A-Z])/g, " $1").trim()}
                            </Label>
                            <div className="flex items-center gap-1">
                              {validation.operationalExceeded &&
                                key === "operationalCost" && (
                                  <AlertTriangle className="h-4 w-4 text-red-500" />
                                )}
                              {validation.hrBelowMin && key === "hrCost" && (
                                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                              )}
                              {validation.profitBelowMin &&
                                key === "profit" && (
                                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                                )}
                              {!validation.operationalExceeded &&
                                !validation.hrBelowMin &&
                                !validation.profitBelowMin && (
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                )}
                            </div>
                          </div>
                          <div className="text-2xl font-bold font-mono">
                            Rs {item.amount.toFixed(2)}
                          </div>
                          <div className="flex justify-between items-center mt-2">
                            <div className="text-sm text-muted-foreground">
                              {item.percentage}%
                            </div>
                            <Progress
                              value={item.percentage}
                              max={100}
                              className="w-16 h-2"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Detailed Breakdown */}
                  {showDistributionBreakdown &&
                    (hrAllocation || trainerAllocation) &&
                    selectedProject && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm">
                            {selectedProject.category === "training"
                              ? "Detailed Trainer Allocation Breakdown"
                              : "Detailed HR Allocation Breakdown"}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-4">
                          <div className="space-y-3">
                            <h4 className="font-semibold">
                              {selectedProject.category === "training"
                                ? "Trainer Allocation Details"
                                : "HR Cost Allocation Details"}
                            </h4>
                            {(selectedProject.category === "training"
                              ? trainerAllocation?.departmentBreakdown
                              : hrAllocation?.departmentBreakdown
                            )?.map((dept, index) => (
                              <div
                                key={index}
                                className="grid grid-cols-2 gap-2 p-2 border rounded"
                              >
                                <div className="text-muted-foreground capitalize">
                                  {dept.department}:
                                </div>
                                <div className="font-mono text-right">
                                  Rs {dept.totalAmount.toFixed(2)}
                                </div>
                                <div className="text-muted-foreground">
                                  Employees:
                                </div>
                                <div className="text-right">
                                  {dept.employeeCount}{" "}
                                  {selectedProject.category === "training"
                                    ? "trainers"
                                    : "people"}
                                </div>
                                <div className="text-muted-foreground">
                                  Per Person:
                                </div>
                                <div className="font-mono text-right">
                                  Rs {dept.perPerson.toFixed(2)}
                                </div>
                                <div className="text-muted-foreground">
                                  Roles:
                                </div>
                                <div className="text-right">
                                  {dept.roles.join(", ")}
                                </div>
                              </div>
                            ))}
                          </div>

                          {hrAllocation?.distribution && (
                            <div className="pt-2 border-t">
                              <h4 className="font-semibold mb-2">
                                Distribution Rules Applied
                              </h4>
                              <div className="space-y-1">
                                {Object.entries(hrAllocation.distribution).map(
                                  ([dept, percentage]) => (
                                    <div
                                      key={dept}
                                      className="flex justify-between"
                                    >
                                      <span className="capitalize">
                                        {dept}:
                                      </span>
                                      <span className="font-mono">
                                        {percentage}% of HR Cost
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                  {/* Validation Summary - Only for non-training projects */}
                  {selectedProject?.category !== "training" && (
                    <div
                      className={cn(
                        "p-4 border rounded-lg transition-all duration-200",
                        validation.isValid
                          ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                          : "border-red-500 bg-red-50 dark:bg-red-900/20"
                      )}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <Label className="font-semibold text-lg">
                          Distribution Summary
                        </Label>
                        <div className="text-lg font-bold font-mono">
                          Rs {validation.totalDistributed.toFixed(2)}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="text-muted-foreground">
                          Project Value:
                        </div>
                        <div className="font-mono text-right">
                          Rs {parseFloat(amount || "0").toFixed(2)}
                        </div>
                        <div className="text-muted-foreground">Difference:</div>
                        <div
                          className={cn(
                            "font-mono text-right",
                            Math.abs(validation.difference) > 0.01
                              ? "text-red-500"
                              : "text-green-500"
                          )}
                        >
                          Rs {validation.difference.toFixed(2)}
                        </div>
                        <div className="text-muted-foreground">
                          Total Percentage:
                        </div>
                        <div
                          className={cn(
                            "font-mono text-right",
                            Math.abs(validation.totalPercentage - 100) > 1
                              ? "text-red-500"
                              : "text-green-500"
                          )}
                        >
                          {validation.totalPercentage.toFixed(1)}%
                        </div>
                      </div>
                      {!validation.isValid && (
                        <div className="mt-3 p-3 bg-red-100 dark:bg-red-900/30 rounded border border-red-200">
                          <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="font-semibold">
                              Issues to resolve:
                            </span>
                          </div>
                          <ul className="text-sm text-red-600 dark:text-red-400 mt-2 space-y-1">
                            {validation.operationalExceeded && (
                              <li>
                                • Operational cost exceeds maximum limit (30%)
                              </li>
                            )}
                            {validation.hrBelowMin && (
                              <li>• HR cost below minimum requirement (40%)</li>
                            )}
                            {validation.profitBelowMin && (
                              <li>• Profit below minimum requirement (20%)</li>
                            )}
                            {Math.abs(validation.totalPercentage - 100) > 1 && (
                              <li>• Total distribution must equal 100%</li>
                            )}
                            {Math.abs(validation.difference) > 0.01 && (
                              <li>
                                • Distribution total must match project value
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Trainer Allocation Summary */}
                  {trainerAllocation && (
                    <div className="p-4 border rounded-lg border-green-500 bg-green-50 dark:bg-green-900/20">
                      <div className="flex justify-between items-center mb-2">
                        <Label className="font-semibold text-lg">
                          Trainer Allocation Summary
                        </Label>
                        <div className="text-lg font-bold font-mono">
                          Rs {trainerAllocation.totalAmount.toFixed(2)}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="text-muted-foreground">
                          Project Value:
                        </div>
                        <div className="font-mono text-right">
                          Rs {parseFloat(amount || "0").toFixed(2)}
                        </div>
                        <div className="text-muted-foreground">
                          Total Trainers:
                        </div>
                        <div className="font-mono text-right">
                          {trainerAllocation.individualAllocations.length}
                        </div>
                        <div className="text-muted-foreground">
                          Per Trainer:
                        </div>
                        <div className="font-mono text-right">
                          Rs{" "}
                          {(
                            trainerAllocation.totalAmount /
                            trainerAllocation.individualAllocations.length
                          ).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveTab("team")}
              >
                Back to Team
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    onCancel?.();
                  }}
                >
                  Cancel
                </Button>
                <RequirePermission permission="edit_accounts" mode="disable">
                  <Button
                    type="submit"
                    disabled={
                      loading ||
                      (selectedProject?.category !== "training" &&
                        !validation.isValid)
                    }
                    className="min-w-32"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Saving...
                      </>
                    ) : initialData && initialData.id ? (
                      "Update Income"
                    ) : (
                      "Submit Income"
                    )}
                  </Button>
                </RequirePermission>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </form>

      {/* Add Client Dialog */}
      <Dialog open={showClientDialog} onOpenChange={setShowClientDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Add New Client
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name *</Label>
              <Input
                id="clientName"
                value={newClient.name}
                onChange={(e) =>
                  setNewClient((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Enter client name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                value={newClient.company}
                onChange={(e) =>
                  setNewClient((prev) => ({ ...prev, company: e.target.value }))
                }
                placeholder="Enter company name"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={newClient.email}
                  onChange={(e) =>
                    setNewClient((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="client@email.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={newClient.phone}
                  onChange={(e) =>
                    setNewClient((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="+1-555-0123"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={newClient.address}
                onChange={(e) =>
                  setNewClient((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Enter client address"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowClientDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleAddClient}>Add Client</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Project Type Dialog */}
      <Dialog
        open={showProjectTypeDialog}
        onOpenChange={setShowProjectTypeDialog}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Add New Project Type
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="projectTypeName">Project Type Name *</Label>
              <Input
                id="projectTypeName"
                value={newProjectType.label}
                onChange={(e) =>
                  setNewProjectType((prev) => ({
                    ...prev,
                    label: e.target.value,
                  }))
                }
                placeholder="e.g., Brand Identity Design"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Select
                  value={newProjectType.department}
                  onValueChange={(value) =>
                    setNewProjectType((prev) => ({
                      ...prev,
                      department: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="design">Design</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="training">Training</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Project Category</Label>
                <Select
                  value={newProjectType.category}
                  onValueChange={(
                    value:
                      | "design"
                      | "marketing"
                      | "development"
                      | "collaborative"
                      | "training"
                  ) =>
                    setNewProjectType((prev) => ({ ...prev, category: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="design">Design Only</SelectItem>
                    <SelectItem value="marketing">Marketing Only</SelectItem>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="collaborative">Collaborative</SelectItem>
                    <SelectItem value="training">Training</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="p-3 border rounded bg-blue-50 dark:bg-blue-900/20">
              <div className="text-sm text-blue-700 dark:text-blue-300">
                <strong>Distribution Rules:</strong>
                <div className="mt-1">
                  {newProjectType.category === "design" &&
                    "Equal distribution among all selected team members (40% HR)"}
                  {newProjectType.category === "marketing" &&
                    "100% to Marketing team (40% HR)"}
                  {newProjectType.category === "development" &&
                    "80% to Developers, 17% to Managers, 3% to Designers (40% HR)"}
                  {newProjectType.category === "collaborative" &&
                    "50% to Design, 50% to Marketing (40% HR)"}
                  {newProjectType.category === "training" &&
                    "Full project amount divided equally among selected trainers"}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowProjectTypeDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleAddProjectType}>Add Project Type</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}