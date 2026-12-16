"use client";

import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import logo from "@/assets/myriskexp-logo.png";
import { Category, DICT, LANG_STORAGE_KEY, Lang } from "@/lib/i18n";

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

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Local calendar date (not UTC), so the evening in Bogota is still "today".
const toLocalDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;

const getTodayString = () => toLocalDateString(new Date());

const safeDate = (dateString: string) => new Date(`${dateString}T00:00:00`);

const isValidDateString = (value: unknown): value is string => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = safeDate(value);
  return !Number.isNaN(date.getTime()) && toLocalDateString(date) === value;
};

const isCategory = (value: unknown): value is Category =>
  typeof value === "string" && (CATEGORIES as string[]).includes(value);

// Keeps only records with the exact shape and types the app relies on.
const parseStoredExpenses = (raw: unknown) => {
  if (!Array.isArray(raw)) return { valid: [] as Expense[], dropped: 1 };
  const seen = new Set<string>();
  const valid: Expense[] = [];
  let dropped = 0;
  for (const item of raw) {
    const record = item as Record<string, unknown> | null;
    const ok =
      record !== null &&
      typeof record === "object" &&
      typeof record.id === "string" &&
      record.id.length > 0 &&
      !seen.has(record.id) &&
      isValidDateString(record.date) &&
      typeof record.amount === "number" &&
      Number.isFinite(record.amount) &&
      record.amount > 0 &&
      isCategory(record.category) &&
      typeof record.description === "string" &&
      record.description.trim().length > 0 &&
      typeof record.createdAt === "string" &&
      (record.updatedAt === undefined || typeof record.updatedAt === "string");
    if (!ok) {
      dropped += 1;
      continue;
    }
    seen.add(record.id as string);
    valid.push({
      id: record.id as string,
      date: record.date as string,
      amount: record.amount as number,
      category: record.category as Category,
      description: record.description as string,
      createdAt: record.createdAt as string,
      ...(typeof record.updatedAt === "string"
        ? { updatedAt: record.updatedAt }
        : {}),
    });
  }
  return { valid, dropped };
};

const monthKeyFromDate = (dateString: string) => dateString.slice(0, 7);

