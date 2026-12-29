import { createGridMotion, normalizeSearch } from "./gridMotion";

export function mountSkillExplorer(explorer: HTMLElement): void {
    if (explorer.dataset.initialized === "true") return;

    const grid = explorer.querySelector<HTMLElement>("[data-skill-grid]");
    const search = explorer.querySelector<HTMLInputElement>("[data-skill-search]");
    const filters = Array.from(explorer.querySelectorAll<HTMLButtonElement>(
        "[data-skill-filter]"
    ));
    const reset = explorer.querySelector<HTMLButtonElement>("[data-skill-reset]");
    const counter = explorer.querySelector<HTMLElement>("[data-skill-count]");
    const empty = explorer.querySelector<HTMLElement>("[data-skill-empty]");

    if (!grid || !search || !reset || !counter || !empty || !filters.length) {
        return;
    }

    explorer.dataset.initialized = "true";

    const entries = Array.from(grid.querySelectorAll<HTMLElement>(
        "[data-skill-item]"
    )).map(element => ({
        element,
        category: element.dataset.skillCategory ?? "",
        searchIndex: normalizeSearch(element.dataset.skillSearchText ?? "")
    }));

    const motion = createGridMotion({
        moveDuration: 460,
        enterDuration: 380,
        enterDistance: 16,
        stagger: 35,
        threshold: 0.5
    });

    let activeCategory = "all";

    function updateResults(animate = true) {
        const query = normalizeSearch(search!.value);
        const terms = query.split(/\s+/).filter(Boolean);

        const results = entries.map(entry => ({
            element: entry.element,
            visible:
                (activeCategory === "all" || entry.category === activeCategory) &&
                terms.every(term => entry.searchIndex.includes(term))
        }));

        filters.forEach(filter => {
            filter.setAttribute(
                "aria-pressed",
                String(filter.dataset.skillFilter === activeCategory)
            );
        });

        const visibleCount = results.filter(result => result.visible).length;
        counter!.textContent = `${visibleCount} of ${entries.length} skills`;
        reset!.hidden = activeCategory === "all" && query.length === 0;
        empty!.hidden = visibleCount > 0;

        motion.update(results, animate);
    }

    filters.forEach(filter => {
        filter.addEventListener("click", () => {
            const category = filter.dataset.skillFilter;
            if (!category || category === activeCategory) return;
            activeCategory = category;
            updateResults();
        });
    });

    search.addEventListener("input", () => updateResults());

    search.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !search.value) return;
        event.preventDefault();
        search.value = "";
        updateResults();
    });

    reset.addEventListener("click", () => {
        activeCategory = "all";
        search.value = "";
        updateResults();
        search.focus({ preventScroll: true });
    });

    updateResults(false);
    search.disabled = false;
    filters.forEach(filter => { filter.disabled = false; });
}
