import type { Vegetable } from "../types/vegetable";
import type { ArticleSummary } from "../types/article";
import {
  BENEFIT_QUICK_TAGS,
  COOKING_QUICK_TAGS,
  formatRupiah,
  formatTanggalIndo,
  getPriceTypeLabel,
} from "../utils/format";
import { copyShareUrl, isBookmarked, showToast, syncBookmarkUI, toggleBookmark } from "./ui";

const dataEl = document.getElementById("vegetables-data");
const vegetables: Vegetable[] = dataEl?.textContent ? JSON.parse(dataEl.textContent) : [];

const articleDataEl = document.getElementById("articles-data");
const articles: ArticleSummary[] = articleDataEl?.textContent
  ? JSON.parse(articleDataEl.textContent)
  : [];

const grid = document.getElementById("catalog-grid");
const combobox = document.getElementById("search-combobox");
const searchInput = document.getElementById("search-input") as HTMLInputElement | null;
const searchClear = document.getElementById("search-clear") as HTMLButtonElement | null;
const searchHint = document.getElementById("search-shortcut-hint");
const suggestionsEl = document.getElementById("search-suggestions");
const sortSelect = document.getElementById("sort-select") as HTMLSelectElement | null;
const priceFilter = document.getElementById("price-filter") as HTMLSelectElement | null;
const availToggle = document.getElementById("only-available") as HTMLInputElement | null;
const resultCount = document.getElementById("result-count");
const activeResetBtn = document.getElementById("active-reset-btn") as HTMLButtonElement | null;
const emptyState = document.getElementById("empty-state");
const resetBtn = document.getElementById("reset-filters");
const categoryBtns = document.querySelectorAll<HTMLButtonElement>(".category-btn");
const showcaseBtns = document.querySelectorAll<HTMLButtonElement>(".cat-tile");
const benefitChips = document.querySelectorAll<HTMLButtonElement>(".benefit-chip");
const cards = Array.from(document.querySelectorAll<HTMLElement>(".veg-card"));

// Nutrition Goal Recommender Elements
const recForm = document.getElementById("rec-form") as HTMLFormElement | null;
const recInput = document.getElementById("rec-input") as HTMLInputElement | null;
const recResults = document.getElementById("rec-results");
const recGoalChips = document.querySelectorAll<HTMLButtonElement>(".rec-goal-chip");

const vegById = new Map<string, Vegetable>(vegetables.map((v) => [v.id, v]));

// Precompute distinct tags & cooking ideas once for fast suggestions
const tagStats = new Map<string, number>();
const cookingMap = new Map<string, string>();

vegetables.forEach((v) => {
  v.benefitTags.forEach((tag) => {
    const k = tag.toLowerCase();
    tagStats.set(k, (tagStats.get(k) ?? 0) + 1);
  });
  v.cookingIdeas.forEach((idea) => {
    const k = idea.toLowerCase();
    if (!cookingMap.has(k)) cookingMap.set(k, idea);
  });
});

