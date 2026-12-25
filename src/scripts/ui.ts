interface BookmarkItem {
  id: string;
  name: string;
  category: string;
  image: string;
  amount: number;
  unit: string;
  type: "market" | "estimate";
}

const BOOKMARK_STORAGE_KEY = "farmarket_saved_vegetables_v2";
const rupiahFmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

let toastTimer: number | undefined;

export function showToast(message: string, duration = 2200) {
  const toast = document.getElementById("app-toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, duration);
}

export async function copyShareUrl(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    showToast("Tautan disalin ke clipboard");
  } catch {
    const input = document.createElement("input");
    input.value = url;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
    showToast("Tautan disalin");
  }
}

// --- Bookmark Storage (localStorage) ---
function loadBookmarkIndex(): BookmarkItem[] {
  const el = document.getElementById("bookmark-veg-index");
  if (!el?.textContent) return [];
  try {
    return JSON.parse(el.textContent) as BookmarkItem[];
  } catch {
    return [];
  }
}

const bookmarkIndexMap = new Map<string, BookmarkItem>(
  loadBookmarkIndex().map((item) => [item.id, item])
);

export function getSavedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string" && bookmarkIndexMap.has(id))
      : [];
  } catch {
    return [];
  }
}

function saveIds(ids: string[]) {
  try {
    window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function isBookmarked(id: string): boolean {
  return getSavedIds().includes(id);
}

export function syncBookmarkUI() {
  const saved = getSavedIds();
  const savedSet = new Set(saved);

  const countEl = document.getElementById("nav-bookmark-count");
  if (countEl) countEl.textContent = String(saved.length);

  document.querySelectorAll<HTMLButtonElement>("[data-bookmark-id]").forEach((btn) => {
    const id = btn.dataset.bookmarkId ?? "";
    const active = savedSet.has(id);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    const item = bookmarkIndexMap.get(id);
    if (item && !btn.querySelector("span")) {
      btn.setAttribute(
        "aria-label",
        active ? `Hapus ${item.name} dari simpanan` : `Simpan ${item.name} ke daftar bacaan`
      );
    }
    const labelSpan = btn.querySelector<HTMLElement>("[data-bookmark-label]");
    if (labelSpan) {
      labelSpan.textContent = active ? "Tersimpan" : "Simpan";
    }
  });

  const modalBtn = document.getElementById("modal-bookmark-btn") as HTMLButtonElement | null;
  const modalLabel = document.getElementById("modal-bookmark-label");
  if (modalBtn?.dataset.activeVegId) {
    const active = savedSet.has(modalBtn.dataset.activeVegId);
    modalBtn.setAttribute("aria-pressed", active ? "true" : "false");
    if (modalLabel) modalLabel.textContent = active ? "Tersimpan" : "Simpan";
  }

  renderBookmarkDrawer(saved);
}

export function toggleBookmark(id: string) {
  if (!bookmarkIndexMap.has(id)) return;
  const saved = getSavedIds();
  const idx = saved.indexOf(id);
  const name = bookmarkIndexMap.get(id)?.name ?? "Sayuran";

  if (idx >= 0) {
    saved.splice(idx, 1);
    saveIds(saved);
    showToast(`${name} dihapus dari simpanan`);
  } else {
    saved.unshift(id);
    saveIds(saved);
    showToast(`${name} disimpan ke daftar bacaan`);
  }
  syncBookmarkUI();
}

function renderBookmarkDrawer(saved: string[]) {
  const listEl = document.getElementById("bookmark-list");
  const summaryEl = document.getElementById("bookmark-summary");
  const clearAllBtn = document.getElementById("bookmark-clear-all");
  if (!listEl) return;

  if (summaryEl) {
    summaryEl.textContent = `${saved.length} sayur tersimpan`;
  }
  clearAllBtn?.classList.toggle("hidden", saved.length === 0);

  listEl.replaceChildren();
  if (saved.length === 0) {
    const empty = document.createElement("div");
    empty.className = "py-12 px-4 text-center";
    const title = document.createElement("p");
    title.className = "text-sm font-semibold text-[var(--color-ink)] mb-1";
    title.textContent = "Belum ada sayuran tersimpan";
    const desc = document.createElement("p");
    desc.className = "text-xs text-[var(--color-muted)] leading-relaxed";
    desc.textContent =
      "Tekan ikon penanda pada kartu atau halaman detail untuk menyimpan sayur yang ingin kamu pelajari nanti.";
    empty.appendChild(title);
    empty.appendChild(desc);
    listEl.appendChild(empty);
    return;
  }

  saved.forEach((id) => {
    const item = bookmarkIndexMap.get(id);
    if (!item) return;

    const card = document.createElement("div");
    card.className =
      "bg-white border border-[var(--color-line)] rounded-2xl p-3 flex items-center gap-3";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name;
    img.width = 56;
    img.height = 56;
    img.loading = "lazy";
    img.decoding = "async";
    img.className = "w-14 h-14 rounded-xl object-cover border border-[var(--color-line)] shrink-0 bg-[#f3eee4]";

    const info = document.createElement("div");
    info.className = "min-w-0 flex-1";

    const link = document.createElement("a");
    link.href = `/sayur/${item.id}`;
    link.className =
      "block text-sm font-bold text-[var(--color-ink)] hover:text-[var(--color-terracotta)] truncate transition-colors";
    link.textContent = item.name;

    const meta = document.createElement("p");
    meta.className = "text-[11px] text-[var(--color-muted)] mt-0.5";
    meta.textContent = `${item.category} · ${rupiahFmt.format(item.amount)} / ${item.unit}`;

    info.appendChild(link);
    info.appendChild(meta);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.setAttribute("aria-label", `Hapus ${item.name} dari simpanan`);
    removeBtn.className =
      "w-7 h-7 rounded-full border border-[var(--color-line)] text-[var(--color-muted)] hover:border-[var(--color-terracotta)] hover:text-[var(--color-terracotta)] flex items-center justify-center text-xs cursor-pointer shrink-0 transition-colors";
    removeBtn.textContent = "✕";
    removeBtn.addEventListener("click", () => toggleBookmark(item.id));

    card.appendChild(img);
    card.appendChild(info);
    card.appendChild(removeBtn);
    listEl.appendChild(card);
  });
}

function initBookmarkControls() {
  const drawer = document.getElementById("bookmark-drawer");
  const openBtn = document.getElementById("nav-bookmark-btn");
  const closeBtn = document.getElementById("drawer-close");
  const clearAllBtn = document.getElementById("bookmark-clear-all");

  const openDrawer = () => {
    if (!drawer) return;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    document.body.style.overflow = "hidden";
    window.setTimeout(() => closeBtn?.focus(), 60);
  };

  const closeDrawer = () => {
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    document.body.style.overflow = "";
  };

  openBtn?.addEventListener("click", openDrawer);
  closeBtn?.addEventListener("click", closeDrawer);
  drawer?.addEventListener("click", (e) => {
    if (e.target === drawer) closeDrawer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer?.classList.contains("is-open")) {
      closeDrawer();
    }
  });

  clearAllBtn?.addEventListener("click", () => {
    saveIds([]);
    syncBookmarkUI();
    showToast("Semua simpanan dihapus");
  });

  // Delegate bookmark button clicks cleanly across cards & detail page
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>("[data-bookmark-id]");
    if (!btn) return;
    e.stopPropagation();
    const id = btn.dataset.bookmarkId;
    if (id) toggleBookmark(id);
  });

  syncBookmarkUI();
}

