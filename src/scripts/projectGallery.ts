export function mountProjectGallery(explorer: HTMLElement) {

    const search = explorer.querySelector<HTMLInputElement>(
        "[data-project-search-input]"
    );

    const buttons = Array.from(
        explorer.querySelectorAll<HTMLButtonElement>(
            "[data-project-filter]"
        )
    );

    const count = explorer.querySelector<HTMLElement>(
        "[data-project-count]"
    );

    const empty = explorer.querySelector<HTMLElement>(
        "[data-project-empty]"
    );

    if (!search || !count || !empty) return;

    const items = Array.from(
        explorer.querySelectorAll<HTMLElement>(
            "[data-project-item]"
        )
    ).map(element => ({
        element,

        categories: new Set(
            (element.dataset.projectCategories ?? "").split(" ")
        ),

        searchableText:
            element.dataset.projectSearch ?? ""
    }));

    const motion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const animations = new Map<HTMLElement, Animation>();

    let activeCategory = "all";

    function updateGallery(animate = true) {

        const words = search!.value
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);

        const results = items.map(item => {

            const categoryMatches =
                activeCategory === "all" ||
                item.categories.has(activeCategory);

            const searchMatches = words.every(word =>
                item.searchableText.includes(word)
            );

            return {
                element: item.element,
                visible: categoryMatches && searchMatches
            };
        });

        const total = results.filter(
            result => result.visible
        ).length;

        count!.textContent =
            `${total} ${total === 1 ? "project" : "projects"}`;

        empty!.hidden = total !== 0;

        const layoutChanged = results.some(result =>
            result.element.hidden !== !result.visible
        );

        if (!layoutChanged) return;

        // Capture the current positions before rearranging.

        const previousPositions = new Map<HTMLElement, DOMRect>();

        items.forEach(({ element }) => {
            if (!element.hidden) {
                previousPositions.set(
                    element,
                    element.getBoundingClientRect()
                );
            }
        });

        // Cancel any unfinished gallery animations.

        animations.forEach(animation => animation.cancel());
        animations.clear();

        // Apply the search and category filters.

        results.forEach(({ element, visible }) => {
            element.hidden = !visible;
        });

        if (!animate || motion.matches) return;

        // Animate cards into their new positions.

        results.forEach(({ element, visible }) => {

            if (!visible) return;

            const previous = previousPositions.get(element);
            const current = element.getBoundingClientRect();

            let keyframes: Keyframe[];

            if (previous) {

                const x = previous.left - current.left;
                const y = previous.top - current.top;

                if (Math.abs(x) < 1 && Math.abs(y) < 1) return;

                keyframes = [
                    { transform: `translate(${x}px, ${y}px)` },
                    { transform: "translate(0, 0)" }
                ];

            } else {

                keyframes = [
                    {
                        opacity: 0,
                        transform: "translateY(12px) scale(0.98)"
                    },
                    {
                        opacity: 1,
                        transform: "translateY(0) scale(1)"
                    }
                ];

            }

            const animation = element.animate(keyframes, {
                duration: 420,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)"
            });

            animations.set(element, animation);

            animation.onfinish = () => {
                if (animations.get(element) === animation) {
                    animations.delete(element);
                }
            };

        });

    }

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            activeCategory =
                button.dataset.projectFilter ?? "all";

            buttons.forEach(item => {
                item.setAttribute(
                    "aria-pressed",
                    String(item === button)
                );
            });

            updateGallery();

        });

    });

    search.addEventListener("input", () => {
        updateGallery();
    });

    updateGallery(false);

}