let activeCategory = "Semua";
let activeOptionIndex = -1;
let suggestionOpen = false;
let lastFocusedBeforeModal: HTMLElement | null = null;
let currentModalId: string | null = null;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function appendHighlightedText(parent: HTMLElement, text: string, query: string) {
  const cleanQ = query.trim();
  if (!cleanQ) {
    parent.textContent = text;
    return;
  }
  const regex = new RegExp(`(${escapeRegExp(cleanQ)})`, "ig");
  const parts = text.split(regex);
  parts.forEach((part) => {
    if (!part) return;
    if (part.toLowerCase() === cleanQ.toLowerCase()) {
      const mark = document.createElement("mark");
      mark.className = "sug-mark";
      mark.textContent = part;
      parent.appendChild(mark);
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  });
}

function syncSearchInputChrome() {
  const hasText = Boolean(searchInput?.value.trim());
  const isFocused = document.activeElement === searchInput;
  searchClear?.classList.toggle("hidden", !hasText);
  searchHint?.classList.toggle("hidden", hasText || isFocused);
}

function syncBenefitChipHighlight(currentQuery: string) {
  const normalized = currentQuery.trim().toLowerCase();
  benefitChips.forEach((chip) => {
    const chipQuery = (chip.dataset.query ?? "").toLowerCase();
    const isActive = normalized !== "" && normalized === chipQuery;
    chip.classList.toggle("bg-[var(--color-terracotta-soft)]", isActive);
    chip.classList.toggle("text-[var(--color-terracotta-hover)]", isActive);
    chip.classList.toggle("border-[var(--color-terracotta)]", isActive);
    chip.classList.toggle("bg-white", !isActive);
    chip.classList.toggle("text-[var(--color-muted)]", !isActive);
    chip.classList.toggle("border-[var(--color-line)]", !isActive);
  });
}

function setActiveCategory(category: string) {
  activeCategory = category;
  categoryBtns.forEach((btn) => {
    const isActive = (btn.dataset.category ?? "Semua") === category;
    btn.classList.toggle("bg-[var(--color-forest)]", isActive);
    btn.classList.toggle("text-white", isActive);
    btn.classList.toggle("border-[var(--color-forest)]", isActive);
    btn.classList.toggle("bg-white", !isActive);
    btn.classList.toggle("text-[var(--color-muted)]", !isActive);
    btn.classList.toggle("border-[var(--color-line)]", !isActive);

    const badge = btn.querySelector<HTMLElement>(".cat-count");
    if (badge) {
      badge.classList.toggle("bg-white/20", isActive);
      badge.classList.toggle("text-white", isActive);
      badge.classList.toggle("bg-[var(--color-bg)]", !isActive);
      badge.classList.toggle("text-[var(--color-muted)]", !isActive);
    }
  });
}

function syncUrlParams() {
  const params = new URLSearchParams();
  const q = searchInput?.value.trim() ?? "";
  const sort = sortSelect?.value ?? "default";
  const price = priceFilter?.value ?? "all";
  const onlyAvail = Boolean(availToggle?.checked);

  if (q) params.set("q", q);
  if (activeCategory !== "Semua") params.set("cat", activeCategory);
  if (price !== "all") params.set("price", price);
  if (sort !== "default") params.set("sort", sort);
  if (onlyAvail) params.set("avail", "1");

  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
}

function restoreStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("q");
  const cat = params.get("cat");
  const price = params.get("price");
  const sort = params.get("sort");
  const avail = params.get("avail");

  if (q && searchInput) searchInput.value = q;
  if (cat && Array.from(categoryBtns).some((b) => b.dataset.category === cat)) {
    setActiveCategory(cat);
  }
  if (price && priceFilter && ["all", "market", "estimate"].includes(price)) {
    priceFilter.value = price;
  }
  if (sort && sortSelect && ["default", "price-asc", "price-desc", "name-asc"].includes(sort)) {
    sortSelect.value = sort;
  }
  if (avail === "1" && availToggle) {
    availToggle.checked = true;
  }
}

let urlSyncTimer: number | undefined;

function scheduleUrlSync(delay = 180) {
  if (urlSyncTimer) window.clearTimeout(urlSyncTimer);
  urlSyncTimer = window.setTimeout(() => {
    syncUrlParams();
  }, delay);
}

function reanimateCards(visibleCards: HTMLElement[]) {
  visibleCards.forEach((card, idx) => {
    card.style.setProperty("--enter-delay", `${Math.min(idx, 10) * 28}ms`);
    card.classList.remove("card-enter");
  });
  if (grid && visibleCards.length > 0) {
    void grid.offsetWidth;
  }
  visibleCards.forEach((card) => {
    card.classList.add("card-enter");
  });
}

function applyFilters(animate = true, syncUrl = true, debounceUrl = false) {
  if (!grid || !searchInput || !sortSelect || !resultCount || !emptyState) return;

  const query = searchInput.value.trim().toLowerCase();
  const sort = sortSelect.value;
  const selectedPriceType = priceFilter?.value ?? "all";
  const onlyAvailable = Boolean(availToggle?.checked);

  syncSearchInputChrome();
  syncBenefitChipHighlight(query);

  const filtered = cards.filter((card) => {
    const matchesCat = activeCategory === "Semua" || card.dataset.category === activeCategory;
    const matchesPriceType =
      selectedPriceType === "all" || card.dataset.priceType === selectedPriceType;
    const matchesAvail = !onlyAvailable || card.dataset.available === "true";
    const searchable = card.dataset.search ?? card.dataset.name ?? "";
    const matchesSearch = query === "" || searchable.includes(query);
    return matchesCat && matchesPriceType && matchesAvail && matchesSearch;
  });

  filtered.sort((a, b) => {
    if (sort === "price-asc") return Number(a.dataset.price) - Number(b.dataset.price);
    if (sort === "price-desc") return Number(b.dataset.price) - Number(a.dataset.price);
    if (sort === "name-asc") return (a.dataset.name ?? "").localeCompare(b.dataset.name ?? "");
    return 0;
  });

  cards.forEach((c) => c.classList.add("hidden"));
  filtered.forEach((c) => {
    c.classList.remove("hidden");
    grid.appendChild(c);
  });

  if (animate) reanimateCards(filtered);

  const suffix = query ? ` untuk "${searchInput.value.trim()}"` : "";
  resultCount.textContent = `Menampilkan ${filtered.length} dari ${cards.length} sayuran${suffix}`;
  resultCount.classList.remove("count-bump");
  void resultCount.offsetWidth;
  resultCount.classList.add("count-bump");

  const hasActiveFilter =
    query !== "" ||
    activeCategory !== "Semua" ||
    selectedPriceType !== "all" ||
    sort !== "default" ||
    onlyAvailable;

  activeResetBtn?.classList.toggle("hidden", !hasActiveFilter);
  emptyState.classList.toggle("hidden", filtered.length > 0);

  if (syncUrl) {
    if (debounceUrl) {
      scheduleUrlSync();
    } else {
      if (urlSyncTimer) window.clearTimeout(urlSyncTimer);
      syncUrlParams();
    }
  }
}

