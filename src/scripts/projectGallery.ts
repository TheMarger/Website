import { createGridMotion, normalizeSearch } from "./gridMotion";

export function mountProjectGallery(explorer: HTMLElement) {
    if (explorer.dataset.projectGalleryReady === "true") return;

    const search = explorer.querySelector<HTMLInputElement>(
        "[data-project-search-input]"
    );
    const buttons = Array.from(explorer.querySelectorAll<HTMLButtonElement>(
        "[data-project-filter]"
    ));
    const count = explorer.querySelector<HTMLElement>("[data-project-count]");
    const empty = explorer.querySelector<HTMLElement>("[data-project-empty]");

    if (!search || !count || !empty || !buttons.length) return;
    explorer.dataset.projectGalleryReady = "true";

    const items = Array.from(explorer.querySelectorAll<HTMLElement>(
        "[data-project-item]"
    )).map(element => ({
        element,
        categories: new Set(
            (element.dataset.projectCategories ?? "").split(/\s+/).filter(Boolean)
        ),
        searchIndex: normalizeSearch(element.dataset.projectSearch ?? "")
    }));

    const motion = createGridMotion({
        moveDuration: 420,
        enterDuration: 420,
        enterDistance: 12,
        stagger: 0,
        threshold: 1
    });

    let activeCategory = "all";

    function updateGallery(animate = true) {
        const terms = normalizeSearch(search!.value).split(/\s+/).filter(Boolean);

        const results = items.map(item => ({
            element: item.element,
            visible:
                (activeCategory === "all" || item.categories.has(activeCategory)) &&
                terms.every(term => item.searchIndex.includes(term))
        }));

        const total = results.filter(result => result.visible).length;
        count!.textContent = `${total} ${total === 1 ? "project" : "projects"}`;
        empty!.hidden = total !== 0;

        buttons.forEach(button => {
            button.setAttribute(
                "aria-pressed",
                String(button.dataset.projectFilter === activeCategory)
            );
        });

        motion.update(results, animate);
    }

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const category = button.dataset.projectFilter;
            if (!category || category === activeCategory) return;
            activeCategory = category;
            updateGallery();
        });
    });

    search.addEventListener("input", () => updateGallery());

    search.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !search.value) return;
        event.preventDefault();
        search.value = "";
        updateGallery();
    });

    updateGallery(false);
}
