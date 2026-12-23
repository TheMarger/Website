interface PreviewCourse {
    code: string;
    title: string;
    description?: string;
    semester?: string;
    term?: string;
    status?: string;
}

// ========================================
// PREVIEW CONFIGURATION
// ========================================

const PREVIEW_GAP = 72;
const EDGE_PADDING = 18;
const HOVER_DELAY = 140;
const HIDE_DELAY = 100;

function clamp(
    value: number,
    min: number,
    max: number
) {
    return Math.max(min, Math.min(max, value));
}

// ========================================
// PREVIEW INITIALIZATION
// ========================================

export function mountAcademicPreview(
    viewport: HTMLElement
) {

    const preview = viewport.querySelector<HTMLElement>(
        "[data-academic-preview]"
    );

    const board = viewport.querySelector<SVGSVGElement>(
        ".academic-board"
    );

    const explorer = viewport.closest<HTMLElement>(
        "[data-academic-explorer]"
    );

    if (!preview || !board || !explorer) return;

    const panel = preview;
    const workspace = explorer;

        // Electrical connection elements

    const connection = viewport.querySelector<SVGSVGElement>(
        "[data-preview-connection]"
    );

    const wires = viewport.querySelectorAll<SVGPathElement>(
        "[data-preview-wire]"
    );

    const sourceTerminals =
        viewport.querySelectorAll<SVGCircleElement>(
            "[data-preview-source]"
        );

    const destination =
        viewport.querySelector<SVGCircleElement>(
            "[data-preview-destination]"
        );

    // Cache preview elements

    const code = panel.querySelector<HTMLElement>(
        "[data-preview-code]"
    );

    const title = panel.querySelector<HTMLElement>(
        "[data-preview-title]"
    );

    const description = panel.querySelector<HTMLElement>(
        "[data-preview-description]"
    );

    const semester = panel.querySelector<HTMLElement>(
        "[data-preview-semester]"
    );

    const status = panel.querySelector<HTMLElement>(
        "[data-preview-status]"
    );

    let activeNode: Element | null = null;

    let showTimer = 0;
    let hideTimer = 0;

    const courseCache = new Map<string, PreviewCourse>();

    // ========================================
    // COURSE INFORMATION
    // ========================================

    function getCourse(node: Element) {

        const courseCode = node.getAttribute(
            "data-course-node"
        );

        if (!courseCode) return;

        const cached = courseCache.get(courseCode);

        if (cached) return cached;

        const raw = node.getAttribute(
            "data-course-info"
        );

        if (!raw) return;

        try {

            const course: PreviewCourse =
                JSON.parse(raw);

            courseCache.set(courseCode, course);

            return course;

        } catch {

            return;

        }

    }

    function updateContent(
        course: PreviewCourse,
        year: string
    ) {

        if (code) {
            code.textContent = course.code;
        }

        if (title) {
            title.textContent = course.title;
        }

        if (description) {

            description.textContent =
                course.description ?? "";

            description.hidden =
                !course.description;

        }

        if (semester) {

            const term =
                course.semester ?? course.term;

            semester.textContent = term
                ? `Year ${year} · ${term}`
                : `Year ${year}`;

        }

        const statusLabels: Record<string, string> = {
            current: "Current",
            previous: "Completed",
            completed: "Completed",
            planned: "Planned",
            future: "Planned"
        };

        const courseStatus =
            course.status ?? "planned";

        if (status) {

            status.textContent =
                statusLabels[courseStatus] ??
                courseStatus;

        }

        panel.dataset.status = courseStatus;

    }

    // ========================================
    // ELECTRICAL CONNECTION GEOMETRY
    // ========================================

    function drawConnection(
        nodeRect: DOMRect,
        viewportRect: DOMRect,
        previewX: number,
        previewY: number,
        previewWidth: number,
        previewHeight: number,
        placeRight: boolean
    ) {

        if (!connection) return;

        const direction = placeRight ? 1 : -1;

        // Course connection point

        const startX = placeRight
            ? nodeRect.right - viewportRect.left
            : nodeRect.left - viewportRect.left;

        const startY =
            nodeRect.top -
            viewportRect.top +
            nodeRect.height / 2;

        // Glass panel connection point

        const endX = placeRight
            ? previewX
            : previewX + previewWidth;

        const endY = clamp(
            startY - 20,
            previewY + 36,
            previewY + previewHeight - 36
        );

        const horizontalDistance =
            (endX - startX) * direction;

        // Avoid drawing backwards when space is limited.

        if (horizontalDistance < 20) {

            connection.dataset.visible = "false";

            return;

        }

        // Calculate a 45-degree PCB bend.

        const verticalDistance = endY - startY;

        const bendSize = Math.min(
            Math.abs(verticalDistance),
            horizontalDistance * 0.45
        );

        const firstBendX =
            startX +
            direction *
            (horizontalDistance - bendSize) / 2;

        const secondBendX =
            firstBendX + direction * bendSize;

        const secondBendY =
            startY +
            Math.sign(verticalDistance) * bendSize;

        const path = `
            M ${startX} ${startY}
            H ${firstBendX}
            L ${secondBendX} ${secondBendY}
            V ${endY}
            H ${endX}
        `;

        // Update all three wire layers.

        wires.forEach(wire => {

            wire.setAttribute("d", path);

        });

        // Position the source terminal.

        sourceTerminals.forEach(terminal => {

            terminal.setAttribute("cx", String(startX));
            terminal.setAttribute("cy", String(startY));

        });

        // Position the destination terminal.

        if (destination) {

            destination.setAttribute("cx", String(endX));
            destination.setAttribute("cy", String(endY));

        }

        connection.dataset.visible = "true";

    }

    // ========================================
    // DYNAMIC POSITIONING
    // ========================================

    function positionPreview(node: Element) {

        const viewportRect =
            viewport.getBoundingClientRect();

        const nodeRect =
            node.getBoundingClientRect();

        const previewWidth = panel.offsetWidth;
        const previewHeight = panel.offsetHeight;

        const nodeLeft =
            nodeRect.left - viewportRect.left;

        const nodeRight =
            nodeRect.right - viewportRect.left;

        const nodeCenterY =
            nodeRect.top -
            viewportRect.top +
            nodeRect.height / 2;

        const spaceRight =
            viewportRect.width - nodeRight;

        const spaceLeft = nodeLeft;

        // Prefer the right side.

        const placeRight =
            spaceRight >=
                previewWidth + PREVIEW_GAP + EDGE_PADDING ||
            spaceRight >= spaceLeft;

        let x = placeRight
            ? nodeRight + PREVIEW_GAP
            : nodeLeft - previewWidth - PREVIEW_GAP;

        let y = nodeCenterY - previewHeight / 2;

        // Keep the preview inside the workspace.

        x = clamp(
            x,
            EDGE_PADDING,
            viewportRect.width -
                previewWidth -
                EDGE_PADDING
        );

        y = clamp(
            y,
            EDGE_PADDING,
            viewportRect.height -
                previewHeight -
                EDGE_PADDING
        );

        panel.style.left = `${x}px`;
        panel.style.top = `${y}px`;

        panel.dataset.side = placeRight
            ? "right"
            : "left";

            drawConnection(
                nodeRect,
                viewportRect,
                x,
                y,
                previewWidth,
                previewHeight,
                placeRight
            );

    }

    // ========================================
    // PREVIEW VISIBILITY
    // ========================================

    function showPreview(node: Element) {

        if (viewport.dataset.dragging === "true") {
            return;
        }

        const course = getCourse(node);

        if (!course) return;

        const year =
            node.getAttribute("data-course-year");

        if (!year) return;

        const activeYear =
            workspace.dataset.activeYear ?? "all";

        // Ignore dimmed academic years.

        if (
            activeYear !== "all" &&
            activeYear !== year
        ) {
            hidePreview();
            return;
        }

        if (activeNode && activeNode !== node) {

            activeNode.removeAttribute(
                "data-preview-active"
            );

        }

        activeNode = node;

        node.setAttribute(
            "data-preview-active",
            "true"
        );

        updateContent(course, year);

        positionPreview(node);

        // Restart the electrical animation when
        // moving directly between different courses.

        connection?.getAnimations({
            subtree: true
        }).forEach(animation => {

            if (animation instanceof CSSAnimation) {
                animation.currentTime = 0;
            }

        });

        panel.dataset.visible = "true";

        panel.setAttribute(
            "aria-hidden",
            "false"
        );

    }

    function hidePreview() {

        window.clearTimeout(showTimer);
        window.clearTimeout(hideTimer);

        showTimer = 0;
        hideTimer = 0;

        if (activeNode) {

            activeNode.removeAttribute(
                "data-preview-active"
            );

        }

        activeNode = null;

        panel.dataset.visible = "false";

        panel.setAttribute(
            "aria-hidden",
            "true"
        );

        if (connection) {
            connection.dataset.visible = "false";
        }

    }

    // ========================================
    // HOVER DETECTION
    // ========================================

    board.addEventListener("pointerover", event => {

        if (event.pointerType === "touch") return;

        if (viewport.dataset.dragging === "true") {
            return;
        }

        if (!(event.target instanceof Element)) {
            return;
        }

        const node = event.target.closest(
            "[data-course-node]"
        );

        if (!node) return;

        if (
            event.relatedTarget instanceof Node &&
            node.contains(event.relatedTarget)
        ) return;

        window.clearTimeout(hideTimer);
        window.clearTimeout(showTimer);

        if (node === activeNode) return;

        showTimer = window.setTimeout(() => {

            showPreview(node);

        }, HOVER_DELAY);

    });

    board.addEventListener("pointerout", event => {

        if (!(event.target instanceof Element)) {
            return;
        }

        const node = event.target.closest(
            "[data-course-node]"
        );

        if (!node) return;

        if (
            event.relatedTarget instanceof Node &&
            node.contains(event.relatedTarget)
        ) return;

        window.clearTimeout(showTimer);
        window.clearTimeout(hideTimer);

        hideTimer = window.setTimeout(
            hidePreview,
            HIDE_DELAY
        );

    });

    // ========================================
    // CAMERA INTERACTION
    // ========================================

    viewport.addEventListener(
        "pointerdown",
        hidePreview,
        { capture: true }
    );

    viewport.addEventListener(
        "wheel",
        hidePreview,
        { passive: true }
    );

    board.addEventListener(
        "pointerleave",
        hidePreview
    );

    window.addEventListener(
        "resize",
        hidePreview
    );

    // Hide when changing years or views.

    const observer = new MutationObserver(
        hidePreview
    );

    observer.observe(workspace, {
        attributes: true,
        attributeFilter: [
            "data-active-year",
            "data-active-view"
        ]
    });

    // Hide during animated camera movement.

    const cameraObserver = new MutationObserver(() => {

        if (activeNode || showTimer) {
            hidePreview();
            showTimer = 0;
        }

    });

    cameraObserver.observe(board, {
        attributes: true,
        attributeFilter: ["viewBox"]
    });

}