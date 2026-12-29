import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

export function mountResumeViewer(root: HTMLElement) {

    const source = root.dataset.pdf;
    const viewport = root.querySelector<HTMLElement>("[data-resume-viewport]");
    const paper = root.querySelector<HTMLElement>("[data-resume-paper]");
    const status = root.querySelector<HTMLElement>("[data-resume-status]");
    const toolbar = root.querySelector<HTMLElement>("[data-reader-controls]");
    const zoomLabel = root.querySelector<HTMLElement>("[data-zoom-value]");
    const pagination = root.querySelector<HTMLElement>("[data-pagination]");
    const pageLabel = root.querySelector<HTMLElement>("[data-page-count]");

    const zoomButtons = root.querySelectorAll<HTMLButtonElement>("[data-zoom-step]");
    const pageButtons = root.querySelectorAll<HTMLButtonElement>("[data-page-step]");
    const reader = root.querySelector<HTMLElement>(".resume-reader");
    const expandButton = root.querySelector<HTMLButtonElement>("[data-expand]");
    const fitButton = root.querySelector<HTMLButtonElement>("[data-fit]");

    if (!source || !viewport || !paper || !status || !toolbar ||
        !zoomLabel || !pagination || !pageLabel || !fitButton) return;

    let pdf: PDFDocumentProxy | null = null;
    let pageNumber = 1;
    let zoom = 1;
    let revision = 0;
    let task: RenderTask | null = null;
    let frame = 0;
    let lastWidth = 0;

    const updateControls = () => {
        zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
        zoomButtons.forEach(button => {
            const direction = Number(button.dataset.zoomStep);
            button.disabled = direction > 0 ? zoom >= 2 : zoom <= 0.5;
        });

        if (pdf) {
            pagination.hidden = pdf.numPages <= 1;
            pageLabel.textContent = `${pageNumber} / ${pdf.numPages}`;

            pageButtons.forEach(button => {
                const direction = Number(button.dataset.pageStep);
                button.disabled = direction > 0
                    ? pageNumber >= pdf!.numPages
                    : pageNumber <= 1;
            });
        }
    };

    const render = async (current: number) => {
        const documentPdf = pdf;
        if (!documentPdf) return;

        const requestedPage = pageNumber;
        const requestedZoom = zoom;

        try {
            const page = await documentPdf.getPage(requestedPage);
            if (current !== revision) return;

            const style = getComputedStyle(viewport);
            const available = viewport.clientWidth
                - parseFloat(style.paddingLeft)
                - parseFloat(style.paddingRight);

            const natural = page.getViewport({ scale: 1 });
            const limit = document.fullscreenElement === reader ? 950 : 720;
            const width = Math.min(Math.max(available, 1), limit) * requestedZoom;
            const view = page.getViewport({ scale: width / natural.width });

            const density = Math.min(
                window.devicePixelRatio || 1,
                2,
                Math.sqrt(8_000_000 / (view.width * view.height))
            );

            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(view.width * density);
            canvas.height = Math.ceil(view.height * density);
            canvas.style.width = `${view.width}px`;
            canvas.style.height = `${view.height}px`;
            canvas.setAttribute("role", "img");
            canvas.setAttribute("aria-label", `Résumé page ${requestedPage} of ${documentPdf.numPages}`);

            const activeTask = page.render({
                canvas,
                viewport: view,
                transform: [density, 0, 0, density, 0, 0]
            });

            task = activeTask;
            await activeTask.promise;

            if (current !== revision) return;

            task = null;
            paper.replaceChildren(canvas);
            status.hidden = true;
            toolbar.hidden = false;
            updateControls();

        } catch (error) {
            if (current !== revision) return;

            task = null;
            paper.replaceChildren();
            status.hidden = false;
            status.textContent = "The preview could not be displayed. Open or download the PDF above.";
            console.error("Résumé preview:", error);
        } finally {
            if (current === revision) {
                viewport.removeAttribute("aria-busy");
            }
        }
    };

    const scheduleRender = () => {
        if (!pdf) return;

        // Invalidate stale work immediately, even while a frame is queued.
        revision++;
        task?.cancel();
        task = null;
        viewport.setAttribute("aria-busy", "true");

        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            void render(revision);
        });
    };

    zoomButtons.forEach(button => {
        button.addEventListener("click", () => {
            zoom = Math.min(2, Math.max(0.5,
                Math.round((zoom + Number(button.dataset.zoomStep) * 0.1) * 10) / 10
            ));
            updateControls();
            scheduleRender();
        });
    });

    pageButtons.forEach(button => {
        button.addEventListener("click", () => {
            if (!pdf) return;
            pageNumber = Math.min(pdf.numPages, Math.max(1,
                pageNumber + Number(button.dataset.pageStep)
            ));
            updateControls();
            scheduleRender();
        });
    });

    fitButton.addEventListener("click", () => {
        zoom = 1;
        viewport.scrollLeft = 0;
        updateControls();
        scheduleRender();
    });

    if (reader && expandButton && document.fullscreenEnabled) {
        expandButton.hidden = false;

        expandButton.addEventListener("click", async () => {
            try {
                if (document.fullscreenElement === reader) {
                    await document.exitFullscreen();
                } else {
                    await reader.requestFullscreen();
                }
            } catch (error) {
                console.warn("Fullscreen unavailable:", error);
            }
        });

        document.addEventListener("fullscreenchange", () => {
            expandButton.textContent = document.fullscreenElement === reader
                ? "Exit full screen"
                : "Expand";
            scheduleRender();
        });
    }

    const observer = new ResizeObserver(() => {
        if (viewport.clientWidth === lastWidth) return;
        lastWidth = viewport.clientWidth;
        scheduleRender();
    });

    observer.observe(viewport);

    viewport.setAttribute("aria-busy", "true");

    getDocument({ url: source, useWasm: false }).promise
        .then(document => {
            pdf = document;
            updateControls();
            scheduleRender();
        })
        .catch(error => {
            viewport.removeAttribute("aria-busy");
            status.textContent = "Unable to load the résumé. Open or download the PDF above.";
            console.error("Résumé PDF:", error);
        });

}