function resetAllFilters(toast = true) {
  if (searchInput) searchInput.value = "";
  if (sortSelect) sortSelect.value = "default";
  if (priceFilter) priceFilter.value = "all";
  if (availToggle) availToggle.checked = false;
  setActiveCategory("Semua");
  applyFilters(true, true);
  if (toast) showToast("Filter direset");
}

// --- Search Suggestions Dropdown ---
function getMatchReason(v: Vegetable, q: string): string | null {
  if (v.name.toLowerCase().includes(q)) return null;
  const tagHit = v.benefitTags.find((t) => t.toLowerCase().includes(q));
  if (tagHit) return `Manfaat: ${tagHit}`;
  const benHit = v.benefits.find((b) => b.toLowerCase().includes(q));
  if (benHit) return `Manfaat: ${benHit}`;
  const cookHit = v.cookingIdeas.find((c) => c.toLowerCase().includes(q));
  if (cookHit) return `Olahan: ${cookHit}`;
  if (v.category.toLowerCase().includes(q)) return `Kategori: ${v.category}`;
  return null;
}

function createSectionLabel(text: string): HTMLElement {
  const label = document.createElement("p");
  label.className =
    "px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]";
  label.textContent = text;
  return label;
}

function createVegOptionRow(v: Vegetable, query: string, optionIdx: number): HTMLElement {
  const row = document.createElement("div");
  row.id = `sug-opt-${optionIdx}`;
  row.role = "option";
  row.setAttribute("aria-selected", "false");
  row.dataset.action = "open-veg";
  row.dataset.vegId = v.id;
  row.className =
    "sug-option flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-[var(--color-forest-soft)] border-b border-[var(--color-line)]/50 last:border-b-0";

  const mainBtn = document.createElement("button");
  mainBtn.type = "button";
  mainBtn.tabIndex = -1;
  mainBtn.className = "flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer";

  const img = document.createElement("img");
  img.src = v.thumb ?? v.image;
  img.alt = "";
  img.width = 36;
  img.height = 36;
  img.loading = "lazy";
  img.decoding = "async";
  img.className = "w-9 h-9 rounded-lg object-cover border border-[var(--color-line)] shrink-0 bg-[#f3eee4]";

  const meta = document.createElement("div");
  meta.className = "min-w-0 flex-1";

  const title = document.createElement("p");
  title.className = "text-xs sm:text-sm font-semibold text-[var(--color-ink)] truncate";
  appendHighlightedText(title, v.name, query);

  const sub = document.createElement("p");
  sub.className = "text-[11px] text-[var(--color-muted)] truncate flex items-center gap-1.5";
  const reason = query ? getMatchReason(v, query.toLowerCase()) : null;
  if (reason) {
    appendHighlightedText(sub, reason, query);
  } else {
    sub.textContent = `${v.category} · ${formatRupiah(v.priceInfo.amount)}`;
  }

  meta.appendChild(title);
  meta.appendChild(sub);
  mainBtn.appendChild(img);
  mainBtn.appendChild(meta);

  const priceBadge = document.createElement("span");
  priceBadge.className =
    v.priceInfo.type === "market"
      ? "hidden sm:inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border bg-[var(--color-market-light)] text-[var(--color-market)] border-[var(--color-market)]/15 shrink-0"
      : "hidden sm:inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border bg-[var(--color-forest-soft)] text-[var(--color-forest)] border-[var(--color-forest)]/15 shrink-0";
  priceBadge.textContent = getPriceTypeLabel(v.priceInfo.type);

  const pageLink = document.createElement("a");
  pageLink.href = `/sayur/${v.id}`;
  pageLink.title = `Buka halaman ${v.name}`;
  pageLink.setAttribute("aria-label", `Buka halaman ${v.name}`);
  pageLink.className =
    "px-2 py-1 text-[11px] font-medium text-[var(--color-muted)] hover:text-[var(--color-terracotta)] hover:bg-white rounded-md border border-transparent hover:border-[var(--color-line)] transition-colors shrink-0";
  pageLink.textContent = "↗";
  pageLink.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  row.addEventListener("click", () => {
    closeSuggestions();
    openModal(v.id);
  });

  row.appendChild(mainBtn);
  row.appendChild(priceBadge);
  row.appendChild(pageLink);
  return row;
}

