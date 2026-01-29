"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Category =
  | "Food"
  | "Transportation"
  | "Entertainment"
  | "Shopping"
  | "Bills"
  | "Other";

type Expense = {
  id: string;
  date: string;
  amount: number;
  category: Category;
  description: string;
  createdAt: string;
  updatedAt?: string;
};

type FormState = {
  date: string;
  amount: string;
  category: Category;
  description: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

type FilterState = {
  search: string;
  category: "All" | Category;
  startDate: string;
  endDate: string;
};

const STORAGE_KEY = "expense-tracker:v1";
const CATEGORIES: Category[] = [
  "Food",
  "Transportation",
  "Entertainment",
  "Shopping",
  "Bills",
  "Other",
];

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
});

const getTodayString = () => new Date().toISOString().slice(0, 10);

const formatAmount = (amount: number) => currencyFormatter.format(amount);

const safeDate = (dateString: string) => new Date(`${dateString}T00:00:00`);

const monthKeyFromDate = (dateString: string) => {
  const date = safeDate(dateString);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const getMonthLabel = (monthKey: string) => {
  const [year, month] = monthKey.split("-").map(Number);
  return monthFormatter.format(new Date(year, month - 1, 1));
};

const generateId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `exp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

const buildCsv = (expenses: Expense[]) => {
  const header = ["Date", "Amount", "Category", "Description"].join(",");
  const rows = expenses.map((expense) => {
    const escapedDescription = expense.description.replace(/"/g, '""');
    return [
      expense.date,
      expense.amount.toFixed(2),
      expense.category,
      `"${escapedDescription}"`,
    ].join(",");
  });
  return [header, ...rows].join("\n");
};

export default function ExpenseApp() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [form, setForm] = useState<FormState>({
    date: getTodayString(),
    amount: "",
    category: "Food",
    description: "",
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    category: "All",
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Expense[];
        setExpenses(parsed);
      }
    } catch (error) {
      setStorageError("We could not load your saved expenses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch (error) {
      setStorageError("We could not save your latest changes.");
    }
  }, [expenses, loading]);

  const resetForm = () => {
    setForm({
      date: getTodayString(),
      amount: "",
      category: "Food",
      description: "",
    });
    setEditingId(null);
    setFormErrors({});
  };

  const validateForm = () => {
    const errors: FormErrors = {};
    if (!form.date) {
      errors.date = "Select a date.";
    }
    const amount = Number(form.amount);
    if (!form.amount || Number.isNaN(amount)) {
      errors.amount = "Enter a valid amount.";
    } else if (amount <= 0) {
      errors.amount = "Amount must be greater than 0.";
    }
    if (!form.description.trim()) {
      errors.description = "Add a short description.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    const amount = Number(form.amount);
    const now = new Date().toISOString();

    setExpenses((prev) => {
      if (editingId) {
        return prev.map((expense) =>
          expense.id === editingId
            ? {
                ...expense,
                date: form.date,
                amount,
                category: form.category,
                description: form.description.trim(),
                updatedAt: now,
              }
            : expense
        );
      }

      return [
        {
          id: generateId(),
          date: form.date,
          amount,
          category: form.category,
          description: form.description.trim(),
          createdAt: now,
        },
        ...prev,
      ];
    });

    resetForm();
    setSaving(false);
  };

  const handleEdit = (expense: Expense) => {
    setEditingId(expense.id);
    setForm({
      date: expense.date,
      amount: expense.amount.toString(),
      category: expense.category,
      description: expense.description,
    });
    setFormErrors({});
  };

  const handleDelete = (expenseId: string) => {
    const expense = expenses.find((item) => item.id === expenseId);
    if (!expense) return;
    if (!window.confirm(`Delete "${expense.description}"?`)) return;
    setDeletingId(expenseId);
    setExpenses((prev) => prev.filter((item) => item.id !== expenseId));
    setDeletingId(null);
  };

  const handleExport = () => {
    if (!expenses.length) return;
    setExporting(true);
    const csv = buildCsv(expenses);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  const filteredExpenses = useMemo(() => {
    let list = [...expenses];
    if (filters.search.trim()) {
      const term = filters.search.toLowerCase();
      list = list.filter(
        (expense) =>
          expense.description.toLowerCase().includes(term) ||
          expense.category.toLowerCase().includes(term)
      );
    }
    if (filters.category !== "All") {
      list = list.filter((expense) => expense.category === filters.category);
    }
    if (filters.startDate) {
      const start = safeDate(filters.startDate);
      list = list.filter((expense) => safeDate(expense.date) >= start);
    }
    if (filters.endDate) {
      const end = safeDate(filters.endDate);
      list = list.filter((expense) => safeDate(expense.date) <= end);
    }
    list.sort(
      (a, b) => safeDate(b.date).getTime() - safeDate(a.date).getTime()
    );
    return list;
  }, [expenses, filters]);

  const totalSpend = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const currentMonthKey = monthKeyFromDate(getTodayString());
  const currentMonthSpend = useMemo(
    () =>
      expenses
        .filter((item) => monthKeyFromDate(item.date) === currentMonthKey)
        .reduce((sum, item) => sum + item.amount, 0),
    [expenses, currentMonthKey]
  );

  const categoryTotals = useMemo(() => {
    return expenses.reduce<Record<Category, number>>((totals, expense) => {
      totals[expense.category] += expense.amount;
      return totals;
    }, {
      Food: 0,
      Transportation: 0,
      Entertainment: 0,
      Shopping: 0,
      Bills: 0,
      Other: 0,
    });
  }, [expenses]);

  const topCategories = useMemo(() => {
    return Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [categoryTotals]);

  const monthlyTotals = useMemo(() => {
    const months: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
    }
    const totals = months.map((monthKey) => ({
      key: monthKey,
      label: getMonthLabel(monthKey),
      value: expenses
        .filter((item) => monthKeyFromDate(item.date) === monthKey)
        .reduce((sum, item) => sum + item.amount, 0),
    }));
    return totals;
  }, [expenses]);

  const maxCategoryValue = Math.max(...Object.values(categoryTotals), 1);
  const maxMonthlyValue = Math.max(...monthlyTotals.map((item) => item.value), 1);

  return (
    <div className="min-h-screen px-6 pb-20 pt-12 text-slate-900">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <header className="flex flex-col gap-6 rounded-3xl border border-white/60 bg-white/70 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.12)] backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">
                Expense Tracker
              </p>
              <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
                Take control of your spending with clarity.
              </h1>
              <p className="max-w-2xl text-base text-slate-600">
                Track expenses, spot trends, and keep your budget on course. All data lives locally in your browser for this demo.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting || !expenses.length}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? "Exporting..." : "Export CSV"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                {editingId ? "Cancel edit" : "New expense"}
              </button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Total spending
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatAmount(totalSpend)}
              </p>
              <p className="text-sm text-slate-500">Across {expenses.length} expenses</p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                This month
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatAmount(currentMonthSpend)}
              </p>
              <p className="text-sm text-slate-500">{getMonthLabel(currentMonthKey)}</p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Top category
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {topCategories[0]?.[0] ?? "No data"}
              </p>
              <p className="text-sm text-slate-500">
                {topCategories[0] ? formatAmount(topCategories[0][1]) : "Add expenses to see insights."}
              </p>
            </div>
          </div>
        </header>

        {storageError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {storageError}
          </div>
        )}

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">Add an expense</h2>
                  <p className="text-sm text-slate-500">
                    {editingId ? "Update the selected expense." : "Log a new purchase or bill."}
                  </p>
                </div>
                {editingId && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
                    Editing
                  </span>
                )}
              </div>
              <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    Date
                    <input
                      type="date"
                      value={form.date}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, date: event.target.value }))
                      }
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 ${
                        formErrors.date ? "border-rose-400" : "border-slate-200"
                      }`}
                    />
                    {formErrors.date && (
                      <span className="text-xs text-rose-500">{formErrors.date}</span>
                    )}
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    Amount
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={form.amount}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, amount: event.target.value }))
                      }
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 ${
                        formErrors.amount ? "border-rose-400" : "border-slate-200"
                      }`}
                    />
                    {formErrors.amount && (
                      <span className="text-xs text-rose-500">{formErrors.amount}</span>
                    )}
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    Category
                    <select
                      value={form.category}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          category: event.target.value as Category,
                        }))
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400"
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    Description
                    <input
                      type="text"
                      placeholder="Groceries, rideshare, streaming..."
                      value={form.description}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          description: event.target.value,
                        }))
                      }
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 ${
                        formErrors.description ? "border-rose-400" : "border-slate-200"
                      }`}
                    />
                    {formErrors.description && (
                      <span className="text-xs text-rose-500">{formErrors.description}</span>
                    )}
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : editingId ? "Save changes" : "Add expense"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="inline-flex items-center justify-center rounded-full border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">Expense list</h2>
                  <p className="text-sm text-slate-500">Filter and manage all expenses.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={filters.search}
                    onChange={(event) =>
                      setFilters((prev) => ({
                        ...prev,
                        search: event.target.value,
                      }))
                    }
                    placeholder="Search description or category"
                    className="w-full rounded-full border border-slate-200 px-4 py-2 text-sm outline-none transition focus:border-slate-400 sm:w-64"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-4">
                <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Category
                  <select
                    value={filters.category}
                    onChange={(event) =>
                      setFilters((prev) => ({
                        ...prev,
                        category: event.target.value as FilterState["category"],
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
                  >
                    <option value="All">All</option>
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Start date
                  <input
                    type="date"
                    value={filters.startDate}
                    onChange={(event) =>
                      setFilters((prev) => ({
                        ...prev,
                        startDate: event.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  End date
                  <input
                    type="date"
                    value={filters.endDate}
                    onChange={(event) =>
                      setFilters((prev) => ({
                        ...prev,
                        endDate: event.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setFilters({ search: "", category: "All", startDate: "", endDate: "" })
                  }
                  className="mt-auto inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5"
                >
                  Reset filters
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {loading && (
                  <div className="space-y-3">
                    {[1, 2, 3].map((item) => (
                      <div
                        key={item}
                        className="h-20 animate-pulse rounded-2xl border border-slate-100 bg-slate-100/70"
                      />
                    ))}
                  </div>
                )}

                {!loading && filteredExpenses.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
                    No expenses match these filters. Try adjusting the date range or category.
                  </div>
                )}

                {!loading &&
                  filteredExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-sm transition hover:-translate-y-0.5"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {expense.description}
                          </p>
                          <p className="text-xs text-slate-500">
                            {dateFormatter.format(safeDate(expense.date))} · {expense.category}
                          </p>
                        </div>
                        <div className="text-lg font-semibold text-slate-900">
                          {formatAmount(expense.amount)}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(expense)}
                          className="rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 transition hover:-translate-y-0.5"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(expense.id)}
                          disabled={deletingId === expense.id}
                          className="rounded-full border border-rose-200 px-4 py-1.5 text-xs font-semibold text-rose-600 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingId === expense.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur">
              <h2 className="font-display text-xl font-semibold text-slate-900">Spending by category</h2>
              <p className="text-sm text-slate-500">A quick look at where your money goes.</p>
              <div className="mt-6 space-y-3">
                {Object.entries(categoryTotals).map(([category, value]) => (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm text-slate-600">
                      <span>{category}</span>
                      <span className="font-semibold text-slate-900">
                        {formatAmount(value)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-slate-900 via-slate-700 to-slate-500"
                        style={{ width: `${(value / maxCategoryValue) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur">
              <h2 className="font-display text-xl font-semibold text-slate-900">Last 6 months</h2>
              <p className="text-sm text-slate-500">Monthly spending trend.</p>
              <div className="mt-6 flex items-end gap-3">
                {monthlyTotals.map((month) => (
                  <div key={month.key} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-32 w-full items-end">
                      <div
                        className="w-full rounded-full bg-gradient-to-t from-slate-900 via-slate-700 to-slate-500"
                        style={{ height: `${(month.value / maxMonthlyValue) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-500">
                      {month.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 text-sm text-slate-600">
                Highest month: {getMonthLabel(monthlyTotals.reduce((top, current) => (current.value > top.value ? current : top), monthlyTotals[0]).key)}
              </div>
            </div>

            <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur">
              <h2 className="font-display text-xl font-semibold text-slate-900">Top categories</h2>
              <p className="text-sm text-slate-500">Biggest spending buckets right now.</p>
              <div className="mt-4 space-y-3">
                {topCategories.map(([category, value]) => (
                  <div
                    key={category}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-slate-700">{category}</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatAmount(value)}
                    </span>
                  </div>
                ))}
                {topCategories.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                    Add expenses to unlock insights.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
