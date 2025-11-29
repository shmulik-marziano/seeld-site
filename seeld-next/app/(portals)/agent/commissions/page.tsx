"use client";

import { useState, useMemo } from "react";
import { StatsCard } from "@/components/shared/StatsCard";
import {
  DollarSign,
  TrendingUp,
  Calculator,
  PiggyBank,
  Users,
  FileText,
  Download,
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  Briefcase,
  Shield,
  Building2,
  Wallet,
  BarChart3,
  Target,
  Percent,
} from "lucide-react";

// Types
interface CustomerProduct {
  id: string;
  productType: ProductType;
  monthlyDeposit: number;
  monthlyPremium: number;
  transferAmount: number;
  startDate: string;
  status: "active" | "inactive";
}

interface Customer {
  id: string;
  name: string;
  idNumber: string;
  phone: string;
  email: string;
  products: CustomerProduct[];
  createdAt: string;
}

type ProductType =
  | "insurance" // ביטוח ריסק
  | "hishtalmut" // קרן השתלמות
  | "kupat_gemel" // קופת גמל
  | "gemel_lehashkaa" // גמל להשקעה
  | "savings_policy" // פוליסת חיסכון
  | "pension"; // קרן פנסיה

interface CommissionResult {
  monthlyRecurring: number; // עמלת נפרע חודשית
  oneTimeVolume: number; // עמלת היקף חד פעמית
  transferCommission: number; // עמלת ניוד
  portfolioValue: number; // שווי תיק נפרעים (רק לביטוחים)
  totalCurrentCommission: number; // סה"כ עמלות עכשוויות
  yearlyRecurring: number; // עמלות נפרעים שנתיות
}

// Product definitions
const PRODUCT_CONFIG: Record<
  ProductType,
  {
    name: string;
    icon: typeof Shield;
    recurringRate: number;
    volumeRate: number;
    transferRate: number;
    hasTransfer: boolean;
    hasPremium: boolean;
    portfolioMultiplier: number;
    color: string;
  }
> = {
  insurance: {
    name: "ביטוח ריסק",
    icon: Shield,
    recurringRate: 0.2,
    volumeRate: 0.7,
    transferRate: 0,
    hasTransfer: false,
    hasPremium: true,
    portfolioMultiplier: 40,
    color: "text-red-600",
  },
  hishtalmut: {
    name: "קרן השתלמות",
    icon: Building2,
    recurringRate: 0.025,
    volumeRate: 0.06,
    transferRate: 0.06,
    hasTransfer: true,
    hasPremium: false,
    portfolioMultiplier: 0,
    color: "text-blue-600",
  },
  kupat_gemel: {
    name: "קופת גמל",
    icon: PiggyBank,
    recurringRate: 0.025,
    volumeRate: 0.06,
    transferRate: 0.06,
    hasTransfer: true,
    hasPremium: false,
    portfolioMultiplier: 0,
    color: "text-green-600",
  },
  gemel_lehashkaa: {
    name: "גמל להשקעה",
    icon: TrendingUp,
    recurringRate: 0.025,
    volumeRate: 0.06,
    transferRate: 0.06,
    hasTransfer: true,
    hasPremium: false,
    portfolioMultiplier: 0,
    color: "text-purple-600",
  },
  savings_policy: {
    name: "פוליסת חיסכון",
    icon: Wallet,
    recurringRate: 0.03,
    volumeRate: 0.06,
    transferRate: 0.06,
    hasTransfer: true,
    hasPremium: false,
    portfolioMultiplier: 0,
    color: "text-orange-600",
  },
  pension: {
    name: "קרן פנסיה",
    icon: Briefcase,
    recurringRate: 0.025,
    volumeRate: 0.06,
    transferRate: 0.01,
    hasTransfer: true,
    hasPremium: false,
    portfolioMultiplier: 0,
    color: "text-cyan-600",
  },
};