function applyKeywordSuggestion(keyword: string) {
  if (!searchInput) return;
  searchInput.value = keyword;
  closeSuggestions();
  applyFilters(true, true);
  if (resultCount) {
    const rect = resultCount.getBoundingClientRect();
    if (rect.top > window.innerHeight - 100 || rect.top < 64) {
      resultCount.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
}

function renderSuggestions() {
  if (!suggestionsEl || !searchInput) return;

  const rawQuery = searchInput.value.trim();
  const q = rawQuery.toLowerCase();
  suggestionsEl.replaceChildren();
  activeOptionIndex = -1;
  searchInput.removeAttribute("aria-activedescendant");

  let optionIdx = 0;

  if (!q) {
    suggestionsEl.appendChild(createSectionLabel("Sayuran Populer"));
    const popularIds = [
      "bayam-hijau-organik",
      "brokoli-organik",
      "wortel-brastagi-organik",
      "bawang-merah-organik",
    ];
    popularIds.forEach((id) => {
      const v = vegById.get(id);
      if (v) {
        suggestionsEl.appendChild(createVegOptionRow(v, "", optionIdx++));
      }
    });

    suggestionsEl.appendChild(createSectionLabel("Cari Berdasarkan Manfaat"));
    const benefitWrap = document.createElement("div");
    benefitWrap.className = "px-3 pb-2 flex flex-wrap gap-1.5";
    BENEFIT_QUICK_TAGS.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "px-2.5 py-1 text-[11px] font-medium rounded-full border border-[var(--color-line)] bg-[var(--color-bg)] text-[var(--color-ink)] hover:border-[var(--color-terracotta)] hover:bg-[var(--color-terracotta-soft)] hover:text-[var(--color-terracotta-hover)] transition-colors cursor-pointer";
      btn.textContent = item.label;
      btn.addEventListener("click", () => applyKeywordSuggestion(item.query));
      benefitWrap.appendChild(btn);
    });
    suggestionsEl.appendChild(benefitWrap);

    suggestionsEl.appendChild(createSectionLabel("Ide Masakan Populer"));
    const cookWrap = document.createElement("div");
    cookWrap.className = "px-3 pb-3 flex flex-wrap gap-1.5";
    COOKING_QUICK_TAGS.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "px-2.5 py-1 text-[11px] font-medium rounded-full border border-dashed border-[var(--color-line)] text-[var(--color-muted)] hover:border-[var(--color-forest)] hover:text-[var(--color-forest)] transition-colors cursor-pointer";
      btn.textContent = item.label;
      btn.addEventListener("click", () => applyKeywordSuggestion(item.query));
      cookWrap.appendChild(btn);
    });
    suggestionsEl.appendChild(cookWrap);
  } else {
    const vegMatches = vegetables
      .filter((v) => {
        const hay = [
          v.name,
          v.category,
          v.shortDesc,
          ...v.benefitTags,
          ...v.benefits,
          ...v.cookingIdeas,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        const aName = a.name.toLowerCase().includes(q) ? 0 : 1;
        const bName = b.name.toLowerCase().includes(q) ? 0 : 1;
        return aName - bName;
      })
      .slice(0, 5);

    const tagMatches = Array.from(tagStats.entries())
      .filter(([tag]) => tag.includes(q))
      .slice(0, 4);

    const cookMatches = Array.from(cookingMap.entries())
      .filter(([k]) => k.includes(q))
      .slice(0, 3);

    const artMatches = articles
      .filter((a) => `${a.title} ${a.category} ${a.excerpt}`.toLowerCase().includes(q))
      .slice(0, 2);

    const hasAny =
      vegMatches.length > 0 ||
      tagMatches.length > 0 ||
      cookMatches.length > 0 ||
      artMatches.length > 0;

    if (!hasAny) {
      const emptyBox = document.createElement("div");
      emptyBox.className = "px-4 py-6 text-center";
      const msg = document.createElement("p");
      msg.className = "text-xs sm:text-sm font-medium text-[var(--color-ink)] mb-1";
      msg.textContent = `Tidak ada saran untuk "${rawQuery}"`;
      const hint = document.createElement("p");
      hint.className = "text-[11px] text-[var(--color-muted)] mb-3";
      hint.textContent = "Coba kata kunci seperti anemia, tulang, wortel, atau sup.";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "px-3 py-1 text-xs font-medium rounded-full border border-[var(--color-line)] hover:border-[var(--color-terracotta)] hover:text-[var(--color-terracotta)] cursor-pointer transition-colors";
      btn.textContent = "Reset pencarian";
      btn.addEventListener("click", () => {
        resetAllFilters(false);
        renderSuggestions();
        searchInput.focus();
      });
      emptyBox.appendChild(msg);
      emptyBox.appendChild(hint);
      emptyBox.appendChild(btn);
      suggestionsEl.appendChild(emptyBox);
    } else {
      if (vegMatches.length > 0) {
        suggestionsEl.appendChild(createSectionLabel(`Sayuran (${vegMatches.length})`));
        vegMatches.forEach((v) => {
          suggestionsEl.appendChild(createVegOptionRow(v, rawQuery, optionIdx++));
        });
      }

      if (tagMatches.length > 0) {
        suggestionsEl.appendChild(createSectionLabel("Manfaat Gizi"));
        tagMatches.forEach(([tag, count]) => {
          const opt = document.createElement("button");
          opt.type = "button";
          opt.id = `sug-opt-${optionIdx++}`;
          opt.role = "option";
          opt.setAttribute("aria-selected", "false");
          opt.dataset.action = "keyword";
          opt.dataset.keyword = tag;
          opt.className =
            "sug-option w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--color-forest-soft)]";

          const left = document.createElement("span");
          left.className = "text-xs sm:text-sm text-[var(--color-ink)] capitalize truncate";
          appendHighlightedText(left, tag, rawQuery);

          const right = document.createElement("span");
          right.className = "text-[11px] text-[var(--color-muted)] shrink-0";
          right.textContent = `${count} sayur`;

          opt.appendChild(left);
          opt.appendChild(right);
          opt.addEventListener("click", () => applyKeywordSuggestion(tag));
          suggestionsEl.appendChild(opt);
        });
      }

      if (cookMatches.length > 0) {
        suggestionsEl.appendChild(createSectionLabel("Ide Masakan"));
        cookMatches.forEach(([, displayIdea]) => {
          const opt = document.createElement("button");
          opt.type = "button";
          opt.id = `sug-opt-${optionIdx++}`;
          opt.role = "option";
          opt.setAttribute("aria-selected", "false");
          opt.dataset.action = "keyword";
          opt.dataset.keyword = displayIdea;
          opt.className =
            "sug-option w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--color-forest-soft)]";

          const left = document.createElement("span");
          left.className = "text-xs sm:text-sm text-[var(--color-ink)] truncate";
          appendHighlightedText(left, displayIdea, rawQuery);

          const right = document.createElement("span");
          right.className = "text-[10px] font-semibold text-[var(--color-terracotta)] shrink-0";
          right.textContent = "Filter";

          opt.appendChild(left);
          opt.appendChild(right);
          opt.addEventListener("click", () => applyKeywordSuggestion(displayIdea));
          suggestionsEl.appendChild(opt);
        });
      }

      if (artMatches.length > 0) {
        suggestionsEl.appendChild(createSectionLabel("Artikel Terkait"));
        artMatches.forEach((art) => {
          const link = document.createElement("a");
          link.href = `/artikel/${art.id}`;
          link.id = `sug-opt-${optionIdx++}`;
          link.role = "option";
          link.setAttribute("aria-selected", "false");
          link.dataset.action = "link";
          link.className =
            "sug-option px-3 py-2 flex items-center justify-between gap-3 hover:bg-[var(--color-forest-soft)]";

          const left = document.createElement("div");
          left.className = "min-w-0";
          const title = document.createElement("p");
          title.className = "text-xs sm:text-sm font-medium text-[var(--color-ink)] truncate";
          appendHighlightedText(title, art.title, rawQuery);
          const sub = document.createElement("p");
          sub.className = "text-[11px] text-[var(--color-muted)]";
          sub.textContent = `${art.category} · ${art.readTime}`;
          left.appendChild(title);
          left.appendChild(sub);

          const arrow = document.createElement("span");
          arrow.className = "text-xs font-semibold text-[var(--color-terracotta)] shrink-0";
          arrow.textContent = "Baca →";

          link.appendChild(left);
          link.appendChild(arrow);
          suggestionsEl.appendChild(link);
        });
      }
    }
  }

  const footer = document.createElement("div");
  footer.className =
    "hidden sm:flex items-center justify-between px-3 py-2 border-t border-[var(--color-line)] bg-[var(--color-bg)] text-[10px] text-[var(--color-muted)]";
  footer.textContent = "↑↓ navigasi · Enter pilih · Esc tutup";
  const slashHint = document.createElement("span");
  slashHint.textContent = "Pintasan: /";
  footer.appendChild(slashHint);
  suggestionsEl.appendChild(footer);
}

