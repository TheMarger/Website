export function mountProjectCircuit(gallery: HTMLElement) {

    const circuit = gallery.querySelector<SVGSVGElement>(
        "[data-project-circuit]"
    );

    const trace = gallery.querySelector<SVGPathElement>(
        "[data-circuit-trace]"
    );

    const highlight = gallery.querySelector<SVGPathElement>(
        "[data-circuit-highlight]"
    );

    const signal = gallery.querySelector<SVGPathElement>(
        "[data-circuit-signal]"
    );

    if (!circuit || !trace || !highlight || !signal) return;

    const svg = circuit;
    const basePath = trace;
    const highlightPath = highlight;
    const signalPath = signal;

    const cards = Array.from(
        gallery.querySelectorAll<HTMLElement>(
            "[data-project-item]"
        )
    );

    const motion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const routes = new Map<HTMLElement, string>();

    let hovered: HTMLElement | null = null;
    let focused: HTMLElement | null = null;

    let signalAnimation: Animation | null = null;

    let redrawFrame = 0;
    let revealTimer = 0;

    function illuminate(animate = true) {

        signalAnimation?.cancel();

        const active =
            hovered && routes.has(hovered)
                ? hovered
                : focused;

        const route = active
            ? routes.get(active)
            : undefined;

        svg.dataset.active = String(Boolean(route));

        if (!route) return;

        highlightPath.setAttribute("d", route);
        signalPath.setAttribute("d", route);

        if (!animate || motion.matches || typeof signalPath.animate !== "function") return;

        signalAnimation = signalPath.animate(
            [
                {
                    strokeDashoffset: "14",
                    opacity: 0
                },
                {
                    strokeDashoffset: "0",
                    opacity: 1,
                    offset: 0.12
                },
                {
                    strokeDashoffset: "-94",
                    opacity: 1,
                    offset: 0.85
                },
                {
                    strokeDashoffset: "-100",
                    opacity: 0
                }
            ],
            {
                duration: 650,
                easing: "linear"
            }
        );

    }

    function drawCircuit() {

        const visibleCards = cards.filter(
            card => !card.hidden
        );

        routes.clear();

        const width = gallery.clientWidth;
        const height = gallery.clientHeight;

        svg.setAttribute(
            "viewBox",
            `-16 -16 ${width + 32} ${height + 32}`
        );

        if (!visibleCards.length) {

            basePath.setAttribute("d", "");
            illuminate(false);

            return;
        }

        const busX = -12;

        const terminals = visibleCards.map(card => {

            const index = cards.indexOf(card);

            // Slight variation between terminals.

            const offset = 24 + (index % 3) * 12;

            card.style.setProperty(
                "--project-terminal-offset",
                `${offset}px`
            );

            return {
                card,
                x: card.offsetLeft + offset,
                y: card.offsetTop - 5,
                railY: card.offsetTop - 12
            };

        });

        const firstRail = Math.min(
            ...terminals.map(terminal => terminal.railY)
        );

        const lastRail = Math.max(
            ...terminals.map(terminal => terminal.railY)
        );

        // Main vertical circuit bus.

        const paths = [
            `M ${busX} ${firstRail - 4} V ${lastRail}`
        ];

        const rows = new Map<number, number[]>();

        terminals.forEach(terminal => {

            const row = rows.get(terminal.railY) ?? [];

            row.push(terminal.x);

            rows.set(terminal.railY, row);

        });

        // Horizontal traces running above each row.

        rows.forEach((positions, y) => {

            const end = Math.max(...positions) - 7;

            paths.push(
                `M ${busX} ${y} H ${end}`
            );

        });

        // Individual branches leading into each card.

        terminals.forEach(({ card, x, y, railY }) => {

            paths.push(
                `M ${x - 7} ${railY} L ${x} ${y}`
            );

            routes.set(
                card,
                `
                    M ${busX} ${firstRail - 4}
                    V ${railY}
                    H ${x - 7}
                    L ${x} ${y}
                `
            );

        });

        basePath.setAttribute("d", paths.join(" "));

        illuminate(false);

    }

    function scheduleRedraw() {

        if (redrawFrame) return;

        redrawFrame = requestAnimationFrame(() => {

            redrawFrame = 0;
            drawCircuit();

        });

    }

    // Hover and keyboard interaction.

    cards.forEach(card => {

        card.addEventListener("pointerenter", event => {

            if (event.pointerType === "touch") return;

            hovered = card;
            illuminate();

        });

        card.addEventListener("pointerleave", () => {

            if (hovered === card) hovered = null;

            illuminate(false);

        });

        card.addEventListener("focusin", () => {

            focused = card;
            illuminate();

        });

        card.addEventListener("focusout", event => {

            if (
                event.relatedTarget instanceof Node &&
                card.contains(event.relatedTarget)
            ) return;

            if (focused === card) focused = null;

            illuminate(false);

        });

    });

    // Recalculate when the layout changes.

    const resizeObserver = new ResizeObserver(
        scheduleRedraw
    );

    resizeObserver.observe(gallery);

    cards.forEach(card => {
        resizeObserver.observe(card);
    });

    // Synchronize circuitry with category filtering.

    const mutationObserver = new MutationObserver(() => {

        if (!motion.matches) {

            gallery.dataset.circuitReflow = "true";

            window.clearTimeout(revealTimer);

            revealTimer = window.setTimeout(() => {

                delete gallery.dataset.circuitReflow;

            }, 420);

        }

        scheduleRedraw();

    });

    mutationObserver.observe(gallery, {
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"]
    });

    motion.addEventListener("change", event => {
        if (event.matches) {
            window.clearTimeout(revealTimer);
            delete gallery.dataset.circuitReflow;
            illuminate(false);
        }
    });

    drawCircuit();

}