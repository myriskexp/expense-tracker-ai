export type Lang = "en" | "es";

export type Category =
  | "Food"
  | "Transportation"
  | "Entertainment"
  | "Shopping"
  | "Bills"
  | "Other";

export const LANG_STORAGE_KEY = "expense-tracker:lang";

type Dict = {
  locale: string;
  appName: string;
  tagline: string;
  intro: string;
  currencyNote: string;
  languageLabel: string;
  exportCsv: string;
  exporting: string;
  newExpense: string;
  cancelEdit: string;
  totalSpending: string;
  acrossExpenses: (n: number) => string;
  thisMonth: string;
  topCategory: string;
  noData: string;
  addToSeeInsights: string;
  loadError: string;
  saveError: string;
  droppedRecords: (n: number) => string;
  addExpenseTitle: string;
  editHint: string;
  addHint: string;
  editing: string;
  date: string;
  amount: string;
  category: string;
  description: string;
  descriptionPlaceholder: string;
  errSelectDate: string;
  errValidAmount: string;
  errAmountPositive: string;
  errDescription: string;
  saving: string;
  saveChanges: string;
  addExpense: string;
  cancel: string;
  listTitle: string;
  listHint: string;
  searchPlaceholder: string;
  all: string;
  startDate: string;
  endDate: string;
  resetFilters: string;
  emptyList: string;
  edit: string;
  del: string;
  deleting: string;
  confirmDelete: (d: string) => string;
  byCategoryTitle: string;
  byCategoryHint: string;
  lastSixTitle: string;
  lastSixHint: string;
  outsideWindow: (n: number) => string;
  highestMonth: string;
  topCategoriesTitle: string;
  topCategoriesHint: string;
  topCategoriesEmpty: string;
  footer: string;
  categories: Record<Category, string>;
  csvHeader: string[];
};

