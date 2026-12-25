/* ========================================
   SKILL EXPLORER
   ======================================== */

interface SkillEntry {
    element: HTMLElement;
    category: string;
    searchIndex: string;
}


/* ========================================
   SEARCH NORMALIZATION
   ======================================== */

function normalizeSearch(value: string): string {
    return value
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .trim();
}


/* ========================================
   INITIALIZATION
   ======================================== */

export function mountSkillExplorer(
    explorer: HTMLElement
): void {

    if (explorer.dataset.initialized === "true") {
        return;
    }

    const grid = explorer.querySelector<HTMLElement>(
        "[data-skill-grid]"
    );

    const search = explorer.querySelector<HTMLInputElement>(
        "[data-skill-search]"
    );

    const filters = Array.from(
        explorer.querySelectorAll<HTMLButtonElement>(
            "[data-skill-filter]"
        )
    );

    const reset = explorer.querySelector<HTMLButtonElement>(
        "[data-skill-reset]"
    );

    const counter = explorer.querySelector<HTMLElement>(
        "[data-skill-count]"
    );

    const empty = explorer.querySelector<HTMLElement>(
        "[data-skill-empty]"
    );

    if (
        !grid ||
        !search ||
        !reset ||
        !counter ||
        !empty ||
        filters.length === 0
    ) {
        return;
    }

    explorer.dataset.initialized = "true";


    /* ========================================
       BUILD SEARCH INDEX
       ======================================== */

    const entries: SkillEntry[] = Array.from(
        grid.querySelectorAll<HTMLElement>(
            "[data-skill-item]"
        )
    ).map(element => ({

        element,

        category:
            element.dataset.skillCategory ?? "",

        searchIndex: normalizeSearch(
            element.dataset.skillSearchText ?? ""
        )

    }));


    /* ========================================
       APPLICATION STATE
       ======================================== */

    let activeCategory = "all";

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const animations = new Map<HTMLElement, Animation>();

    const animationEasing =
        "cubic-bezier(0.22, 1, 0.36, 1)";


    /* ========================================
       ANIMATION MANAGEMENT
       ======================================== */

    function stopAnimations(): void {

        animations.forEach(animation => {
            animation.cancel();
        });

        animations.clear();

    }

    function registerAnimation(
        element: HTMLElement,
        animation: Animation
    ): void {

        animations.set(element, animation);

        const cleanup = () => {

            if (animations.get(element) === animation) {
                animations.delete(element);
            }

        };

        animation.onfinish = cleanup;
        animation.oncancel = cleanup;

    }


    /* ========================================
       CARD MOVEMENT
       ======================================== */

    function animateMovement(
        element: HTMLElement,
        previous: DOMRect,
        current: DOMRect
    ): void {

        const deltaX = previous.left - current.left;
        const deltaY = previous.top - current.top;

        if (
            Math.abs(deltaX) < 0.5 &&
            Math.abs(deltaY) < 0.5
        ) {
            return;
        }

        const animation = element.animate(
            [
                {
                    transform:
                        `translate3d(${deltaX}px, ${deltaY}px, 0)`
                },
                {
                    transform:
                        "translate3d(0, 0, 0)"
                }
            ],
            {
                duration: 460,
                easing: animationEasing
            }
        );

        registerAnimation(element, animation);

    }


    /* ========================================
       CARD ENTRANCE
       ======================================== */

    function animateEntrance(
        element: HTMLElement,
        index: number
    ): void {

        const animation = element.animate(
            [
                {
                    opacity: 0,
                    transform:
                        "translate3d(0, 16px, 0) scale(0.98)"
                },
                {
                    opacity: 1,
                    transform:
                        "translate3d(0, 0, 0) scale(1)"
                }
            ],
            {
                duration: 380,

                delay: Math.min(index * 35, 140),

                easing: animationEasing,

                fill: "backwards"
            }
        );

        registerAnimation(element, animation);

    }


    /* ========================================
       FILTER AND SEARCH LOGIC
       ======================================== */

    function updateResults(
        animate: boolean = true
    ): void {

        const query = normalizeSearch(search.value);

        const terms = query
            .split(/\s+/)
            .filter(Boolean);


        /* Determine which cards should remain visible */

        const matches = entries.map(entry => {

            const matchesCategory =
                activeCategory === "all" ||
                entry.category === activeCategory;

            const matchesSearch = terms.every(term =>
                entry.searchIndex.includes(term)
            );

            return matchesCategory && matchesSearch;

        });


        /* Update category selection */

        filters.forEach(filter => {

            const selected =
                filter.dataset.skillFilter === activeCategory;

            filter.setAttribute(
                "aria-pressed",
                String(selected)
            );

        });


        /* Update results information */

        const visibleCount = matches.filter(Boolean).length;

        counter.textContent =
            `${visibleCount} of ${entries.length} skills`;

        reset.hidden =
            activeCategory === "all" &&
            query.length === 0;

        empty.hidden = visibleCount > 0;


        /* Avoid unnecessary layout recalculations */

        const layoutChanged = entries.some(
            (entry, index) =>
                entry.element.hidden === matches[index]
        );

        if (!layoutChanged) {
            return;
        }


        /* Respect accessibility preferences */

        const shouldAnimate =
            animate &&
            !reducedMotion.matches &&
            typeof grid.animate === "function";


        /* ========================================
           FLIP — FIRST
           Record current positions
           ======================================== */

        const previousPositions =
            new Map<HTMLElement, DOMRect>();

        if (shouldAnimate) {

            entries.forEach(entry => {

                if (!entry.element.hidden) {

                    previousPositions.set(
                        entry.element,
                        entry.element.getBoundingClientRect()
                    );

                }

            });

        }


        /* Cancel interrupted animations */

        stopAnimations();


        /* ========================================
           FLIP — LAST
           Apply the new layout
           ======================================== */

        entries.forEach((entry, index) => {

            entry.element.hidden = !matches[index];

        });

        if (!shouldAnimate) {
            return;
        }


        /* Read all final positions together */

        const currentPositions =
            new Map<HTMLElement, DOMRect>();

        entries.forEach(entry => {

            if (!entry.element.hidden) {

                currentPositions.set(
                    entry.element,
                    entry.element.getBoundingClientRect()
                );

            }

        });


        /* ========================================
           FLIP — INVERT AND PLAY
           ======================================== */

        let entranceIndex = 0;

        entries.forEach(entry => {

            const element = entry.element;

            if (element.hidden) {
                return;
            }

            const previous = previousPositions.get(element);
            const current = currentPositions.get(element);

            if (!current) {
                return;
            }

            if (previous) {

                animateMovement(
                    element,
                    previous,
                    current
                );

            } else {

                animateEntrance(
                    element,
                    entranceIndex
                );

                entranceIndex++;

            }

        });

    }


    /* ========================================
       CATEGORY FILTERS
       ======================================== */

    filters.forEach(filter => {

        filter.addEventListener("click", () => {

            const category = filter.dataset.skillFilter;

            if (
                !category ||
                category === activeCategory
            ) {
                return;
            }

            activeCategory = category;

            updateResults();

        });

    });


    /* ========================================
       LIVE SEARCH
       ======================================== */

    search.addEventListener("input", () => {

        updateResults();

    });


    /* Clear search with Escape */

    search.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            search.value.length > 0
        ) {

            event.preventDefault();

            search.value = "";

            updateResults();

        }

    });


    /* ========================================
       RESET ALL FILTERS
       ======================================== */

    reset.addEventListener("click", () => {

        activeCategory = "all";

        search.value = "";

        updateResults();

        search.focus({
            preventScroll: true
        });

    });


    /* ========================================
       REDUCED MOTION
       ======================================== */

    reducedMotion.addEventListener("change", event => {

        if (event.matches) {
            stopAnimations();
        }

    });


    /* ========================================
       INITIAL STATE
       ======================================== */

    updateResults(false);

    search.disabled = false;

    filters.forEach(filter => {
        filter.disabled = false;
    });

}