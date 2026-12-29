// ========================================
// ACADEMIC BUS CONFIGURATION
// ========================================

const SCROLL_SENSITIVITY = 1.45;

const SMOOTHING_MS = 115;

const DRAG_THRESHOLD = 5;

const MOMENTUM_DURATION = 160;

const MAX_MOMENTUM = 380;

const EDGE_THRESHOLD = 1;

function clamp(
    value: number,
    min: number,
    max: number
) {
    return Math.min(max, Math.max(min, value));
}

// ========================================
// INITIALIZATION
// ========================================

export function mountAcademicBus(
    bus: HTMLElement
) {

    const workspace = bus.parentElement;

    const explorer = bus.closest<HTMLElement>(
        "[data-academic-explorer]"
    );

    if (!workspace || !explorer) return;

    const buttons =
        workspace.querySelectorAll<HTMLButtonElement>(
            "[data-step]"
        );

    const progress =
        workspace.querySelector<HTMLElement>(
            "[data-bus-progress]"
        );

    const motion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const controller = new AbortController();

    const { signal } = controller;

    // ====================================
    // CAMERA STATE
    // ====================================

    let current = bus.scrollLeft;
    let target = current;

    let maxScroll = 0;

    let frameId = 0;
    let lastFrame = 0;

    let previousYear =
        explorer.dataset.activeYear ?? "all";

    let previousView =
        explorer.dataset.activeView ?? "circuit";

    let entranceAnimations: Animation[] = [];

    // ====================================
    // POINTER STATE
    // ====================================

    let pointerId: number | null = null;

    let dragging = false;

    let startX = 0;
    let startScroll = 0;

    let lastX = 0;
    let lastMove = 0;

    let velocity = 0;

    // ====================================
    // NAVIGATION INDICATOR
    // ====================================

    function updateInterface() {

        const position = clamp(
            bus.scrollLeft,
            0,
            maxScroll
        );

        buttons.forEach(button => {

            const previous =
                button.dataset.step === "-1";

            button.disabled = previous
                ? position <= EDGE_THRESHOLD
                : position >= maxScroll - EDGE_THRESHOLD;

        });

        if (!progress || !bus.scrollWidth) return;

        const ratio =
            bus.clientWidth / bus.scrollWidth;

        const offset =
            position / bus.scrollWidth;

        progress.style.width =
            `${ratio * 100}%`;

        progress.style.left =
            `${offset * 100}%`;

    }

    // ====================================
    // CAMERA ANIMATION
    // ====================================

    function stopAnimation() {

        cancelAnimationFrame(frameId);

        frameId = 0;

        current = bus.scrollLeft;
        target = current;

    }

    function animate(time: number) {

        frameId = 0;

        const delta = clamp(
            time - lastFrame,
            1,
            64
        );

        lastFrame = time;

        const smoothing = motion.matches
            ? 1
            : 1 - Math.exp(-delta / SMOOTHING_MS);

        current +=
            (target - current) * smoothing;

        const settled =
            Math.abs(target - current) < 0.25;

        if (settled) {
            current = target;
        }

        bus.scrollLeft = current;

        if (!settled) {

            frameId = requestAnimationFrame(
                animate
            );

        }

    }

    function moveTo(position: number) {

        target = clamp(
            position,
            0,
            maxScroll
        );

        if (motion.matches) {

            cancelAnimationFrame(frameId);

            frameId = 0;

            current = target;

            bus.scrollLeft = target;

            updateInterface();

            return;

        }

        if (!frameId) {

            lastFrame = performance.now();

            frameId = requestAnimationFrame(
                animate
            );

        }

    }

    // ====================================
    // HORIZONTAL SCROLLING
    // ====================================

    bus.addEventListener("wheel", event => {

        if (
            event.ctrlKey ||
            event.metaKey ||
            dragging
        ) return;

        const horizontal =
            Math.abs(event.deltaX) >
            Math.abs(event.deltaY);

        const rawDelta = horizontal
            ? event.deltaX
            : event.deltaY;

        if (!rawDelta || maxScroll <= 0) return;

        const multiplier =
            event.deltaMode === 1
                ? 16
                : event.deltaMode === 2
                    ? bus.clientWidth
                    : 1;

        const delta =
            rawDelta *
            multiplier *
            (horizontal ? 1 : SCROLL_SENSITIVITY);

        const atStart =
            bus.scrollLeft <= EDGE_THRESHOLD;

        const atEnd =
            bus.scrollLeft >=
            maxScroll - EDGE_THRESHOLD;

        // Allow leaving the workspace at its edges.

        if (
            (delta < 0 && atStart) ||
            (delta > 0 && atEnd)
        ) {

            stopAnimation();

            return;

        }

        event.preventDefault();

        if (!frameId) {

            current = bus.scrollLeft;

            target = current;

        }

        moveTo(target + delta);

    }, {
        passive: false,
        signal
    });

    // ====================================
    // CLICK AND DRAG
    // ====================================

    bus.addEventListener("pointerdown", event => {

        if (
            event.pointerType !== "mouse" ||
            event.button !== 0
        ) return;

        if (
            event.target instanceof Element &&
            event.target.closest(
                "a, button, input, select, textarea"
            )
        ) return;

        stopAnimation();

        pointerId = event.pointerId;

        startX = event.clientX;
        startScroll = bus.scrollLeft;

        lastX = event.clientX;
        lastMove = performance.now();

        velocity = 0;

        dragging = false;

        bus.setPointerCapture(event.pointerId);

    }, { signal });

    bus.addEventListener("pointermove", event => {

        if (event.pointerId !== pointerId) return;

        const distance =
            event.clientX - startX;

        if (
            !dragging &&
            Math.abs(distance) < DRAG_THRESHOLD
        ) return;

        if (!dragging) {

            dragging = true;

            bus.dataset.dragging = "true";

        }

        const now = performance.now();

        const elapsed = Math.max(
            8,
            now - lastMove
        );

        const movement =
            lastX - event.clientX;

        velocity =
            velocity * 0.35 +
            movement / elapsed * 0.65;

        current = clamp(
            startScroll - distance,
            0,
            maxScroll
        );

        target = current;

        bus.scrollLeft = current;

        lastX = event.clientX;

        lastMove = now;

    }, { signal });

    function finishDrag(event: PointerEvent) {

        if (event.pointerId !== pointerId) return;

        pointerId = null;

        const wasDragging = dragging;

        dragging = false;

        delete bus.dataset.dragging;

        const recent =
            performance.now() - lastMove < 80;

        if (
            wasDragging &&
            recent &&
            !motion.matches &&
            event.type === "pointerup"
        ) {

            const momentum = clamp(
                velocity * MOMENTUM_DURATION,
                -MAX_MOMENTUM,
                MAX_MOMENTUM
            );

            moveTo(
                bus.scrollLeft + momentum
            );

        }

        velocity = 0;

    }

    bus.addEventListener(
        "pointerup",
        finishDrag,
        { signal }
    );

    bus.addEventListener(
        "pointercancel",
        finishDrag,
        { signal }
    );

    bus.addEventListener(
        "lostpointercapture",
        finishDrag,
        { signal }
    );

    bus.addEventListener("touchstart", () => {

        stopAnimation();

    }, {
        passive: true,
        signal
    });

    // ====================================
    // BUTTON AND KEYBOARD NAVIGATION
    // ====================================

    function getColumnWidth() {

        const column = bus.querySelector<HTMLElement>(
            "[data-bus-year]:not([hidden]) [data-bus-column]"
        );

        return column?.offsetWidth ??
            bus.clientWidth * 0.8;

    }

    function moveByColumn(direction: number) {

        if (!frameId) {

            current = bus.scrollLeft;
            target = current;

        }

        moveTo(
            target + getColumnWidth() * direction
        );

    }

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            moveByColumn(
                Number(button.dataset.step)
            );

        }, { signal });

    });

    bus.addEventListener("keydown", event => {

        if (
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
        ) return;

        switch (event.key) {

            case "ArrowLeft":

                moveByColumn(-1);

                break;

            case "ArrowRight":

                moveByColumn(1);

                break;

            case "Home":

                moveTo(0);

                break;

            case "End":

                moveTo(maxScroll);

                break;

            default:

                return;

        }

        event.preventDefault();

    }, { signal });

    // ====================================
    // YEAR TRANSITION ANIMATIONS
    // ====================================

    function cancelEntrance() {

        entranceAnimations.forEach(animation => {

            animation.cancel();

        });

        entranceAnimations = [];

    }

    function animateEntrance(direction = 1) {

        cancelEntrance();

        if (motion.matches || typeof bus.animate !== "function") return;

        const banks = bus.querySelectorAll<HTMLElement>(
            "[data-bus-year]:not([hidden])"
        );

        banks.forEach(bank => {

            const columns =
                bank.querySelectorAll<HTMLElement>(
                    "[data-bus-column]"
                );

            // Empty future academic years

            if (!columns.length) {

                const animation = bank.animate(

                    [
                        {
                            opacity: 0,
                            transform: "translateY(15px)"
                        },
                        {
                            opacity: 1,
                            transform: "translateY(0)"
                        }
                    ],

                    {
                        duration: 500,
                        easing:
                            "cubic-bezier(0.22, 1, 0.36, 1)"
                    }

                );

                entranceAnimations.push(animation);

                return;

            }

            columns.forEach((column, index) => {

                const delay = Math.min(
                    index * 65,
                    325
                );

                const routing =
                    column.querySelector<HTMLElement>(
                        ".bus-routing"
                    );

                const upper =
                    column.querySelector<HTMLElement>(
                        ".bus-module-upper"
                    );

                const lower =
                    column.querySelector<HTMLElement>(
                        ".bus-module-lower"
                    );

                // Circuitry powers on first.

                if (routing) {

                    const animation = routing.animate(

                        [
                            {
                                opacity: 0,
                                transform:
                                    "scaleY(0.35)"
                            },
                            {
                                opacity: 1,
                                transform:
                                    "scaleY(1)"
                            }
                        ],

                        {
                            duration: 550,
                            delay,
                            fill: "backwards",
                            easing:
                                "cubic-bezier(0.22, 1, 0.36, 1)"
                        }

                    );

                    entranceAnimations.push(animation);

                }

                // Course instruments emerge
                // from the central signal bus.

                [upper, lower].forEach(
                    (module, moduleIndex) => {

                        if (!module) return;

                        const vertical =
                            moduleIndex === 0 ? 24 : -24;

                        const horizontal =
                            direction * 32;

                        const animation = module.animate(

                            [
                                {
                                    opacity: 0,

                                    transform: `
                                        translate(
                                            ${horizontal}px,
                                            ${vertical}px
                                        )
                                        scale(0.94)
                                    `
                                },

                                {
                                    opacity: 1,

                                    transform:
                                        "translate(0, 0) scale(1)"
                                }
                            ],

                            {
                                duration: 650,

                                delay:
                                    delay +
                                    80 +
                                    moduleIndex * 45,

                                fill: "backwards",

                                easing:
                                    "cubic-bezier(0.22, 1, 0.36, 1)"
                            }

                        );

                        entranceAnimations.push(animation);

                    }
                );

            });

        });

    }

    // ====================================
    // RESPONSIVE WORKSPACE
    // ====================================

    function resize() {

        if (!bus.clientWidth) return;

        stopAnimation();

        maxScroll = Math.max(
            0,
            bus.scrollWidth - bus.clientWidth
        );

        current = clamp(
            bus.scrollLeft,
            0,
            maxScroll
        );

        target = current;

        bus.scrollLeft = current;

        bus.scrollTop = 0;

        updateInterface();

    }

    bus.addEventListener(
        "scroll",
        updateInterface,
        {
            passive: true,
            signal
        }
    );

    const resizeObserver = new ResizeObserver(
        resize
    );

    resizeObserver.observe(bus);

    // ====================================
    // YEAR AND VIEW CHANGES
    // ====================================

    const yearObserver = new MutationObserver(() => {

        const nextYear =
            explorer.dataset.activeYear ?? "all";

        const nextView =
            explorer.dataset.activeView ?? "circuit";

        const yearChanged =
            nextYear !== previousYear;

        const viewChanged =
            nextView !== previousView;

        const direction =
            Number(nextYear) < Number(previousYear)
                ? -1
                : 1;

        previousYear = nextYear;
        previousView = nextView;

        if (!yearChanged && !viewChanged) return;

        stopAnimation();

        cancelEntrance();

        if (nextView !== "circuit") return;

        if (yearChanged) {

            bus.scrollLeft = 0;

            current = 0;
            target = 0;

        }

        resize();

        animateEntrance(direction);

    });

    yearObserver.observe(explorer, {

        attributes: true,

        attributeFilter: [
            "data-active-year",
            "data-active-view"
        ]

    });

    // Honour changes to the system motion preference immediately.
    motion.addEventListener("change", event => {
        if (event.matches) {
            const destination = target;
            stopAnimation();
            cancelEntrance();
            moveTo(destination);
        }
    }, { signal });

    // ====================================
    // INITIALIZATION
    // ====================================

    resize();

    animateEntrance();

    function destroy() {

        stopAnimation();

        cancelEntrance();

        resizeObserver.disconnect();

        yearObserver.disconnect();

        controller.abort();

        delete bus.dataset.dragging;

    }

    return {
        moveTo,
        destroy
    };

}