export const DICT: Record<Lang, Dict> = {
  en: {
    locale: "en-US",
    appName: "Expense Tracker",
    tagline: "Take control of your spending with clarity.",
    intro:
      "Track expenses, spot trends, and keep your budget on course. All data stays in this browser only; nothing is sent to a server.",
    currencyNote: "All amounts are in US dollars (USD).",
    languageLabel: "Language",
    exportCsv: "Export CSV",
    exporting: "Exporting...",
    newExpense: "New expense",
    cancelEdit: "Cancel edit",
    totalSpending: "Total spending",
    acrossExpenses: (n) => `Across ${n} ${n === 1 ? "expense" : "expenses"}`,
    thisMonth: "This month",
    topCategory: "Top category",
    noData: "No data",
    addToSeeInsights: "Add expenses to see insights.",
    loadError: "We could not load your saved expenses.",
    saveError: "We could not save your latest changes.",
    droppedRecords: (n) =>
      `${n} saved ${n === 1 ? "record was" : "records were"} invalid and ignored.`,
    addExpenseTitle: "Add an expense",
    editHint: "Update the selected expense.",
    addHint: "Log a new purchase or bill.",
    editing: "Editing",
    date: "Date",
    amount: "Amount (USD)",
    category: "Category",
    description: "Description",
    descriptionPlaceholder: "Groceries, rideshare, streaming...",
    errSelectDate: "Select a date.",
    errValidAmount: "Enter a valid amount.",
    errAmountPositive: "Amount must be greater than 0.",
    errDescription: "Add a short description.",
    saving: "Saving...",
    saveChanges: "Save changes",
    addExpense: "Add expense",
    cancel: "Cancel",
    listTitle: "Expense list",
    listHint: "Filter and manage all expenses.",
    searchPlaceholder: "Search description or category",
    all: "All",
    startDate: "Start date",
    endDate: "End date",
    resetFilters: "Reset filters",
    emptyList:
      "No expenses match these filters. Try adjusting the date range or category.",
    edit: "Edit",
    del: "Delete",
    deleting: "Deleting...",
    confirmDelete: (d) => `Delete "${d}"?`,
    byCategoryTitle: "Spending by category",
    byCategoryHint: "A quick look at where your money goes.",
    lastSixTitle: "Last 6 months",
    lastSixHint: "Monthly spending trend, current month included.",
    outsideWindow: (n) =>
      `Only the last 6 months are drawn. ${n} ${n === 1 ? "expense falls" : "expenses fall"} outside this window and ${n === 1 ? "is" : "are"} not shown in the bars, though ${n === 1 ? "it counts" : "they count"} in the totals above.`,
    highestMonth: "Highest month",
    topCategoriesTitle: "Top categories",
    topCategoriesHint: "Biggest spending buckets right now.",
    topCategoriesEmpty: "Add expenses to unlock insights.",
    footer:
      "Engineering project by MyRiskExp, built with AI assistance under human direction and review. Data lives only in your browser.",
    categories: {
      Food: "Food",
      Transportation: "Transportation",
      Entertainment: "Entertainment",
      Shopping: "Shopping",
      Bills: "Bills",
      Other: "Other",
    },
    csvHeader: ["Date", "Amount (USD)", "Category", "Description"],
  },
  es: {
    locale: "es-CO",
    appName: "Control de gastos",
    tagline: "Toma el control de tus gastos con claridad.",
    intro:
      "Registra gastos, detecta tendencias y mantén tu presupuesto en curso. Los datos se quedan solo en este navegador; no se envía nada a un servidor.",
    currencyNote: "Todos los montos están en dólares estadounidenses (USD).",
    languageLabel: "Idioma",
    exportCsv: "Exportar CSV",
    exporting: "Exportando...",
    newExpense: "Nuevo gasto",
    cancelEdit: "Cancelar edición",
    totalSpending: "Gasto total",
    acrossExpenses: (n) => `En ${n} ${n === 1 ? "gasto" : "gastos"}`,
    thisMonth: "Este mes",
    topCategory: "Categoría principal",
    noData: "Sin datos",
    addToSeeInsights: "Agrega gastos para ver el análisis.",
    loadError: "No pudimos cargar tus gastos guardados.",
    saveError: "No pudimos guardar tus últimos cambios.",
    droppedRecords: (n) =>
      `${n} ${n === 1 ? "registro guardado era inválido y se ignoró" : "registros guardados eran inválidos y se ignoraron"}.`,
    addExpenseTitle: "Agregar un gasto",
    editHint: "Actualiza el gasto seleccionado.",
    addHint: "Registra una compra o una factura.",
    editing: "Editando",
    date: "Fecha",
    amount: "Monto (USD)",
    category: "Categoría",
    description: "Descripción",
    descriptionPlaceholder: "Mercado, transporte, streaming...",
    errSelectDate: "Selecciona una fecha.",
    errValidAmount: "Ingresa un monto válido.",
    errAmountPositive: "El monto debe ser mayor que 0.",
    errDescription: "Agrega una descripción corta.",
    saving: "Guardando...",
    saveChanges: "Guardar cambios",
    addExpense: "Agregar gasto",
    cancel: "Cancelar",
    listTitle: "Lista de gastos",
    listHint: "Filtra y gestiona todos los gastos.",
    searchPlaceholder: "Buscar por descripción o categoría",
    all: "Todas",
    startDate: "Fecha inicial",
    endDate: "Fecha final",
    resetFilters: "Limpiar filtros",
    emptyList:
      "Ningún gasto coincide con estos filtros. Ajusta el rango de fechas o la categoría.",
    edit: "Editar",
    del: "Eliminar",
    deleting: "Eliminando...",
    confirmDelete: (d) => `¿Eliminar "${d}"?`,
    byCategoryTitle: "Gasto por categoría",
    byCategoryHint: "Una mirada rápida a dónde va tu dinero.",
    lastSixTitle: "Últimos 6 meses",
    lastSixHint: "Tendencia mensual de gasto, incluido el mes actual.",
    outsideWindow: (n) =>
      `Solo se dibujan los últimos 6 meses. ${n} ${n === 1 ? "gasto queda fuera de esta ventana y no aparece" : "gastos quedan fuera de esta ventana y no aparecen"} en las barras, aunque ${n === 1 ? "sí cuenta" : "sí cuentan"} en los totales de arriba.`,
    highestMonth: "Mes más alto",
    topCategoriesTitle: "Categorías principales",
    topCategoriesHint: "Los mayores rubros de gasto ahora mismo.",
    topCategoriesEmpty: "Agrega gastos para desbloquear el análisis.",
    footer:
      "Proyecto de ingeniería de MyRiskExp, construido con asistencia de IA bajo dirección y revisión humanas. Los datos viven solo en tu navegador.",
    categories: {
      Food: "Comida",
      Transportation: "Transporte",
      Entertainment: "Entretenimiento",
      Shopping: "Compras",
      Bills: "Facturas",
      Other: "Otros",
    },
    csvHeader: ["Fecha", "Monto (USD)", "Categoría", "Descripción"],
  },
};
