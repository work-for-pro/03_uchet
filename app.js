const STORAGE_KEY = "family-budget-records";

const CATEGORIES = {
  доход: ["Зарплата", "Премия", "Другой доход"],
  расход: ["Продукты", "Жильё", "Транспорт", "Здоровье", "Образование", "Развлечения", "Прочее"],
};

const form = document.getElementById("entry-form");
const dateInput = document.getElementById("date");
const datePicker = document.getElementById("date-picker");
const datePickerButton = document.getElementById("date-picker-button");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const messageEl = document.getElementById("form-message");
const recordsBody = document.getElementById("records");
const emptyList = document.getElementById("empty-list");
const recordsWrap = document.getElementById("records-wrap");
const searchInput = document.getElementById("search");
const searchAllInput = document.getElementById("search-all");
const monthInput = document.getElementById("month");
const formTitle = document.getElementById("form-title");
const submitButton = document.getElementById("submit-button");
const submitWrap = document.getElementById("submit-wrap");
const cancelEditButton = document.getElementById("cancel-edit");
let editingId = null;
const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const totalBalanceEl = document.getElementById("total-balance");
const fillExampleButton = document.getElementById("fill-example");

const EXAMPLE_RECORDS = [
  { day: "03", type: "доход", category: "Зарплата", amount: 80000 },
  { day: "05", type: "расход", category: "Жильё", amount: 25000 },
  { day: "08", type: "расход", category: "Продукты", amount: 12400.5 },
  { day: "12", type: "расход", category: "Транспорт", amount: 3200 },
  { day: "18", type: "доход", category: "Другой доход", amount: 1500 },
];

function createRecordId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    let changed = false;
    for (const record of parsed) {
      if (!record.id) {
        record.id = createRecordId();
        changed = true;
      }
    }
    if (changed) {
      saveRecords(parsed);
    }
    return parsed;
  } catch (error) {
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function showMessage(text) {
  messageEl.hidden = false;
  messageEl.textContent = text;
}

function clearMessage() {
  messageEl.hidden = true;
  messageEl.textContent = "";
}

function parseAmount(value) {
  const normalized = String(value).trim().replace(",", ".");
  if (!normalized) {
    return { ok: false, reason: "missing" };
  }
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return { ok: false, reason: "invalid" };
  }
  const amount = Number(normalized);
  if (!Number.isFinite(amount)) {
    return { ok: false, reason: "invalid" };
  }
  if (amount <= 0) {
    return { ok: false, reason: "not-positive" };
  }
  return { ok: true, amount };
}

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function formatDate(isoDate) {
  const [year, month, day] = String(isoDate).split("-");
  if (!year || !month || !day) {
    return isoDate;
  }
  return `${day}.${month}.${year}`;
}

function parseDisplayDate(value) {
  const match = String(value).trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) {
    return null;
  }
  const isoDate = `${match[3]}-${match[2]}-${match[1]}`;
  return isValidIsoDate(isoDate) ? isoDate : null;
}

function readFormIsoDate() {
  const raw = dateInput.value.trim();
  if (!raw) {
    return todayIsoDate();
  }
  const displayDate = parseDisplayDate(raw);
  if (displayDate) {
    return displayDate;
  }
  if (isValidIsoDate(raw)) {
    return raw;
  }
  return null;
}

function todayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setDefaultDate() {
  const today = todayIsoDate();
  dateInput.value = formatDate(today);
  datePicker.value = today;
}

function defaultCategoryForType(type) {
  if (type === "доход") {
    return "Зарплата";
  }
  if (type === "расход") {
    return "Продукты";
  }
  return "";
}

function setDefaultTypeAndCategory() {
  typeInput.value = "расход";
  fillCategoryOptions("расход");
  categoryInput.value = defaultCategoryForType("расход");
}

function categoriesForType(type) {
  return CATEGORIES[type] || [];
}

function fillCategoryOptions(type) {
  const selected = categoryInput.value;
  const categories = categoriesForType(type);
  categoryInput.replaceChildren();

  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryInput.append(option);
  }

  if (categories.includes(selected)) {
    categoryInput.value = selected;
  } else {
    categoryInput.value = defaultCategoryForType(type);
  }
}

function formatType(type) {
  if (type === "доход") {
    return "Доход";
  }
  if (type === "расход") {
    return "Расход";
  }
  return type;
}

function validateForm() {
  const category = categoryInput.value;
  const type = typeInput.value;
  const amountResult = parseAmount(amountInput.value);

  if (!readFormIsoDate()) {
    return "Укажите дату в формате дд.мм.гггг.";
  }
  if (!type) {
    return "Выберите Доход или Расход.";
  }
  if (type !== "доход" && type !== "расход") {
    return "Нужно выбрать Доход или Расход.";
  }
  if (!category) {
    return "Выберите категорию.";
  }
  if (!categoriesForType(type).includes(category)) {
    return "Категория не подходит к выбранному Доход/Расход.";
  }
  if (!amountResult.ok) {
    if (amountResult.reason === "missing") {
      return "Укажите сумму.";
    }
    if (amountResult.reason === "not-positive") {
      return "Сумма должна быть числом больше нуля.";
    }
    return "Сумма должна быть числом.";
  }
  return null;
}