const generateId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `exp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

const buildCsv = (expenses: Expense[], header: string[]) => {
  const rows = expenses.map((expense) => {
    const escapedDescription = expense.description.replace(/"/g, '""');
    return [
      expense.date,
      expense.amount.toFixed(2),
      expense.category,
      `"${escapedDescription}"`,
    ].join(",");
  });
  return [header.join(","), ...rows].join("\n");
};

export default function ExpenseApp() {
  const [lang, setLang] = useState<Lang>("en");
  const t = DICT[lang];

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [droppedCount, setDroppedCount] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [form, setForm] = useState<FormState>({
    date: "",
    amount: "",
    category: "Food",
    description: "",
  });
  // Error keys are stored so messages follow the selected language.
  const [errorKeys, setErrorKeys] = useState<
    Partial<Record<keyof FormState, "date" | "amount" | "positive" | "description">>
  >({});

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    category: "All",
    startDate: "",
    endDate: "",
  });

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat(t.locale, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }),
    [t.locale]
  );
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(t.locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [t.locale]
  );
  const monthFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(t.locale, { month: "short", year: "2-digit" }),
    [t.locale]
  );

  const formatAmount = (amount: number) => currencyFormatter.format(amount);
  const getMonthLabel = (monthKey: string) => {
    const [year, month] = monthKey.split("-").map(Number);
    return monthFormatter.format(new Date(year, month - 1, 1));
  };

  useEffect(() => {
    // Browser-only storage is read after mount so server and client markup match.
    setForm((prev) => ({ ...prev, date: getTodayString() }));
    try {
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === "en" || savedLang === "es") setLang(savedLang);
    } catch {
      // Language preference is optional.
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const { valid, dropped } = parseStoredExpenses(JSON.parse(saved));
        setExpenses(valid);
        setDroppedCount(dropped);
      }
    } catch {
      setStorageError("load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch {
      setStorageError("save");
    }
  }, [expenses, loading]);

  const changeLang = (next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Language preference is optional.
    }
  };

  const resetForm = () => {
    setForm({
      date: getTodayString(),
      amount: "",
      category: "Food",
      description: "",
    });
    setEditingId(null);
    setErrorKeys({});
  };

  const validateForm = () => {
    const keys: typeof errorKeys = {};
    if (!isValidDateString(form.date)) {
      keys.date = "date";
    }
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount)) {
      keys.amount = "amount";
    } else if (amount <= 0) {
      keys.amount = "positive";
    }
    if (!form.description.trim()) {
      keys.description = "description";
    }
    setErrorKeys(keys);
    return Object.keys(keys).length === 0;
  };

  const errorText = (field: keyof FormState) => {
    const key = errorKeys[field];
    if (!key) return undefined;
    if (key === "date") return t.errSelectDate;
    if (key === "amount") return t.errValidAmount;
    if (key === "positive") return t.errAmountPositive;
    return t.errDescription;
  };
  const hasError = (field: keyof FormState) =>
    Boolean(errorKeys[field]);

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
    setErrorKeys({});
  };

  const handleDelete = (expenseId: string) => {
    const expense = expenses.find((item) => item.id === expenseId);
    if (!expense) return;
    if (!window.confirm(t.confirmDelete(expense.description))) return;
    setDeletingId(expenseId);
    setExpenses((prev) => prev.filter((item) => item.id !== expenseId));
    setDeletingId(null);
  };

  const handleExport = () => {
    if (!expenses.length) return;
    setExporting(true);
    const csv = buildCsv(expenses, t.csvHeader);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${getTodayString()}.csv`;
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
          expense.category.toLowerCase().includes(term) ||
          DICT[lang].categories[expense.category].toLowerCase().includes(term)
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
  }, [expenses, filters, lang]);

  const totalSpend = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const currentMonthKey = monthKeyFromDate(toLocalDateString(new Date()));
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
    return (Object.entries(categoryTotals) as [Category, number][])
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [categoryTotals]);

  const monthlyWindow = useMemo(() => {
    const months: string[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      );
    }
    const totals = months.map((monthKey) => ({
      key: monthKey,
      value: expenses
        .filter((item) => monthKeyFromDate(item.date) === monthKey)
        .reduce((sum, item) => sum + item.amount, 0),
    }));
    const outside = expenses.filter(
      (item) => !months.includes(monthKeyFromDate(item.date))
    ).length;
    return { totals, outside };
  }, [expenses]);

  const monthlyTotals = monthlyWindow.totals;
  const maxCategoryValue = Math.max(...Object.values(categoryTotals), 1);
  const maxMonthlyValue = Math.max(...monthlyTotals.map((item) => item.value), 1);
  const topMonth = monthlyTotals.reduce((top, current) =>
    current.value > top.value ? current : top
  );

  const storageMessage =
    storageError === "load"
      ? t.loadError
      : storageError === "save"
        ? t.saveError
        : null;

  const cardClass =
    "rounded-3xl border border-white/60 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur";

  return (
    <div className="min-h-screen px-4 pb-20 pt-8 text-slate-900 sm:px-6 sm:pt-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <header className="flex flex-col gap-6 rounded-3xl border border-white/60 bg-white/70 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.12)] backdrop-blur sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <a
              href="https://github.com/myriskexp"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center"
            >
              <Image
                src={logo}
                alt="MyRiskExp"
                className="h-12 w-auto"
                height={48}
                priority
              />
            </a>
            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex rounded-full border border-slate-200 bg-white p-1 text-xs font-semibold"
            >
              {(["en", "es"] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => changeLang(code)}
                  aria-pressed={lang === code}
                  className={`rounded-full px-3 py-1.5 transition ${
                    lang === code
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">
                {t.appName}
              </p>
              <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
                {t.tagline}
              </h1>
              <p className="max-w-2xl text-base text-slate-600">{t.intro}</p>
              <p className="text-sm font-medium text-slate-500">{t.currencyNote}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting || !expenses.length}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exporting ? t.exporting : t.exportCsv}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                {editingId ? t.cancelEdit : t.newExpense}
              </button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                {t.totalSpending}
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatAmount(totalSpend)}
              </p>
              <p className="text-sm text-slate-500">
                {t.acrossExpenses(expenses.length)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                {t.thisMonth}
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {formatAmount(currentMonthSpend)}
              </p>
              <p className="text-sm text-slate-500">{getMonthLabel(currentMonthKey)}</p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                {t.topCategory}
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                {topCategories[0] ? t.categories[topCategories[0][0]] : t.noData}
              </p>
              <p className="text-sm text-slate-500">
                {topCategories[0] ? formatAmount(topCategories[0][1]) : t.addToSeeInsights}
              </p>
            </div>
          </div>
        </header>

        {storageMessage && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {storageMessage}
          </div>
        )}
        {droppedCount > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {t.droppedRecords(droppedCount)}
          </div>
        )}

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className={cardClass}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">{t.addExpenseTitle}</h2>
                  <p className="text-sm text-slate-500">
                    {editingId ? t.editHint : t.addHint}
                  </p>
                </div>
                {editingId && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
                    {t.editing}
                  </span>
                )}
              </div>
              <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    {t.date}
                    <input
                      type="date"
                      value={form.date}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, date: event.target.value }))
                      }
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 ${
                        hasError("date") ? "border-rose-400" : "border-slate-200"
                      }`}
                    />
                    {errorText("date") && (
                      <span className="text-xs text-rose-500">{errorText("date")}</span>
                    )}
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    {t.amount}
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={form.amount}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, amount: event.target.value }))
                      }
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 ${
                        hasError("amount") ? "border-rose-400" : "border-slate-200"
                      }`}
                    />
                    {errorText("amount") && (
                      <span className="text-xs text-rose-500">{errorText("amount")}</span>
                    )}
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    {t.category}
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
                          {t.categories[category]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                    {t.description}
                    <input
                      type="text"
                      placeholder={t.descriptionPlaceholder}
                      value={form.description}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          description: event.target.value,
                        }))
                      }
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 ${
                        hasError("description") ? "border-rose-400" : "border-slate-200"
                      }`}
                    />
                    {errorText("description") && (
                      <span className="text-xs text-rose-500">{errorText("description")}</span>
                    )}
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? t.saving : editingId ? t.saveChanges : t.addExpense}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="inline-flex items-center justify-center rounded-full border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5"
                    >
                      {t.cancel}
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className={cardClass}>
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">{t.listTitle}</h2>
                  <p className="text-sm text-slate-500">{t.listHint}</p>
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
                    placeholder={t.searchPlaceholder}
                    className="w-full rounded-full border border-slate-200 px-4 py-2 text-sm outline-none transition focus:border-slate-400 sm:w-64"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-4">
                <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {t.category}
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
                    <option value="All">{t.all}</option>
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {t.categories[category]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {t.startDate}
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
                  {t.endDate}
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
                  {t.resetFilters}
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
                    {t.emptyList}
                  </div>
                )}

                {!loading &&
                  filteredExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white px-5 py-4 shadow-sm transition hover:-translate-y-0.5"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-slate-900">
                            {expense.description}
                          </p>
                          <p className="text-xs text-slate-500">
                            {dateFormatter.format(safeDate(expense.date))} · {t.categories[expense.category]}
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
                          {t.edit}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(expense.id)}
                          disabled={deletingId === expense.id}
                          className="rounded-full border border-rose-200 px-4 py-1.5 text-xs font-semibold text-rose-600 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingId === expense.id ? t.deleting : t.del}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className={cardClass}>
              <h2 className="font-display text-xl font-semibold text-slate-900">{t.byCategoryTitle}</h2>
              <p className="text-sm text-slate-500">{t.byCategoryHint}</p>
              <div className="mt-6 space-y-3">
                {CATEGORIES.map((category) => {
                  const value = categoryTotals[category];
                  return (
                    <div key={category} className="space-y-1">
                      <div className="flex items-center justify-between text-sm text-slate-600">
                        <span>{t.categories[category]}</span>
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
                  );
                })}
              </div>
            </div>

            <div className={cardClass}>
              <h2 className="font-display text-xl font-semibold text-slate-900">{t.lastSixTitle}</h2>
              <p className="text-sm text-slate-500">{t.lastSixHint}</p>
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
                      {getMonthLabel(month.key)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 text-sm text-slate-600">
                {t.highestMonth}:{" "}
                {topMonth.value > 0 ? getMonthLabel(topMonth.key) : "—"}
              </div>
              {monthlyWindow.outside > 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  {t.outsideWindow(monthlyWindow.outside)}
                </p>
              )}
            </div>

            <div className={cardClass}>
              <h2 className="font-display text-xl font-semibold text-slate-900">{t.topCategoriesTitle}</h2>
              <p className="text-sm text-slate-500">{t.topCategoriesHint}</p>
              <div className="mt-4 space-y-3">
                {topCategories.map(([category, value]) => (
                  <div
                    key={category}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-slate-700">{t.categories[category]}</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {formatAmount(value)}
                    </span>
                  </div>
                ))}
                {topCategories.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
                    {t.topCategoriesEmpty}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <footer className="text-center text-xs text-slate-500">{t.footer}</footer>
      </div>
    </div>
  );
}
