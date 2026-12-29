/** Shared search normalization and FLIP animation for filterable card grids. */

export function normalizeSearch(value: string): string {
    return value
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .trim();
}

interface GridMotionOptions {
    moveDuration: number;
    enterDuration: number;
    enterDistance: number;
    stagger: number;
    threshold: number;
}

interface GridResult {
    element: HTMLElement;
    visible: boolean;
}

const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

export function createGridMotion(options: GridMotionOptions) {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Map<HTMLElement, Animation>();

    function cancel() {
        animations.forEach(animation => animation.cancel());
        animations.clear();
    }

    function register(element: HTMLElement, animation: Animation) {
        animations.set(element, animation);
        const cleanup = () => {
            if (animations.get(element) === animation) {
                animations.delete(element);
            }
        };
        animation.onfinish = cleanup;
        animation.oncancel = cleanup;
    }

    function update(results: GridResult[], animate = true) {
        if (!results.some(({ element, visible }) => element.hidden === visible)) {
            return;
        }

        const shouldAnimate =
            animate &&
            !motion.matches &&
            typeof HTMLElement.prototype.animate === "function";

        // FIRST: read all old positions before any layout changes.
        const before = new Map<HTMLElement, DOMRect>();
        if (shouldAnimate) {
            for (const { element } of results) {
                if (!element.hidden) {
                    before.set(element, element.getBoundingClientRect());
                }
            }
        }

        cancel();

        // LAST: apply visibility, then read the final positions together.
        for (const { element, visible } of results) {
            if (element.hidden === visible) {
                element.hidden = !visible;
            }
        }

        if (!shouldAnimate) return;

        const after = new Map<HTMLElement, DOMRect>();
        for (const { element, visible } of results) {
            if (visible) {
                after.set(element, element.getBoundingClientRect());
            }
        }

        // INVERT / PLAY: start animations only after the geometry reads.
        let entranceIndex = 0;
        for (const { element, visible } of results) {
            if (!visible) continue;

            const previous = before.get(element);
            const current = after.get(element);
            if (!current) continue;

            if (previous) {
                const x = previous.left - current.left;
                const y = previous.top - current.top;

                if (
                    Math.abs(x) < options.threshold &&
                    Math.abs(y) < options.threshold
                ) continue;

                register(element, element.animate(
                    [
                        { transform: `translate3d(${x}px, ${y}px, 0)` },
                        { transform: "translate3d(0, 0, 0)" }
                    ],
                    {
                        duration: options.moveDuration,
                        easing: EASING
                    }
                ));
            } else {
                register(element, element.animate(
                    [
                        {
                            opacity: 0,
                            transform: `translate3d(0, ${options.enterDistance}px, 0) scale(0.98)`
                        },
                        {
                            opacity: 1,
                            transform: "translate3d(0, 0, 0) scale(1)"
                        }
                    ],
                    {
                        duration: options.enterDuration,
                        delay: Math.min(entranceIndex * options.stagger, 140),
                        easing: EASING,
                        fill: "backwards"
                    }
                ));
                entranceIndex++;
            }
        }
    }

    motion.addEventListener("change", event => {
        if (event.matches) cancel();
    });

    return { update };
}
