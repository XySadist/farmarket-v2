const searchInput = document.getElementById("article-search") as HTMLInputElement | null;
const catBtns = document.querySelectorAll<HTMLButtonElement>(".article-cat-btn");
const cards = Array.from(document.querySelectorAll<HTMLElement>(".article-card"));
const countEl = document.getElementById("article-count");
const emptyEl = document.getElementById("article-empty");
const resetBtn = document.getElementById("article-reset");

let activeCat = "Semua";

function applyArticleFilters() {
  const q = searchInput?.value.trim().toLowerCase() ?? "";

  const visible = cards.filter((card) => {
    const matchesCat = activeCat === "Semua" || card.dataset.category === activeCat;
    const matchesQuery = q === "" || (card.dataset.search ?? "").includes(q);
    return matchesCat && matchesQuery;
  });

  cards.forEach((c) => c.classList.add("hidden"));
  visible.forEach((c, idx) => {
    c.style.setProperty("--enter-delay", `${Math.min(idx, 8) * 35}ms`);
    c.classList.remove("hidden", "card-enter");
  });
  if (visible.length > 0) {
    void visible[0].offsetWidth;
  }
  visible.forEach((c) => {
    c.classList.add("card-enter");
  });

  if (countEl) {
    countEl.textContent = `Menampilkan ${visible.length} artikel`;
  }
  emptyEl?.classList.toggle("hidden", visible.length > 0);
}

function setCategory(cat: string) {
  activeCat = cat;
  catBtns.forEach((btn) => {
    const isActive = (btn.dataset.category ?? "Semua") === cat;
    btn.classList.toggle("bg-[var(--color-forest)]", isActive);
    btn.classList.toggle("text-white", isActive);
    btn.classList.toggle("border-[var(--color-forest)]", isActive);
    btn.classList.toggle("bg-white", !isActive);
    btn.classList.toggle("text-[var(--color-muted)]", !isActive);
    btn.classList.toggle("border-[var(--color-line)]", !isActive);
  });
}

catBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    setCategory(btn.dataset.category ?? "Semua");
    applyArticleFilters();
  });
});

searchInput?.addEventListener("input", applyArticleFilters);

resetBtn?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  setCategory("Semua");
  applyArticleFilters();
});