function openSuggestions() {
  if (!suggestionsEl || !searchInput) return;
  renderSuggestions();
  suggestionOpen = true;
  suggestionsEl.classList.add("is-open");
  searchInput.setAttribute("aria-expanded", "true");
  document.documentElement.classList.add("search-dropdown-open");
  syncSearchInputChrome();
}

function closeSuggestions() {
  if (!suggestionsEl || !searchInput) return;
  suggestionOpen = false;
  activeOptionIndex = -1;
  suggestionsEl.classList.remove("is-open");
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
  document.documentElement.classList.remove("search-dropdown-open");
  syncSearchInputChrome();
}

function updateActiveOption(nextIndex: number) {
  if (!suggestionsEl || !searchInput) return;
  const options = Array.from(suggestionsEl.querySelectorAll<HTMLElement>("[role='option']"));
  if (options.length === 0) return;

  if (nextIndex < 0) nextIndex = options.length - 1;
  if (nextIndex >= options.length) nextIndex = 0;

  options.forEach((opt, i) => {
    const isAct = i === nextIndex;
    opt.classList.toggle("is-active", isAct);
    opt.setAttribute("aria-selected", isAct ? "true" : "false");
  });

  activeOptionIndex = nextIndex;
  const activeEl = options[activeOptionIndex];
  searchInput.setAttribute("aria-activedescendant", activeEl.id);
  activeEl.scrollIntoView({ block: "nearest" });
}