function initNavUtilities() {
  const navSearchBtn = document.getElementById("nav-search-btn");
  navSearchBtn?.addEventListener("click", () => {
    const searchInput = document.getElementById("search-input") as HTMLInputElement | null;
    if (searchInput) {
      searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => searchInput.focus(), 320);
    } else {
      window.location.href = "/#katalog";
    }
  });

  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobilePanel = document.getElementById("mobile-nav-panel");
  mobileToggle?.addEventListener("click", () => {
    const isHidden = mobilePanel?.classList.toggle("hidden") ?? true;
    mobileToggle.setAttribute("aria-expanded", isHidden ? "false" : "true");
  });
  mobilePanel?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobilePanel.classList.add("hidden");
      mobileToggle?.setAttribute("aria-expanded", "false");
    });
  });
}

function initImageFallbacks() {
  const showFallback = (img: HTMLImageElement) => {
    img.style.display = "none";
    const fallback = img.nextElementSibling;
    if (fallback instanceof HTMLElement) {
      fallback.style.display = "flex";
    }
  };

  document.addEventListener(
    "error",
    (e) => {
      const target = e.target;
      if (target instanceof HTMLImageElement && target.hasAttribute("data-img-fallback")) {
        showFallback(target);
      }
    },
    true
  );

  document.querySelectorAll<HTMLImageElement>("img[data-img-fallback]").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) {
      showFallback(img);
    }
  });
}

function initScrollReveal() {
  const elements = document.querySelectorAll<HTMLElement>(".reveal");
  if (elements.length === 0) return;

  if (!("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  document.documentElement.classList.add("js-anim");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
  );

  elements.forEach((el) => observer.observe(el));
}

function initSmartNavbarAndScrollWidgets() {
  const header = document.getElementById("site-header");
  const backToTop = document.getElementById("back-to-top");
  const progressBar = document.getElementById("reading-progress");

  let lastScrollY = window.scrollY;
  let ticking = false;

  const update = () => {
    const currentY = window.scrollY;
    const isLockedOpen =
      document.body.classList.contains("modal-open") ||
      document.documentElement.classList.contains("search-dropdown-open");

    if (header) {
      header.classList.toggle("is-scrolled", currentY > 12);
      if (currentY > 110 && currentY > lastScrollY + 6 && !isLockedOpen) {
        header.classList.add("is-hidden");
      } else if (currentY < lastScrollY - 4 || currentY <= 80 || isLockedOpen) {
        header.classList.remove("is-hidden");
      }
    }

    if (backToTop) {
      backToTop.classList.toggle("is-visible", currentY > 420);
    }

    if (progressBar) {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct =
        scrollable > 0 ? Math.min(100, Math.max(0, (currentY / scrollable) * 100)) : 0;
      progressBar.style.width = `${pct}%`;
    }

    lastScrollY = currentY;
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true }
  );

  backToTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  update();
}

function initCopyButtons() {
  document.querySelectorAll<HTMLButtonElement>("[data-copy-url]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const rawUrl = btn.dataset.copyUrl;
      const fullUrl = rawUrl
        ? new URL(rawUrl, window.location.origin).toString()
        : window.location.href;
      copyShareUrl(fullUrl);
    });
  });
}

initImageFallbacks();
initNavUtilities();
initBookmarkControls();
initScrollReveal();
initSmartNavbarAndScrollWidgets();
initCopyButtons();