// Calculation functions
function calculateCommission(product: CustomerProduct): CommissionResult {
  const config = PRODUCT_CONFIG[product.productType];
  const monthlyAmount = config.hasPremium
    ? product.monthlyPremium
    : product.monthlyDeposit;

  // עמלת נפרע חודשית
  const monthlyRecurring = monthlyAmount * config.recurringRate;

  // עמלת היקף חד פעמית (חודשי * 12 * שיעור)
  const oneTimeVolume = monthlyAmount * 12 * config.volumeRate;

  // עמלת ניוד
  const transferCommission = config.hasTransfer
    ? product.transferAmount * config.transferRate
    : 0;

  // שווי תיק נפרעים (רק לביטוחים - מכפיל 40)
  const portfolioValue = config.portfolioMultiplier > 0
    ? monthlyRecurring * config.portfolioMultiplier
    : 0;

  // סה"כ עמלות עכשוויות
  const totalCurrentCommission = oneTimeVolume + transferCommission;

  // עמלות נפרעים שנתיות
  const yearlyRecurring = monthlyRecurring * 12;

  return {
    monthlyRecurring,
    oneTimeVolume,
    transferCommission,
    portfolioValue,
    totalCurrentCommission,
    yearlyRecurring,
  };
}

function calculateCustomerTotals(customer: Customer) {
  const activeProducts = customer.products.filter((p) => p.status === "active");

  const totals = activeProducts.reduce(
    (acc, product) => {
      const result = calculateCommission(product);
      return {
        monthlyRecurring: acc.monthlyRecurring + result.monthlyRecurring,
        oneTimeVolume: acc.oneTimeVolume + result.oneTimeVolume,
        transferCommission: acc.transferCommission + result.transferCommission,
        portfolioValue: acc.portfolioValue + result.portfolioValue,
        totalCurrentCommission:
          acc.totalCurrentCommission + result.totalCurrentCommission,
        yearlyRecurring: acc.yearlyRecurring + result.yearlyRecurring,
        totalDeposits:
          acc.totalDeposits +
          (PRODUCT_CONFIG[product.productType].hasPremium
            ? product.monthlyPremium
            : product.monthlyDeposit),
        totalTransfers: acc.totalTransfers + product.transferAmount,
      };
    },
    {
      monthlyRecurring: 0,
      oneTimeVolume: 0,
      transferCommission: 0,
      portfolioValue: 0,
      totalCurrentCommission: 0,
      yearlyRecurring: 0,
      totalDeposits: 0,
      totalTransfers: 0,
    }
  );

  // צבירה כוללת צפויה (הפקדות שנתיות + ניודים)
  const expectedAccumulation = totals.totalDeposits * 12 + totals.totalTransfers;

  // עמלות עתידיות (3 שנים קדימה)
  const futureCommissions = totals.yearlyRecurring * 3;

  return {
    ...totals,
    expectedAccumulation,
    futureCommissions,
    productCount: activeProducts.length,
  };
}