// --- Interactive Nutrition Goal Recommender ---
function renderRecommendations(rawQuery: string) {
  if (!recResults) return;
  const q = rawQuery.trim().toLowerCase();
  recResults.replaceChildren();

  if (!q) {
    recResults.classList.add("hidden");
    return;
  }

  const tokens = q.split(/[\s,;]+/).filter((t) => t.length >= 2);
  const scored = vegetables
    .map((v) => {
      const hay = [
        v.name,
        v.shortDesc,
        ...v.benefitTags,
        ...v.benefits,
        ...v.cookingIdeas,
      ]
        .join(" ")
        .toLowerCase();

      const score = tokens.reduce((acc, tk) => {
        if (v.benefitTags.some((t) => t.toLowerCase().includes(tk))) return acc + 3;
        if (v.benefits.some((b) => b.toLowerCase().includes(tk))) return acc + 2;
        if (hay.includes(tk)) return acc + 1;
        return acc;
      }, 0);

      const bestReason =
        v.benefits.find((b) => tokens.some((tk) => b.toLowerCase().includes(tk))) ??
        v.benefits[0] ??
        v.shortDesc;

      return { v, score, bestReason };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  recResults.classList.remove("hidden");

  if (scored.length === 0) {
    const empty = document.createElement("div");
    empty.className = "p-4 rounded-2xl bg-[var(--color-bg)] border border-[var(--color-line)] text-center";
    empty.textContent = `Belum ditemukan kecocokan untuk "${rawQuery.trim()}". Coba kata kunci: anemia, imun, mata, tulang, serat, atau antioksidan.`;
    empty.classList.add("text-xs", "sm:text-sm", "text-[var(--color-muted)]");
    recResults.appendChild(empty);
    return;
  }

  const header = document.createElement("div");
  header.className = "flex flex-wrap items-center justify-between gap-2 mb-3";
  const label = document.createElement("p");
  label.className = "text-xs font-semibold text-[var(--color-forest)]";
  label.textContent = `${scored.length} rekomendasi sayur untuk "${rawQuery.trim()}"`;
  const applyCatalogBtn = document.createElement("button");
  applyCatalogBtn.type = "button";
  applyCatalogBtn.className =
    "text-xs font-semibold text-[var(--color-terracotta)] hover:underline cursor-pointer";
  applyCatalogBtn.textContent = "Tampilkan di katalog ↑";
  applyCatalogBtn.addEventListener("click", () => {
    if (searchInput) {
      searchInput.value = tokens[0] ?? rawQuery.trim();
      setActiveCategory("Semua");
      applyFilters(true, true);
      document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
    }
  });
  header.appendChild(label);
  header.appendChild(applyCatalogBtn);
  recResults.appendChild(header);

  const row = document.createElement("div");
  row.className = "grid sm:grid-cols-2 lg:grid-cols-4 gap-3";

  scored.forEach(({ v, bestReason }) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className =
      "text-left bg-[var(--color-bg)] hover:bg-white border border-[var(--color-line)] hover:border-[var(--color-terracotta)] rounded-2xl p-3 flex flex-col gap-2.5 transition-all cursor-pointer group";

    const top = document.createElement("div");
    top.className = "flex items-center gap-3";

    const img = document.createElement("img");
    img.src = v.thumb ?? v.image;
    img.alt = v.name;
    img.width = 48;
    img.height = 48;
    img.loading = "lazy";
    img.decoding = "async";
    img.className = "w-12 h-12 rounded-xl object-cover border border-[var(--color-line)] shrink-0";

    const textWrap = document.createElement("div");
    textWrap.className = "min-w-0";
    const name = document.createElement("p");
    name.className =
      "text-sm font-bold text-[var(--color-ink)] group-hover:text-[var(--color-forest)] truncate";
    name.textContent = v.name;
    const price = document.createElement("p");
    price.className = "text-[11px] text-[var(--color-terracotta)] font-semibold";
    price.textContent = `${formatRupiah(v.priceInfo.amount)} / ${v.priceInfo.unit}`;
    textWrap.appendChild(name);
    textWrap.appendChild(price);

    top.appendChild(img);
    top.appendChild(textWrap);

    const reason = document.createElement("p");
    reason.className = "text-xs text-[var(--color-muted)] leading-relaxed line-clamp-2";
    reason.textContent = bestReason;

    card.appendChild(top);
    card.appendChild(reason);
    card.addEventListener("click", () => openModal(v.id));
    row.appendChild(card);
  });

  recResults.appendChild(row);
}

recGoalChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const q = chip.dataset.goal ?? "";
    if (recInput) recInput.value = q;
    recGoalChips.forEach((c) => {
      const act = c === chip;
      c.classList.toggle("bg-[var(--color-forest)]", act);
      c.classList.toggle("text-white", act);
      c.classList.toggle("border-[var(--color-forest)]", act);
      c.classList.toggle("bg-[var(--color-bg)]", !act);
      c.classList.toggle("text-[var(--color-muted)]", !act);
      c.classList.toggle("border-[var(--color-line)]", !act);
    });
    renderRecommendations(q);
  });
});

recForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  renderRecommendations(recInput?.value ?? "");
});

// --- Event Listeners ---
categoryBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveCategory(btn.dataset.category ?? "Semua");
    applyFilters(true, true);
  });
});

showcaseBtns.forEach((tile) => {
  tile.addEventListener("click", () => {
    const cat = tile.dataset.category ?? "Semua";
    setActiveCategory(cat);
    applyFilters(true, true);
    document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
  });
});

benefitChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    if (!searchInput) return;
    const chipQuery = chip.dataset.query ?? "";
    const isSame = searchInput.value.trim().toLowerCase() === chipQuery.toLowerCase();
    searchInput.value = isSame ? "" : chipQuery;
    closeSuggestions();
    applyFilters(true, true);
  });
});

searchInput?.addEventListener("focus", () => {
  openSuggestions();
});

searchInput?.addEventListener("input", () => {
  applyFilters(false, true, true);
  if (!suggestionOpen) {
    openSuggestions();
  } else {
    renderSuggestions();
  }
});

searchInput?.addEventListener("blur", () => {
  window.setTimeout(() => {
    if (combobox && !combobox.contains(document.activeElement)) {
      closeSuggestions();
    }
  }, 150);
});

searchInput?.addEventListener("keydown", (e) => {
  if (!suggestionsEl) return;
  const options = Array.from(suggestionsEl.querySelectorAll<HTMLElement>("[role='option']"));

  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (!suggestionOpen) openSuggestions();
    updateActiveOption(activeOptionIndex + 1);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (!suggestionOpen) openSuggestions();
    updateActiveOption(activeOptionIndex - 1);
  } else if (e.key === "Enter") {
    if (suggestionOpen && activeOptionIndex >= 0 && options[activeOptionIndex]) {
      e.preventDefault();
      options[activeOptionIndex].click();
    } else {
      closeSuggestions();
    }
  } else if (e.key === "Escape") {
    if (suggestionOpen) {
      e.preventDefault();
      closeSuggestions();
    } else if (searchInput.value.trim()) {
      e.preventDefault();
      searchInput.value = "";
      applyFilters(true, true);
    }
  }
});

searchClear?.addEventListener("click", () => {
  if (!searchInput) return;
  searchInput.value = "";
  applyFilters(true, true);
  searchInput.focus();
  openSuggestions();
});

document.addEventListener("click", (e) => {
  if (combobox && !combobox.contains(e.target as Node)) {
    closeSuggestions();
  }
});

document.addEventListener("keydown", (e) => {
  const target = e.target as HTMLElement | null;
  const isTyping =
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable);

  if (e.key === "/" && !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    searchInput?.focus();
    searchInput?.select();
    openSuggestions();
  }
});

sortSelect?.addEventListener("change", () => applyFilters(true, true));
priceFilter?.addEventListener("change", () => applyFilters(true, true));
availToggle?.addEventListener("change", () => applyFilters(true, true));
resetBtn?.addEventListener("click", () => resetAllFilters(true));
activeResetBtn?.addEventListener("click", () => resetAllFilters(true));

// --- Animated Modal Detail ---
const modal = document.getElementById("detail-modal");
const closeBtn = document.getElementById("modal-close");
const modalCopyBtn = document.getElementById("modal-copy-link");
const modalBookmarkBtn = document.getElementById("modal-bookmark-btn") as HTMLButtonElement | null;
const modalBookmarkLabel = document.getElementById("modal-bookmark-label");

