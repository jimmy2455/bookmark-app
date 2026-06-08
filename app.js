const STORAGE_KEY = "bookmark-manager-items";

const form = document.querySelector("#bookmarkForm");
const titleInput = document.querySelector("#titleInput");
const urlInput = document.querySelector("#urlInput");
const categoryInput = document.querySelector("#categoryInput");
const searchInput = document.querySelector("#searchInput");
const categoryFilter = document.querySelector("#categoryFilter");
const bookmarkList = document.querySelector("#bookmarkList");
const emptyState = document.querySelector("#emptyState");
const bookmarkCount = document.querySelector("#bookmarkCount");
const formMessage = document.querySelector("#formMessage");
const formTitle = document.querySelector("#formTitle");
const submitButton = document.querySelector("#submitButton");
const clearFormButton = document.querySelector("#clearFormButton");

let bookmarks = loadBookmarks();
let editingBookmarkId = null;

function loadBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveBookmarks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
}

function normalizeUrl(url) {
  const trimmedUrl = url.trim();
  if (/^https?:\/\//i.test(trimmedUrl)) {
    return trimmedUrl;
  }
  return `https://${trimmedUrl}`;
}

function showMessage(message, type = "success") {
  formMessage.textContent = message;
  formMessage.classList.toggle("error", type === "error");
}

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function resetFormState() {
  editingBookmarkId = null;
  form.reset();
  formTitle.textContent = "新增書籤";
  submitButton.textContent = "加入書籤";
}

function getCategories() {
  return [...new Set(bookmarks.map((bookmark) => bookmark.category))].sort((a, b) => a.localeCompare(b, "zh-Hant"));
}

function renderCategoryFilter() {
  const selectedCategory = categoryFilter.value;
  const categories = getCategories();

  categoryFilter.innerHTML = '<option value="all">全部分類</option>';
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.append(option);
  });

  categoryFilter.value = categories.includes(selectedCategory) ? selectedCategory : "all";
}

function createBookmarkElement(bookmark) {
  const item = document.createElement("article");
  item.className = "bookmark-item";

  const content = document.createElement("div");

  const link = document.createElement("a");
  link.className = "bookmark-title";
  link.href = bookmark.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = bookmark.title;

  const meta = document.createElement("div");
  meta.className = "bookmark-meta";

  const category = document.createElement("span");
  category.className = "category-tag";
  category.textContent = bookmark.category;

  const urlText = document.createElement("span");
  urlText.className = "url-text";
  urlText.textContent = bookmark.url;

  meta.append(category, urlText);
  content.append(link, meta);

  const actions = document.createElement("div");
  actions.className = "bookmark-actions";

  const editButton = document.createElement("button");
  editButton.className = "edit-button";
  editButton.type = "button";
  editButton.textContent = "編輯";
  editButton.addEventListener("click", () => {
    editingBookmarkId = bookmark.id;
    titleInput.value = bookmark.title;
    urlInput.value = bookmark.url;
    categoryInput.value = bookmark.category;
    formTitle.textContent = "編輯書籤";
    submitButton.textContent = "儲存變更";
    titleInput.focus();
    showMessage("正在編輯書籤。");
  });

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.textContent = "刪除";
  deleteButton.addEventListener("click", () => {
    bookmarks = bookmarks.filter((itemToKeep) => itemToKeep.id !== bookmark.id);
    if (editingBookmarkId === bookmark.id) {
      resetFormState();
    }
    saveBookmarks();
    render();
    showMessage("已刪除書籤。");
  });

  actions.append(editButton, deleteButton);
  item.append(content, actions);
  return item;
}

function renderBookmarks() {
  const selectedCategory = categoryFilter.value;
  const searchTerm = searchInput.value.trim().toLowerCase();
  const visibleBookmarks = bookmarks.filter((bookmark) => {
    const matchesCategory = selectedCategory === "all" || bookmark.category === selectedCategory;
    const searchableText = `${bookmark.title} ${bookmark.url} ${bookmark.category}`.toLowerCase();
    const matchesSearch = !searchTerm || searchableText.includes(searchTerm);

    return matchesCategory && matchesSearch;
  });

  bookmarkList.innerHTML = "";
  visibleBookmarks.forEach((bookmark) => {
    bookmarkList.append(createBookmarkElement(bookmark));
  });

  emptyState.classList.toggle("hidden", visibleBookmarks.length > 0);
  bookmarkCount.textContent = bookmarks.length;
}

function render() {
  renderCategoryFilter();
  renderBookmarks();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const url = normalizeUrl(urlInput.value);
  const category = categoryInput.value.trim();

  if (!title || !url || !category) {
    showMessage("請填寫標題、URL 和分類。", "error");
    return;
  }

  try {
    new URL(url);
  } catch {
    showMessage("請輸入有效的 URL。", "error");
    return;
  }

  if (editingBookmarkId) {
    bookmarks = bookmarks.map((bookmark) =>
      bookmark.id === editingBookmarkId
        ? {
            ...bookmark,
            title,
            url,
            category,
            updatedAt: new Date().toISOString(),
          }
        : bookmark,
    );
    showMessage("已儲存變更。");
  } else {
    bookmarks.unshift({
      id: createId(),
      title,
      url,
      category,
      createdAt: new Date().toISOString(),
    });
    showMessage("已加入書籤。");
  }

  saveBookmarks();
  resetFormState();
  titleInput.focus();
  render();
});

categoryFilter.addEventListener("change", renderBookmarks);
searchInput.addEventListener("input", renderBookmarks);

clearFormButton.addEventListener("click", () => {
  resetFormState();
  titleInput.focus();
  showMessage("");
});

render();