// Format helpers
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatNumber(num: number): string {
  return new Intl.NumberFormat("he-IL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

// Generate unique ID
function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export default function CommissionsCalculator() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // New customer form state
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    idNumber: "",
    phone: "",
    email: "",
  });

  // New product form state
  const [addingProductToCustomer, setAddingProductToCustomer] = useState<string | null>(null);
  const [newProduct, setNewProduct] = useState<Omit<CustomerProduct, "id">>({
    productType: "insurance",
    monthlyDeposit: 0,
    monthlyPremium: 0,
    transferAmount: 0,
    startDate: new Date().toISOString().split("T")[0],
    status: "active",
  });

  // Calculate global totals
  const globalTotals = useMemo(() => {
    return customers.reduce(
      (acc, customer) => {
        const customerTotals = calculateCustomerTotals(customer);
        return {
          totalCustomers: acc.totalCustomers + 1,
          totalProducts: acc.totalProducts + customerTotals.productCount,
          monthlyRecurring: acc.monthlyRecurring + customerTotals.monthlyRecurring,
          yearlyRecurring: acc.yearlyRecurring + customerTotals.yearlyRecurring,
          oneTimeVolume: acc.oneTimeVolume + customerTotals.oneTimeVolume,
          transferCommission: acc.transferCommission + customerTotals.transferCommission,
          portfolioValue: acc.portfolioValue + customerTotals.portfolioValue,
          totalCurrentCommission:
            acc.totalCurrentCommission + customerTotals.totalCurrentCommission,
          expectedAccumulation:
            acc.expectedAccumulation + customerTotals.expectedAccumulation,
          futureCommissions: acc.futureCommissions + customerTotals.futureCommissions,
        };
      },
      {
        totalCustomers: 0,
        totalProducts: 0,
        monthlyRecurring: 0,
        yearlyRecurring: 0,
        oneTimeVolume: 0,
        transferCommission: 0,
        portfolioValue: 0,
        totalCurrentCommission: 0,
        expectedAccumulation: 0,
        futureCommissions: 0,
      }
    );
  }, [customers]);

  // Handlers
  const handleAddCustomer = () => {
    if (!newCustomer.name || !newCustomer.idNumber) return;

    const customer: Customer = {
      id: generateId(),
      ...newCustomer,
      products: [],
      createdAt: new Date().toISOString(),
    };

    setCustomers([...customers, customer]);
    setNewCustomer({ name: "", idNumber: "", phone: "", email: "" });
    setShowAddForm(false);
    setAddingProductToCustomer(customer.id);
  };

  const handleDeleteCustomer = (customerId: string) => {
    setCustomers(customers.filter((c) => c.id !== customerId));
    if (selectedCustomerId === customerId) {
      setSelectedCustomerId(null);
    }
  };

  const handleAddProduct = (customerId: string) => {
    const config = PRODUCT_CONFIG[newProduct.productType];
    const monthlyAmount = config.hasPremium
      ? newProduct.monthlyPremium
      : newProduct.monthlyDeposit;

    if (monthlyAmount === 0 && newProduct.transferAmount === 0) return;

    setCustomers(
      customers.map((customer) => {
        if (customer.id === customerId) {
          return {
            ...customer,
            products: [
              ...customer.products,
              { ...newProduct, id: generateId() },
            ],
          };
        }
        return customer;
      })
    );

    setNewProduct({
      productType: "insurance",
      monthlyDeposit: 0,
      monthlyPremium: 0,
      transferAmount: 0,
      startDate: new Date().toISOString().split("T")[0],
      status: "active",
    });
    setAddingProductToCustomer(null);
  };

  const handleDeleteProduct = (customerId: string, productId: string) => {
    setCustomers(
      customers.map((customer) => {
        if (customer.id === customerId) {
          return {
            ...customer,
            products: customer.products.filter((p) => p.id !== productId),
          };
        }
        return customer;
      })
    );
  };

  const handleExportData = () => {
    const data = customers.map((customer) => {
      const totals = calculateCustomerTotals(customer);
      return {
        שם: customer.name,
        "ת.ז": customer.idNumber,
        טלפון: customer.phone,
        "מס' מוצרים": totals.productCount,
        "עמלת נפרע חודשית": totals.monthlyRecurring,
        "עמלת היקף": totals.oneTimeVolume,
        "עמלת ניוד": totals.transferCommission,
        "שווי תיק נפרעים": totals.portfolioValue,
        "סה\"כ עמלות עכשוויות": totals.totalCurrentCommission,
        "עמלות שנתיות": totals.yearlyRecurring,
        "צבירה צפויה": totals.expectedAccumulation,
      };
    });

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      Object.keys(data[0] || {}).join(",") +
      "\n" +
      data.map((row) => Object.values(row).join(",")).join("\n");

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "commissions_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);
  const selectedCustomerTotals = selectedCustomer
    ? calculateCustomerTotals(selectedCustomer)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            מחשבון עמלות חכם
          </h1>
          <p className="text-gray-600 mt-1">
            הזן נתוני לקוחות ומוצרים לחישוב עמלות אוטומטי
          </p>
        </div>
        <div className="flex gap-3">
          {customers.length > 0 && (
            <button
              onClick={handleExportData}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Download className="h-5 w-5" />
              ייצוא לאקסל
            </button>
          )}
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            הוסף לקוח
          </button>
        </div>
      </div>

      {/* Global Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="סה״כ לקוחות"
          value={globalTotals.totalCustomers}
          change={`${globalTotals.totalProducts} מוצרים`}
          changeType="neutral"
          icon={Users}
          iconColor="text-blue-600"
        />
        <StatsCard
          title="עמלות נפרעים חודשיות"
          value={formatCurrency(globalTotals.monthlyRecurring)}
          change={`${formatCurrency(globalTotals.yearlyRecurring)} שנתי`}
          changeType="increase"
          icon={DollarSign}
          iconColor="text-green-600"
        />
        <StatsCard
          title="עמלות היקף וניוד"
          value={formatCurrency(globalTotals.totalCurrentCommission)}
          change="חד פעמי"
          changeType="increase"
          icon={TrendingUp}
          iconColor="text-purple-600"
        />
        <StatsCard
          title="שווי תיק נפרעים"
          value={formatCurrency(globalTotals.portfolioValue)}
          change="מכפיל 40"
          changeType="increase"
          icon={Briefcase}
          iconColor="text-orange-600"
        />
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm">סה״כ עמלות עכשוויות</p>
              <p className="text-3xl font-bold mt-1">
                {formatCurrency(
                  globalTotals.totalCurrentCommission + globalTotals.monthlyRecurring
                )}
              </p>
              <p className="text-primary-100 text-sm mt-2">
                כולל חד פעמי + חודשי ראשון
              </p>
            </div>
            <Calculator className="h-12 w-12 text-primary-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">צבירה כוללת צפויה</p>
              <p className="text-3xl font-bold mt-1">
                {formatCurrency(globalTotals.expectedAccumulation)}
              </p>
              <p className="text-green-100 text-sm mt-2">
                הפקדות שנתיות + ניודים
              </p>
            </div>
            <PiggyBank className="h-12 w-12 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">עמלות עתידיות (3 שנים)</p>
              <p className="text-3xl font-bold mt-1">
                {formatCurrency(globalTotals.futureCommissions)}
              </p>
              <p className="text-purple-100 text-sm mt-2">
                עמלות נפרעים מצטברות
              </p>
            </div>
            <Target className="h-12 w-12 text-purple-200" />
          </div>
        </div>
      </div>

      {/* Add Customer Form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">הוספת לקוח חדש</h2>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  שם מלא *
                </label>
                <input
                  type="text"
                  value={newCustomer.name}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="ישראל ישראלי"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  תעודת זהות *
                </label>
                <input
                  type="text"
                  value={newCustomer.idNumber}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, idNumber: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="123456789"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  טלפון
                </label>
                <input
                  type="tel"
                  value={newCustomer.phone}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, phone: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="050-1234567"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  אימייל
                </label>
                <input
                  type="email"
                  value={newCustomer.email}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, email: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="israel@example.com"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddForm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                ביטול
              </button>
              <button
                onClick={handleAddCustomer}
                disabled={!newCustomer.name || !newCustomer.idNumber}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                הוסף והמשך למוצרים
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Form Modal */}
      {addingProductToCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">הוספת מוצר</h2>
              <button
                onClick={() => setAddingProductToCustomer(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Product Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  סוג מוצר
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(PRODUCT_CONFIG) as ProductType[]).map((type) => {
                    const config = PRODUCT_CONFIG[type];
                    const Icon = config.icon;
                    return (
                      <button
                        key={type}
                        onClick={() =>
                          setNewProduct({ ...newProduct, productType: type })
                        }
                        className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-colors ${
                          newProduct.productType === type
                            ? "border-primary-500 bg-primary-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${config.color}`} />
                        <span className="text-sm font-medium">{config.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amount Fields */}
              {PRODUCT_CONFIG[newProduct.productType].hasPremium ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    פרמיה חודשית (₪)
                  </label>
                  <input
                    type="number"
                    value={newProduct.monthlyPremium || ""}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        monthlyPremium: Number(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="400"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    הפקדה חודשית (₪)
                  </label>
                  <input
                    type="number"
                    value={newProduct.monthlyDeposit || ""}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        monthlyDeposit: Number(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="1500"
                  />
                </div>
              )}

              {/* Transfer Amount */}
              {PRODUCT_CONFIG[newProduct.productType].hasTransfer && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    סכום ניוד (₪)
                  </label>
                  <input
                    type="number"
                    value={newProduct.transferAmount || ""}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        transferAmount: Number(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="50000"
                  />
                </div>
              )}

              {/* Commission Preview */}
              {(newProduct.monthlyDeposit > 0 ||
                newProduct.monthlyPremium > 0 ||
                newProduct.transferAmount > 0) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    תצוגה מקדימה של עמלות:
                  </h4>
                  {(() => {
                    const preview = calculateCommission({
                      ...newProduct,
                      id: "preview",
                    });
                    return (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>עמלת נפרע חודשית:</span>
                          <span className="font-semibold text-green-600">
                            {formatCurrency(preview.monthlyRecurring)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>עמלת היקף חד פעמית:</span>
                          <span className="font-semibold text-blue-600">
                            {formatCurrency(preview.oneTimeVolume)}
                          </span>
                        </div>
                        {preview.transferCommission > 0 && (
                          <div className="flex justify-between">
                            <span>עמלת ניוד:</span>
                            <span className="font-semibold text-purple-600">
                              {formatCurrency(preview.transferCommission)}
                            </span>
                          </div>
                        )}
                        {preview.portfolioValue > 0 && (
                          <div className="flex justify-between">
                            <span>שווי תיק נפרעים:</span>
                            <span className="font-semibold text-orange-600">
                              {formatCurrency(preview.portfolioValue)}
                            </span>
                          </div>
                        )}
                        <div className="border-t pt-2 mt-2">
                          <div className="flex justify-between font-semibold">
                            <span>סה״כ עמלות עכשוויות:</span>
                            <span className="text-primary-600">
                              {formatCurrency(preview.totalCurrentCommission)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setAddingProductToCustomer(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                סיום
              </button>
              <button
                onClick={() => handleAddProduct(addingProductToCustomer)}
                disabled={
                  newProduct.monthlyDeposit === 0 &&
                  newProduct.monthlyPremium === 0 &&
                  newProduct.transferAmount === 0
                }
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                הוסף מוצר
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customers List */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              רשימת לקוחות ({customers.length})
            </h2>

            {customers.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">אין לקוחות עדיין</p>
                <button
                  onClick={() => setShowAddForm(true)}
                  className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
                >
                  הוסף לקוח ראשון
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {customers.map((customer) => {
                  const totals = calculateCustomerTotals(customer);
                  return (
                    <div
                      key={customer.id}
                      onClick={() => setSelectedCustomerId(customer.id)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        selectedCustomerId === customer.id
                          ? "bg-primary-50 border-2 border-primary-500"
                          : "bg-gray-50 hover:bg-gray-100 border-2 border-transparent"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {customer.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {customer.idNumber} • {totals.productCount} מוצרים
                          </p>
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-semibold text-green-600">
                            {formatCurrency(totals.monthlyRecurring)}
                          </p>
                          <p className="text-xs text-gray-500">לחודש</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Customer Details */}
        <div className="lg:col-span-2">
          {selectedCustomer ? (
            <div className="space-y-4">
              {/* Customer Header */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {selectedCustomer.name}
                    </h2>
                    <p className="text-gray-500 mt-1">
                      ת.ז: {selectedCustomer.idNumber}
                      {selectedCustomer.phone && ` • ${selectedCustomer.phone}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setAddingProductToCustomer(selectedCustomer.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200 transition-colors text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      הוסף מוצר
                    </button>
                    <button
                      onClick={() => handleDeleteCustomer(selectedCustomer.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm"
                    >
                      <Trash2 className="h-4 w-4" />
                      מחק
                    </button>
                  </div>
                </div>

                {/* Customer Stats */}
                {selectedCustomerTotals && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                    <div className="bg-green-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-green-600 mb-1">נפרעים חודשי</p>
                      <p className="text-lg font-bold text-green-700">
                        {formatCurrency(selectedCustomerTotals.monthlyRecurring)}
                      </p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-blue-600 mb-1">היקף + ניוד</p>
                      <p className="text-lg font-bold text-blue-700">
                        {formatCurrency(selectedCustomerTotals.totalCurrentCommission)}
                      </p>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-orange-600 mb-1">שווי תיק</p>
                      <p className="text-lg font-bold text-orange-700">
                        {formatCurrency(selectedCustomerTotals.portfolioValue)}
                      </p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-purple-600 mb-1">צבירה צפויה</p>
                      <p className="text-lg font-bold text-purple-700">
                        {formatCurrency(selectedCustomerTotals.expectedAccumulation)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Products Table */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="font-semibold text-gray-900">
                    מוצרים ({selectedCustomer.products.length})
                  </h3>
                </div>

                {selectedCustomer.products.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">אין מוצרים ללקוח זה</p>
                    <button
                      onClick={() => setAddingProductToCustomer(selectedCustomer.id)}
                      className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
                    >
                      הוסף מוצר ראשון
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            מוצר
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            הפקדה/פרמיה
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            ניוד
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            נפרע חודשי
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            היקף
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            עמלת ניוד
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            שווי תיק
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                            פעולות
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedCustomer.products.map((product) => {
                          const config = PRODUCT_CONFIG[product.productType];
                          const Icon = config.icon;
                          const commission = calculateCommission(product);
                          const monthlyAmount = config.hasPremium
                            ? product.monthlyPremium
                            : product.monthlyDeposit;

                          return (
                            <tr key={product.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <Icon className={`h-5 w-5 ${config.color}`} />
                                  <span className="font-medium text-gray-900">
                                    {config.name}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {formatCurrency(monthlyAmount)}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {product.transferAmount > 0
                                  ? formatCurrency(product.transferAmount)
                                  : "-"}
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-green-600">
                                  {formatCurrency(commission.monthlyRecurring)}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-blue-600">
                                  {formatCurrency(commission.oneTimeVolume)}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-purple-600">
                                  {commission.transferCommission > 0
                                    ? formatCurrency(commission.transferCommission)
                                    : "-"}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-orange-600">
                                  {commission.portfolioValue > 0
                                    ? formatCurrency(commission.portfolioValue)
                                    : "-"}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() =>
                                    handleDeleteProduct(
                                      selectedCustomer.id,
                                      product.id
                                    )
                                  }
                                  className="text-red-500 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      {/* Totals Row */}
                      {selectedCustomerTotals && (
                        <tfoot className="bg-gray-100 font-semibold">
                          <tr>
                            <td className="px-4 py-3 text-gray-900">סה״כ</td>
                            <td className="px-4 py-3"></td>
                            <td className="px-4 py-3"></td>
                            <td className="px-4 py-3 text-green-600">
                              {formatCurrency(selectedCustomerTotals.monthlyRecurring)}
                            </td>
                            <td className="px-4 py-3 text-blue-600">
                              {formatCurrency(selectedCustomerTotals.oneTimeVolume)}
                            </td>
                            <td className="px-4 py-3 text-purple-600">
                              {formatCurrency(selectedCustomerTotals.transferCommission)}
                            </td>
                            <td className="px-4 py-3 text-orange-600">
                              {formatCurrency(selectedCustomerTotals.portfolioValue)}
                            </td>
                            <td className="px-4 py-3"></td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}
              </div>

              {/* Commission Breakdown */}
              {selectedCustomerTotals && selectedCustomer.products.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">
                    פירוט נוסחאות חישוב
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium text-gray-700 mb-2">ביטוח ריסק</h4>
                      <ul className="space-y-1 text-gray-600">
                        <li>• נפרע = פרמיה × 0.2</li>
                        <li>• היקף = פרמיה × 12 × 0.7</li>
                        <li>• שווי תיק = נפרע × 40</li>
                      </ul>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium text-gray-700 mb-2">
                        השתלמות / קופ"ג / גמל להשקעה
                      </h4>
                      <ul className="space-y-1 text-gray-600">
                        <li>• נפרע = הפקדה × 0.025</li>
                        <li>• היקף = הפקדה × 12 × 0.06</li>
                        <li>• ניוד = סכום × 0.06</li>
                      </ul>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium text-gray-700 mb-2">פוליסת חיסכון</h4>
                      <ul className="space-y-1 text-gray-600">
                        <li>• נפרע = הפקדה × 0.03</li>
                        <li>• היקף = הפקדה × 12 × 0.06</li>
                        <li>• ניוד = סכום × 0.06</li>
                      </ul>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium text-gray-700 mb-2">קרן פנסיה</h4>
                      <ul className="space-y-1 text-gray-600">
                        <li>• נפרע = הפקדה × 0.025</li>
                        <li>• היקף = הפקדה × 12 × 0.06</li>
                        <li>• ניוד = סכום × 0.01</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <BarChart3 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                בחר לקוח לצפייה בפרטים
              </h3>
              <p className="text-gray-500">
                לחץ על לקוח מהרשימה משמאל כדי לראות את פירוט המוצרים והעמלות
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Commission Summary by Product Type */}
      {customers.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            סיכום עמלות לפי סוג מוצר
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(PRODUCT_CONFIG) as ProductType[]).map((productType) => {
              const config = PRODUCT_CONFIG[productType];
              const Icon = config.icon;

              // Calculate totals for this product type
              const productTotals = customers.reduce(
                (acc, customer) => {
                  const products = customer.products.filter(
                    (p) => p.productType === productType && p.status === "active"
                  );
                  products.forEach((product) => {
                    const commission = calculateCommission(product);
                    acc.count++;
                    acc.monthlyRecurring += commission.monthlyRecurring;
                    acc.oneTimeVolume += commission.oneTimeVolume;
                    acc.transferCommission += commission.transferCommission;
                    acc.portfolioValue += commission.portfolioValue;
                  });
                  return acc;
                },
                {
                  count: 0,
                  monthlyRecurring: 0,
                  oneTimeVolume: 0,
                  transferCommission: 0,
                  portfolioValue: 0,
                }
              );

              if (productTotals.count === 0) return null;

              return (
                <div
                  key={productType}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${config.color
                        .replace("text-", "bg-")
                        .replace("-600", "-100")}`}
                    >
                      <Icon className={`h-5 w-5 ${config.color}`} />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{config.name}</h4>
                      <p className="text-xs text-gray-500">
                        {productTotals.count} מוצרים
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">נפרעים חודשי:</span>
                      <span className="font-semibold text-green-600">
                        {formatCurrency(productTotals.monthlyRecurring)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">עמלת היקף:</span>
                      <span className="font-semibold text-blue-600">
                        {formatCurrency(productTotals.oneTimeVolume)}
                      </span>
                    </div>
                    {productTotals.transferCommission > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">עמלת ניוד:</span>
                        <span className="font-semibold text-purple-600">
                          {formatCurrency(productTotals.transferCommission)}
                        </span>
                      </div>
                    )}
                    {productTotals.portfolioValue > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">שווי תיק:</span>
                        <span className="font-semibold text-orange-600">
                          {formatCurrency(productTotals.portfolioValue)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