function fillList(elId: string, items: string[]) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.replaceChildren();
  items.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    el.appendChild(li);
  });
}

function openModal(id: string | undefined) {
  const item = id ? vegById.get(id) : undefined;
  if (!item || !modal) return;

  lastFocusedBeforeModal = document.activeElement as HTMLElement | null;
  currentModalId = item.id;

  const setText = (elId: string, text: string) => {
    const el = document.getElementById(elId);
    if (el) el.textContent = text;
  };

  setText("modal-category", item.category);
  setText("modal-title", item.name);
  setText("modal-price", formatRupiah(item.priceInfo.amount));
  setText("modal-unit", ` / ${item.priceInfo.unit}`);

  const metaParts = [item.priceInfo.source];
  if (item.priceInfo.region) metaParts.push(item.priceInfo.region);
  metaParts.push(`Update ${formatTanggalIndo(item.priceInfo.updatedAt)}`);
  setText("modal-price-meta", metaParts.join(" · "));

  const badge = document.getElementById("modal-price-badge");
  if (badge) {
    const isMarket = item.priceInfo.type === "market";
    badge.textContent = getPriceTypeLabel(item.priceInfo.type);
    badge.className = isMarket
      ? "px-2 py-0.5 text-[10px] font-semibold rounded-full border bg-[var(--color-market-light)] text-[var(--color-market)] border-[var(--color-market)]/20 shrink-0"
      : "px-2 py-0.5 text-[10px] font-semibold rounded-full border bg-[var(--color-forest-soft)] text-[var(--color-forest)] border-[var(--color-forest)]/20 shrink-0";
  }

  setText("modal-desc", item.shortDesc);
  setText("modal-storage", item.storageTip);

  const originWrap = document.getElementById("modal-origin-wrap");
  if (originWrap) {
    if (item.originNote) {
      setText("modal-origin", item.originNote);
      originWrap.classList.remove("hidden");
    } else {
      originWrap.classList.add("hidden");
    }
  }

  const tagsEl = document.getElementById("modal-tags");
  if (tagsEl) {
    tagsEl.replaceChildren();
    item.benefitTags.forEach((tag) => {
      const span = document.createElement("span");
      span.className =
        "px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-[var(--color-bg)] border border-[var(--color-line)] text-[var(--color-muted)] capitalize";
      span.textContent = tag;
      tagsEl.appendChild(span);
    });
  }

  const statusEl = document.getElementById("modal-status");
  if (statusEl) {
    statusEl.textContent = item.available ? "Tersedia di musim ini" : "Sedang musim habis";
    statusEl.className = item.available
      ? "text-xs font-semibold text-[var(--color-forest)]"
      : "text-xs font-medium text-[var(--color-muted)]";
  }

  const img = document.getElementById("modal-image") as HTMLImageElement | null;
  if (img) {
    img.src = item.image;
    img.alt = item.name;
  }

  const detailLink = document.getElementById("modal-detail-link") as HTMLAnchorElement | null;
  if (detailLink) {
    detailLink.href = `/sayur/${item.id}`;
  }

  if (modalBookmarkBtn) {
    modalBookmarkBtn.dataset.activeVegId = item.id;
    const saved = isBookmarked(item.id);
    modalBookmarkBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    if (modalBookmarkLabel) modalBookmarkLabel.textContent = saved ? "Tersimpan" : "Simpan";
  }

  fillList("modal-benefits", item.benefits);
  fillList("modal-cooking", item.cookingIdeas);

  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  document.body.style.overflow = "hidden";
  document.getElementById("site-header")?.classList.remove("is-hidden");
  window.setTimeout(() => closeBtn?.focus(), 60);
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  document.body.style.overflow = "";
  lastFocusedBeforeModal?.focus?.();
}

cards.forEach((card) => {
  card.addEventListener("click", (e) => {
    if ((e.target as HTMLElement | null)?.closest("[data-bookmark-id]")) return;
    openModal(card.dataset.id);
  });
  card.addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement | null)?.closest("[data-bookmark-id]")) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openModal(card.dataset.id);
    }
  });
});

closeBtn?.addEventListener("click", closeModal);
modalCopyBtn?.addEventListener("click", () => {
  if (!currentModalId) return;
  copyShareUrl(`${window.location.origin}/sayur/${currentModalId}`);
});
modalBookmarkBtn?.addEventListener("click", () => {
  if (!currentModalId) return;
  toggleBookmark(currentModalId);
});
modal?.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal?.classList.contains("is-open")) closeModal();
});

// Initialize state from URL & sync bookmark states on load
restoreStateFromUrl();
applyFilters(false, false);
syncBookmarkUI();
