interface Point {
    x: number;
    y: number;
}

interface Camera extends Point {
    span: number;
}

interface CameraController {
    focusYear: (year: string, immediate?: boolean) => void;
    fitBoard: () => void;
    destroy: () => void;
}

// ========================================
// CAMERA CONFIGURATION
// ========================================

const MIN_SPAN = 1 / 8;
const MAX_SPAN = 1;

const SMOOTHING_MS = 85;

const ZOOM_SENSITIVITY = 0.0018;
const ZOOM_STEP = 1.3;

const KEYBOARD_PAN = 100;

const GLIDE_DURATION = 100;
const MAX_GLIDE = 140;

const mountedCameras = new WeakMap<
    HTMLElement,
    CameraController
>();

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

function isSettled(current: Camera, target: Camera) {
    return (
        Math.abs(target.x - current.x) < 0.2 &&
        Math.abs(target.y - current.y) < 0.2 &&
        Math.abs(target.span - current.span) < 0.0001
    );
}

// ========================================
// CAMERA INITIALIZATION
// ========================================

export function mountAcademicCamera(
    viewport: HTMLElement
): CameraController | undefined {

    const existing = mountedCameras.get(viewport);

    if (existing) return existing;

    const element = viewport.querySelector<SVGSVGElement>(
        ".academic-board"
    );

    if (!element) return;

    const board: SVGSVGElement = element;

    const originalViewBox = board.getAttribute("viewBox");

    const {
        x,
        y,
        width: boardWidth,
        height: boardHeight
    } = board.viewBox.baseVal;

    if (boardWidth <= 0 || boardHeight <= 0) return;

    const centerX = x + boardWidth / 2;
    const centerY = y + boardHeight / 2;

    const initialCamera: Camera = {
        x: centerX,
        y: centerY,
        span: MAX_SPAN
    };

    const indicator = viewport.querySelector<HTMLElement>(
        "[data-camera-scale]"
    );

    const motion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const events = new AbortController();
    const { signal } = events;

    // Cache year geometry.

    const yearExtents = new Map<string, number>();

    board.querySelectorAll<SVGGElement>(
        ".academic-ring[data-year][data-focus-extent]"
    ).forEach(ring => {

        const year = ring.dataset.year;
        const extent = Number(ring.dataset.focusExtent);

        if (year && Number.isFinite(extent) && extent > 0) {
            yearExtents.set(year, extent);
        }

    });

    // Workspace state

    let width = 0;
    let height = 0;
    let fitScale = 1;

    let visible = false;
    let destroyed = false;

    let pendingYear: string | null = null;

    // Camera state

    let current: Camera = { ...initialCamera };
    let target: Camera = { ...initialCamera };

    let frameId: number | null = null;
    let lastFrame = 0;

    // Rendering cache

    let lastViewBox = "";
    let lastDetail = "";
    let lastZoom = "";
    let lastLabel = "";

    // Pointer state

    const pointers = new Map<number, Point>();

    let gestureRect: DOMRectReadOnly | null = null;

    let velocity: Point = { x: 0, y: 0 };
    let lastMove = 0;

    // ========================================
    // CAMERA GEOMETRY
    // ========================================

    function constrain(camera: Camera): Camera {

        const span = clamp(
            camera.span,
            MIN_SPAN,
            MAX_SPAN
        );

        const units = span / fitScale;

        const maxX = Math.max(
            0,
            (boardWidth - width * units) / 2
        );

        const maxY = Math.max(
            0,
            (boardHeight - height * units) / 2
        );

        return {
            span,

            x: clamp(
                camera.x,
                centerX - maxX,
                centerX + maxX
            ),

            y: clamp(
                camera.y,
                centerY - maxY,
                centerY + maxY
            )
        };

    }

    function zoomAt(
        destination: Point,
        nextSpan: number,
        rect: DOMRectReadOnly,
        source: Point = destination
    ): Camera {

        const span = clamp(
            nextSpan,
            MIN_SPAN,
            MAX_SPAN
        );

        const oldUnits = current.span / fitScale;
        const newUnits = span / fitScale;

        const cx = rect.left + width / 2;
        const cy = rect.top + height / 2;

        return {
            span,

            x:
                current.x +
                (source.x - cx) * oldUnits -
                (destination.x - cx) * newUnits,

            y:
                current.y +
                (source.y - cy) * oldUnits -
                (destination.y - cy) * newUnits
        };

    }

    // ========================================
    // RENDERING
    // ========================================

    function render() {

        if (!visible || destroyed) return;

        const units = current.span / fitScale;

        const visibleWidth = width * units;
        const visibleHeight = height * units;

        const viewBox = [
            current.x - visibleWidth / 2,
            current.y - visibleHeight / 2,
            visibleWidth,
            visibleHeight
        ].join(" ");

        // Only update the SVG when the camera changes.

        if (viewBox !== lastViewBox) {

            board.setAttribute("viewBox", viewBox);

            lastViewBox = viewBox;

        }

        const zoom = 1 / current.span;

        const zoomValue = String(
            Math.round(zoom * 1000) / 1000
        );

        const pixelsPerUnit = fitScale / current.span;

        // Semantic zoom levels

        const detail =
            pixelsPerUnit >= 0.78
                ? "full"
                : pixelsPerUnit >= 0.42
                    ? "compact"
                    : "overview";

        if (zoomValue !== lastZoom) {

            viewport.dataset.cameraZoom = zoomValue;

            lastZoom = zoomValue;

        }

        if (detail !== lastDetail) {

            viewport.dataset.cameraDetail = detail;

            lastDetail = detail;

        }

        const label = `${Math.round(zoom * 100)}%`;

        if (indicator && label !== lastLabel) {

            indicator.textContent = label;

            lastLabel = label;

        }

    }

    // ========================================
    // ANIMATION ENGINE
    // ========================================

    function cancelFrame() {

        if (frameId !== null) {

            cancelAnimationFrame(frameId);

            frameId = null;

        }

    }

    function animate(time: number) {

        frameId = null;

        if (!visible || destroyed) return;

        const elapsed = clamp(
            time - lastFrame,
            1,
            64
        );

        lastFrame = time;

        const smoothing = motion.matches
            ? 1
            : 1 - Math.exp(-elapsed / SMOOTHING_MS);

        current.x +=
            (target.x - current.x) * smoothing;

        current.y +=
            (target.y - current.y) * smoothing;

        current.span +=
            (target.span - current.span) * smoothing;

        const settled = isSettled(current, target);

        if (settled) {
            current = { ...target };
        }

        render();

        // Stop requesting frames once the camera settles.

        if (!settled) {
            frameId = requestAnimationFrame(animate);
        }

    }

    function requestFrame() {

        if (
            !visible ||
            destroyed ||
            frameId !== null
        ) return;

        lastFrame = performance.now();

        frameId = requestAnimationFrame(animate);

    }

    // Direct camera movement

    function jumpTo(
        camera: Camera,
        immediate = false
    ) {

        if (destroyed) return;

        target = constrain(camera);
        current = { ...target };

        if (immediate) {

            cancelFrame();
            render();

        } else {

            requestFrame();

        }

    }

    // Smooth camera movement

    function moveTo(camera: Camera) {

        if (destroyed) return;

        if (!visible || motion.matches) {

            jumpTo(camera, !visible);

            return;

        }

        target = constrain(camera);

        requestFrame();

    }

    // ========================================
    // GESTURE MANAGEMENT
    // ========================================

    function resetVelocity() {

        velocity = { x: 0, y: 0 };

        lastMove = performance.now();

    }

    function cancelGesture() {

        const activeIds = [...pointers.keys()];

        pointers.clear();

        gestureRect = null;

        delete viewport.dataset.dragging;

        resetVelocity();

        activeIds.forEach(id => {

            if (board.hasPointerCapture(id)) {
                board.releasePointerCapture(id);
            }

        });

    }

    // ========================================
    // RESPONSIVE WORKSPACE
    // ========================================

    function resize(
        rect = board.getBoundingClientRect()
    ) {

        if (destroyed) return;

        // The circuit is hidden in Atlas view.

        if (rect.width <= 0 || rect.height <= 0) {

            if (visible) {

                visible = false;

                cancelFrame();
                cancelGesture();

                current = { ...target };

            }

            return;

        }

        const changed =
            !visible ||
            width !== rect.width ||
            height !== rect.height;

        visible = true;

        if (pointers.size > 0) {
            gestureRect = rect;
        }

        if (!changed) return;

        width = rect.width;
        height = rect.height;

        fitScale = Math.min(
            width / boardWidth,
            height / boardHeight
        );

        current = constrain(current);
        target = constrain(target);

        if (pendingYear !== null) {

            const year = pendingYear;

            pendingYear = null;

            focusYear(year, true);

            return;

        }

        render();

        if (!isSettled(current, target)) {
            requestFrame();
        }

    }

    // ========================================
    // SCROLL-WHEEL ZOOM
    // ========================================

    board.addEventListener("wheel", event => {

        event.preventDefault();

        if (pointers.size > 0) return;

        const rect = board.getBoundingClientRect();

        resize(rect);

        if (!visible) return;

        const multiplier =
            event.deltaMode === 1
                ? 16
                : event.deltaMode === 2
                    ? height
                    : 1;

        const delta = clamp(
            event.deltaY * multiplier,
            -500,
            500
        );

        const nextSpan = clamp(
            target.span *
                Math.exp(delta * ZOOM_SENSITIVITY),
            MIN_SPAN,
            MAX_SPAN
        );

        if (nextSpan === target.span) return;

        moveTo(
            zoomAt(
                {
                    x: event.clientX,
                    y: event.clientY
                },
                nextSpan,
                rect
            )
        );

    }, {
        passive: false,
        signal
    });

    // ========================================
    // PINCH GEOMETRY
    // ========================================

    function getPinch() {

        if (pointers.size !== 2) return;

        const [first, second] = pointers.values();

        if (!first || !second) return;

        return {

            center: {
                x: (first.x + second.x) / 2,
                y: (first.y + second.y) / 2
            },

            distance: Math.hypot(
                second.x - first.x,
                second.y - first.y
            )

        };

    }

    // ========================================
    // POINTER DOWN
    // ========================================

    board.addEventListener("pointerdown", event => {

        if (
            event.pointerType !== "touch" &&
            event.button !== 0
        ) return;

        if (pointers.size >= 2) return;

        // Keep interactive course elements clickable.

        if (
            event.target instanceof Element &&
            event.target.closest(
                "a, button, input, select, textarea, [contenteditable], [data-no-pan]"
            )
        ) return;

        const rect = board.getBoundingClientRect();

        resize(rect);

        if (!visible) return;

        // Stop any existing camera movement.

        cancelFrame();

        target = { ...current };

        board.focus({
            preventScroll: true
        });

        board.setPointerCapture(event.pointerId);

        pointers.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY
        });

        gestureRect = rect;

        viewport.dataset.dragging = "true";

        resetVelocity();

        requestFrame();

    }, { signal });

    // ========================================
    // POINTER MOVEMENT
    // ========================================

    board.addEventListener("pointermove", event => {

        const previousPoint = pointers.get(
            event.pointerId
        );

        if (!previousPoint || !visible) return;

        const before = getPinch();

        const nextPoint = {
            x: event.clientX,
            y: event.clientY
        };

        pointers.set(event.pointerId, nextPoint);

        const now = performance.now();

        const elapsed = Math.max(
            8,
            now - lastMove
        );

        // Two-pointer pinch zoom

        if (pointers.size === 2) {

            const after = getPinch();

            if (before && after && gestureRect) {

                const ratio =
                    after.distance /
                    Math.max(before.distance, 1);

                jumpTo(
                    zoomAt(
                        after.center,
                        current.span / Math.max(ratio, 0.01),
                        gestureRect,
                        before.center
                    )
                );

            }

            velocity = { x: 0, y: 0 };

        } else {

            // Single-pointer panning

            const units = current.span / fitScale;

            const previousX = current.x;
            const previousY = current.y;

            jumpTo({
                ...current,

                x:
                    current.x +
                    (previousPoint.x - nextPoint.x) * units,

                y:
                    current.y +
                    (previousPoint.y - nextPoint.y) * units
            });

            // Calculate smoothed drag velocity.

            velocity.x =
                velocity.x * 0.35 +
                ((current.x - previousX) / elapsed) * 0.65;

            velocity.y =
                velocity.y * 0.35 +
                ((current.y - previousY) / elapsed) * 0.65;

        }

        lastMove = now;

    }, { signal });

    // ========================================
    // POINTER RELEASE AND MOMENTUM
    // ========================================

    function finishDrag(event: PointerEvent) {

        if (!pointers.delete(event.pointerId)) return;

        if (pointers.size > 0) {

            resetVelocity();

            return;

        }

        gestureRect = null;

        delete viewport.dataset.dragging;

        const recentMovement =
            performance.now() - lastMove < 80;

        if (
            event.type === "pointerup" &&
            recentMovement &&
            !motion.matches
        ) {

            const glideLimit =
                MAX_GLIDE * current.span / fitScale;

            moveTo({
                ...current,

                x:
                    current.x +
                    clamp(
                        velocity.x * GLIDE_DURATION,
                        -glideLimit,
                        glideLimit
                    ),

                y:
                    current.y +
                    clamp(
                        velocity.y * GLIDE_DURATION,
                        -glideLimit,
                        glideLimit
                    )
            });

        }

        resetVelocity();

    }

    board.addEventListener(
        "pointerup",
        finishDrag,
        { signal }
    );

    board.addEventListener(
        "pointercancel",
        finishDrag,
        { signal }
    );

    board.addEventListener(
        "lostpointercapture",
        finishDrag,
        { signal }
    );

    window.addEventListener(
        "blur",
        cancelGesture,
        { signal }
    );

    // ========================================
    // CAMERA COMMANDS
    // ========================================

    function zoomFromCenter(factor: number) {

        const rect = board.getBoundingClientRect();

        resize(rect);

        if (!visible) return;

        const nextSpan = clamp(
            target.span * factor,
            MIN_SPAN,
            MAX_SPAN
        );

        if (nextSpan === target.span) return;

        moveTo(
            zoomAt(
                {
                    x: rect.left + width / 2,
                    y: rect.top + height / 2
                },
                nextSpan,
                rect
            )
        );

    }

    function fitBoard() {

        pendingYear = null;

        moveTo(initialCamera);

    }

    // Focus the camera on a selected academic year.

    function focusYear(
        year: string,
        immediate = false
    ) {

        if (destroyed) return;

        const extent =
            year === "all"
                ? undefined
                : yearExtents.get(year);

        if (
            year !== "all" &&
            extent === undefined
        ) return;

        if (!width || !height) {

            pendingYear = year;

            return;

        }

        pendingYear = null;

        const camera: Camera = {
            x: centerX,
            y: centerY,

            span:
                extent === undefined
                    ? MAX_SPAN
                    : (extent * 2 * fitScale) /
                        Math.min(width, height)
        };

        if (immediate) {

            jumpTo(camera, true);

        } else {

            moveTo(camera);

        }

    }

    // ========================================
    // CAMERA BUTTONS
    // ========================================

    viewport.querySelectorAll<HTMLButtonElement>(
        "[data-camera-action]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            switch (button.dataset.cameraAction) {

                case "in":
                    zoomFromCenter(1 / ZOOM_STEP);
                    break;

                case "out":
                    zoomFromCenter(ZOOM_STEP);
                    break;

                case "fit":
                    fitBoard();
                    break;

            }

        }, { signal });

    });

    // ========================================
    // KEYBOARD NAVIGATION
    // ========================================

    board.addEventListener("keydown", event => {

        if (
            event.target !== board ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            !visible ||
            pointers.size > 0
        ) return;

        const step =
            KEYBOARD_PAN * target.span / fitScale;

        switch (event.key) {

            case "ArrowLeft":

                moveTo({
                    ...target,
                    x: target.x - step
                });

                break;

            case "ArrowRight":

                moveTo({
                    ...target,
                    x: target.x + step
                });

                break;

            case "ArrowUp":

                moveTo({
                    ...target,
                    y: target.y - step
                });

                break;

            case "ArrowDown":

                moveTo({
                    ...target,
                    y: target.y + step
                });

                break;

            case "+":
            case "=":

                zoomFromCenter(1 / ZOOM_STEP);

                break;

            case "-":

                zoomFromCenter(ZOOM_STEP);

                break;

            case "0":

                fitBoard();

                break;

            default:

                return;

        }

        event.preventDefault();

    }, { signal });

    // ========================================
    // INITIALIZATION AND CLEANUP
    // ========================================

    const observer = new ResizeObserver(() => resize());

    observer.observe(board);

    function destroy() {

        if (destroyed) return;

        destroyed = true;

        cancelFrame();
        cancelGesture();

        observer.disconnect();

        events.abort();

        if (originalViewBox !== null) {

            board.setAttribute(
                "viewBox",
                originalViewBox
            );

        } else {

            board.removeAttribute("viewBox");

        }

        delete viewport.dataset.cameraZoom;
        delete viewport.dataset.cameraDetail;

        if (indicator) {
            indicator.textContent = "100%";
        }

        mountedCameras.delete(viewport);

    }

    const controller: CameraController = {
        focusYear,
        fitBoard,
        destroy
    };

    mountedCameras.set(viewport, controller);

    resize();

    return controller;

}