function formatAmount(amount) {
  return Number(amount).toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatAmountForInput(amount) {
  return Number(amount).toFixed(2).replace(".", ",");
}

function updateSubmitButtonState() {
  const amountEmpty = amountInput.value.trim() === "";
  submitButton.disabled = amountEmpty;
  submitWrap.classList.toggle("is-disabled", amountEmpty);
}

function resetFormToDefaults() {
  form.reset();
  setDefaultTypeAndCategory();
  setDefaultDate();
  updateSubmitButtonState();
}

function stopEditing() {
  editingId = null;
  formTitle.textContent = "Новая запись";
  submitButton.textContent = "Добавить запись";
  cancelEditButton.hidden = true;
  clearMessage();
  resetFormToDefaults();
}

function startEdit(record) {
  editingId = record.id;
  formTitle.textContent = "Изменить запись";
  submitButton.textContent = "Сохранить";
  cancelEditButton.hidden = false;
  clearMessage();

  dateInput.value = formatDate(record.date);
  datePicker.value = record.date;
  typeInput.value = record.type;
  fillCategoryOptions(record.type);
  categoryInput.value = record.category;
  amountInput.value = formatAmountForInput(record.amount);
  updateSubmitButtonState();
  amountInput.focus();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function currentMonthValue() {
  return todayIsoDate().slice(0, 7);
}

function setDefaultMonth() {
  monthInput.value = currentMonthValue();
}

function recordsForSelectedMonth(records) {
  const month = monthInput.value;
  if (!month) {
    return [];
  }
  return records.filter((record) => String(record.date).startsWith(`${month}-`));
}

function renderMonthTotals(records) {
  let income = 0;
  let expense = 0;

  for (const record of recordsForSelectedMonth(records)) {
    const amount = Number(record.amount);
    if (!Number.isFinite(amount)) {
      continue;
    }
    if (record.type === "доход") {
      income += amount;
    } else if (record.type === "расход") {
      expense += amount;
    }
  }

  totalIncomeEl.textContent = formatAmount(income);
  totalExpenseEl.textContent = formatAmount(expense);
  totalBalanceEl.textContent = formatAmount(income - expense);
}

function refreshView(records) {
  renderRecords(records);
  renderMonthTotals(records);
}

function recordSearchText(record) {
  return [
    record.date,
    formatDate(record.date),
    record.category,
    String(record.amount),
    formatAmount(record.amount),
    record.type,
    formatType(record.type),
  ]
    .join(" ")
    .toLowerCase();
}

function recordsForList(records) {
  const query = searchInput.value.trim();
  if (searchAllInput.checked && query) {
    return records;
  }
  return recordsForSelectedMonth(records);
}

function filterRecords(records) {
  const scopedRecords = recordsForList(records);
  const query = searchInput.value.trim().toLowerCase();
  if (!query) {
    return scopedRecords;
  }
  return scopedRecords.filter((record) => recordSearchText(record).includes(query));
}

function renderRecords(records) {
  const visibleRecords = filterRecords(records);
  recordsBody.replaceChildren();

  if (records.length === 0) {
    emptyList.hidden = false;
    emptyList.textContent = "Пока нет записей.";
    recordsWrap.hidden = true;
    return;
  }

  if (visibleRecords.length === 0) {
    emptyList.hidden = false;
    emptyList.textContent = searchInput.value.trim()
      ? "Ничего не найдено."
      : "В этом месяце нет записей.";
    recordsWrap.hidden = true;
    return;
  }

  emptyList.hidden = true;
  recordsWrap.hidden = false;

  for (const record of visibleRecords) {
    const row = document.createElement("tr");

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(record.date);

    const categoryCell = document.createElement("td");
    categoryCell.textContent = record.category;

    const amountCell = document.createElement("td");
    amountCell.textContent = formatAmount(record.amount);

    const typeCell = document.createElement("td");
    typeCell.textContent = formatType(record.type);
    typeCell.className = record.type === "доход" ? "type-income" : "type-expense";

    const actionCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "row-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit-button";
    editButton.textContent = "Изменить";
    editButton.addEventListener("click", () => {
      startEdit(record);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Удалить";
    deleteButton.addEventListener("click", () => {
      deleteRecord(record.id);
    });

    actions.append(editButton, deleteButton);
    actionCell.append(actions);

    row.append(dateCell, categoryCell, amountCell, typeCell, actionCell);
    recordsBody.append(row);
  }
}

function deleteRecord(id) {
  if (!confirm("Точно удалить?")) {
    return;
  }

  const records = loadRecords().filter((record) => record.id !== id);
  saveRecords(records);
  if (editingId === id) {
    stopEditing();
  }
  refreshView(records);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!dateInput.value.trim()) {
    setDefaultDate();
  }
  if (!categoryInput.value) {
    categoryInput.value = defaultCategoryForType(typeInput.value);
  }

  const error = validateForm();
  if (error) {
    showMessage(error);
    return;
  }

  const amountResult = parseAmount(amountInput.value);
  const record = {
    id: editingId || createRecordId(),
    date: readFormIsoDate(),
    category: categoryInput.value,
    amount: amountResult.amount,
    type: typeInput.value,
  };

  try {
    const records = loadRecords();
    if (editingId) {
      const index = records.findIndex((item) => item.id === editingId);
      if (index === -1) {
        showMessage("Запись для изменения не найдена.");
        stopEditing();
        refreshView(loadRecords());
        return;
      }
      records[index] = record;
    } else {
      records.push(record);
    }
    saveRecords(records);
    searchInput.value = "";
    monthInput.value = String(record.date).slice(0, 7);
    refreshView(records);
  } catch (saveError) {
    showMessage("Не удалось сохранить запись в браузере.");
    return;
  }

  stopEditing();
});

typeInput.addEventListener("change", () => {
  fillCategoryOptions(typeInput.value);
  categoryInput.value = defaultCategoryForType(typeInput.value);
});

cancelEditButton.addEventListener("click", () => {
  stopEditing();
});

searchInput.addEventListener("input", () => {
  renderRecords(loadRecords());
});

searchAllInput.addEventListener("change", () => {
  renderRecords(loadRecords());
});

monthInput.addEventListener("change", () => {
  refreshView(loadRecords());
});

fillExampleButton.addEventListener("click", () => {
  const month = monthInput.value || currentMonthValue();
  if (!monthInput.value) {
    monthInput.value = month;
  }

  const records = loadRecords();
  for (const example of EXAMPLE_RECORDS) {
    records.push({
      id: createRecordId(),
      date: `${month}-${example.day}`,
      category: example.category,
      amount: example.amount,
      type: example.type,
    });
  }

  try {
    saveRecords(records);
    searchInput.value = "";
    refreshView(records);
  } catch (saveError) {
    showMessage("Не удалось сохранить запись в браузере.");
  }
});

const amountCommaKeys = new Set(["Ю", "ю", ">", "б", "<", "Б", "/", "?"]);
const amountFractionMaxDigits = 2;

function amountAllowsEditKey(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return true;
  }
  return [
    "Backspace",
    "Delete",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
    "Tab",
    "Enter",
    "Escape",
  ].includes(event.key);
}

function amountFractionLength(value) {
  const commaIndex = value.indexOf(",");
  if (commaIndex === -1) {
    return 0;
  }
  return value.length - commaIndex - 1;
}

function amountWouldExceedFraction(value, start, end, text) {
  const nextValue = `${value.slice(0, start)}${text}${value.slice(end)}`;
  return amountFractionLength(nextValue) > amountFractionMaxDigits;
}

function clampAmountFraction(value) {
  const commaIndex = value.indexOf(",");
  if (commaIndex === -1) {
    return value;
  }
  const fraction = value.slice(commaIndex + 1);
  if (fraction.length <= amountFractionMaxDigits) {
    return value;
  }
  return `${value.slice(0, commaIndex + 1)}${fraction.slice(0, amountFractionMaxDigits)}`;
}

function insertTextAtCursor(input, text) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  input.value = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`;
  const nextPos = start + text.length;
  input.setSelectionRange(nextPos, nextPos);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

amountInput.addEventListener("keydown", (event) => {
  if (amountAllowsEditKey(event)) {
    return;
  }

  const start = amountInput.selectionStart ?? amountInput.value.length;
  const end = amountInput.selectionEnd ?? start;

  if (amountCommaKeys.has(event.key)) {
    if (amountWouldExceedFraction(amountInput.value, start, end, ",")) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    insertTextAtCursor(amountInput, ",");
    return;
  }

  if (event.key.length === 1 && /^\d$/.test(event.key)) {
    if (amountWouldExceedFraction(amountInput.value, start, end, event.key)) {
      event.preventDefault();
    }
  }
});

amountInput.addEventListener("input", () => {
  let cursor = amountInput.selectionStart;
  if (amountInput.value.includes(".")) {
    amountInput.value = amountInput.value.replaceAll(".", ",");
  }
  const clamped = clampAmountFraction(amountInput.value);
  if (clamped !== amountInput.value) {
    amountInput.value = clamped;
    if (cursor !== null) {
      cursor = Math.min(cursor, amountInput.value.length);
      amountInput.setSelectionRange(cursor, cursor);
    }
  }
  updateSubmitButtonState();
});

datePickerButton.addEventListener("click", () => {
  if (typeof datePicker.showPicker === "function") {
    datePicker.showPicker();
  } else {
    datePicker.focus();
    datePicker.click();
  }
});

datePicker.addEventListener("change", () => {
  if (datePicker.value) {
    dateInput.value = formatDate(datePicker.value);
  }
});

dateInput.addEventListener("change", () => {
  const isoDate = parseDisplayDate(dateInput.value);
  datePicker.value = isoDate || "";
});

setDefaultTypeAndCategory();
setDefaultDate();
setDefaultMonth();
updateSubmitButtonState();
refreshView(loadRecords());
