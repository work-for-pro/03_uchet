const STORAGE_KEY = "family-budget-records";

const CATEGORIES = {
  доход: ["Зарплата", "Премия", "Другой доход"],
  расход: ["Продукты", "Жильё", "Транспорт", "Здоровье", "Образование", "Развлечения", "Прочее"],
};

const form = document.getElementById("entry-form");
const dateInput = document.getElementById("date");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const messageEl = document.getElementById("form-message");
const recordsBody = document.getElementById("records");
const emptyList = document.getElementById("empty-list");
const recordsWrap = document.getElementById("records-wrap");
const searchInput = document.getElementById("search");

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

function categoriesForType(type) {
  return CATEGORIES[type] || [];
}

function fillCategoryOptions(type) {
  const selected = categoryInput.value;
  categoryInput.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "— не выбрана —";
  categoryInput.append(placeholder);

  for (const category of categoriesForType(type)) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryInput.append(option);
  }

  if (categoriesForType(type).includes(selected)) {
    categoryInput.value = selected;
  } else {
    categoryInput.value = "";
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
  const date = dateInput.value.trim();
  const category = categoryInput.value;
  const type = typeInput.value;
  const amountResult = parseAmount(amountInput.value);

  if (!date) {
    return "Укажите дату.";
  }
  if (!isValidIsoDate(date)) {
    return "Укажите корректную дату.";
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
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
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

function filterRecords(records) {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) {
    return records;
  }
  return records.filter((record) => recordSearchText(record).includes(query));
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
    emptyList.textContent = "Ничего не найдено.";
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
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Удалить";
    deleteButton.addEventListener("click", () => {
      deleteRecord(record.id);
    });
    actionCell.append(deleteButton);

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
  renderRecords(records);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const error = validateForm();
  if (error) {
    showMessage(error);
    return;
  }

  const amountResult = parseAmount(amountInput.value);
  const record = {
    id: createRecordId(),
    date: dateInput.value.trim(),
    category: categoryInput.value,
    amount: amountResult.amount,
    type: typeInput.value,
  };

  const records = loadRecords();
  records.push(record);
  saveRecords(records);
  renderRecords(records);
  clearMessage();
  form.reset();
  fillCategoryOptions("");
});

typeInput.addEventListener("change", () => {
  categoryInput.value = "";
  fillCategoryOptions(typeInput.value);
});

searchInput.addEventListener("input", () => {
  renderRecords(loadRecords());
});

fillCategoryOptions(typeInput.value);
renderRecords(loadRecords());
