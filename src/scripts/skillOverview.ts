/* ========================================
   SKILL OVERVIEW CONTROLLER
   ======================================== */

export function mountSkillOverview(
    explorer: HTMLElement
): void {

    if (explorer.dataset.overviewInitialized === "true") {
        return;
    }

    explorer.dataset.overviewInitialized = "true";


    /* ========================================
       CONFIGURATION
       ======================================== */

    const motion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const OPEN_DURATION = 480;
    const CLOSE_DURATION = 320;

    const OPEN_EASING =
        "cubic-bezier(0.22, 1, 0.36, 1)";

    const CLOSE_EASING =
        "cubic-bezier(0.4, 0, 0.2, 1)";


    /* ========================================
       STATE
       ======================================== */

    let activeDialog: HTMLDialogElement | null = null;

    let activeCard: HTMLElement | null = null;

    let activeTrigger: HTMLButtonElement | null = null;

    let panelAnimation: Animation | null = null;

    let contentAnimation: Animation | null = null;

    let closing = false;


    /* ========================================
       DIALOG LOOKUP
       ======================================== */

    const dialogs = new Map<
        string,
        HTMLDialogElement
    >();

    explorer.querySelectorAll<HTMLDialogElement>(
        "[data-skill-dialog]"
    ).forEach(dialog => {

        const id = dialog.dataset.skillDialog;

        if (id) {
            dialogs.set(id, dialog);
        }

    });


    /* ========================================
       ANIMATION HELPERS
       ======================================== */

    function cancelAnimations(): void {

        // Detach handlers before cancelling; intentional interruptions must
        // not recursively finish a close or dismiss a newly opened dialog.
        if (panelAnimation) {
            panelAnimation.onfinish = null;
            panelAnimation.oncancel = null;
            panelAnimation.cancel();
        }
        contentAnimation?.cancel();

        panelAnimation = null;
        contentAnimation = null;

    }


    /* Calculate transformation from panel to card */

    function getCardTransform(
        cardRect: DOMRect,
        panelRect: DOMRect
    ): string {

        const cardCenterX =
            cardRect.left + cardRect.width / 2;

        const cardCenterY =
            cardRect.top + cardRect.height / 2;

        const panelCenterX =
            panelRect.left + panelRect.width / 2;

        const panelCenterY =
            panelRect.top + panelRect.height / 2;

        const translateX =
            cardCenterX - panelCenterX;

        const translateY =
            cardCenterY - panelCenterY;

        const scaleX =
            cardRect.width / panelRect.width;

        const scaleY =
            cardRect.height / panelRect.height;

        return `
            translate3d(
                ${translateX}px,
                ${translateY}px,
                0
            )
            scale(${scaleX}, ${scaleY})
        `;

    }


    /* ========================================
       OPEN OVERVIEW
       ======================================== */

    function openOverview(
        card: HTMLElement,
        trigger: HTMLButtonElement,
        dialog: HTMLDialogElement
    ): void {

        if (activeDialog || closing || dialog.open) {
            return;
        }

        const panel = dialog.querySelector<HTMLElement>(
            "[data-overview-panel]"
        );

        const content = dialog.querySelector<HTMLElement>(
            ".overview-content"
        );

        const scrollContainer =
            dialog.querySelector<HTMLElement>(
                "[data-overview-scroll]"
            );

        if (!panel || !content) {
            return;
        }


        /* Record original card position */

        const cardRect = card.getBoundingClientRect();


        /* Store active elements */

        activeDialog = dialog;
        activeCard = card;
        activeTrigger = trigger;

        trigger.setAttribute(
            "aria-expanded",
            "true"
        );


        /* Prepare dialog */

        dialog.dataset.state = "open";

        document.documentElement.classList.add(
            "skill-overview-open"
        );

        dialog.showModal();

        if (scrollContainer) {
            scrollContainer.scrollTop = 0;
        }


        /* Reduced motion fallback */

        if (
            motion.matches ||
            typeof panel.animate !== "function"
        ) {
            return;
        }


        /* Calculate final panel position */

        const panelRect = panel.getBoundingClientRect();

        if (
            !panelRect.width ||
            !panelRect.height ||
            !cardRect.width ||
            !cardRect.height
        ) {
            return;
        }

        const initialTransform = getCardTransform(
            cardRect,
            panelRect
        );


        /* ========================================
           PANEL EXPANSION
           ======================================== */

        panelAnimation = panel.animate(

            [
                {
                    transform: initialTransform,
                    opacity: 0.65,
                    borderRadius: "17px"
                },
                {
                    transform:
                        "translate3d(0, 0, 0) scale(1)",
                    opacity: 1,
                    borderRadius: "24px"
                }
            ],

            {
                duration: OPEN_DURATION,
                easing: OPEN_EASING
            }

        );


        /* ========================================
           CONTENT REVEAL
           ======================================== */

        contentAnimation = content.animate(

            [
                {
                    opacity: 0,
                    transform: "translateY(14px)"
                },
                {
                    opacity: 1,
                    transform: "translateY(0)"
                }
            ],

            {
                duration: 340,
                delay: 100,
                easing: OPEN_EASING,
                fill: "backwards"
            }

        );

    }


    /* ========================================
       COMPLETE CLOSE
       ======================================== */

    function finishClose(): void {

        const dialog = activeDialog;
        const trigger = activeTrigger;

        cancelAnimations();

        if (dialog?.open) {
            dialog.close();
        }

        if (dialog) {
            delete dialog.dataset.state;
        }

        document.documentElement.classList.remove(
            "skill-overview-open"
        );

        trigger?.setAttribute(
            "aria-expanded",
            "false"
        );

        activeDialog = null;
        activeCard = null;
        activeTrigger = null;

        closing = false;


        /* Restore keyboard focus */

        if (trigger?.isConnected) {

            trigger.focus({
                preventScroll: true
            });

        }

    }


    /* ========================================
       CLOSE OVERVIEW
       ======================================== */

    function closeOverview(): void {

        if (
            !activeDialog ||
            !activeCard ||
            closing
        ) {
            return;
        }

        closing = true;

        const dialog = activeDialog;
        const card = activeCard;

        const panel = dialog.querySelector<HTMLElement>(
            "[data-overview-panel]"
        );

        const content = dialog.querySelector<HTMLElement>(
            ".overview-content"
        );

        if (
            !panel ||
            !content ||
            motion.matches ||
            typeof panel.animate !== "function"
        ) {

            finishClose();

            return;
        }


        /* Preserve the current visual state if interrupted */

        const currentPanelStyle =
            window.getComputedStyle(panel);

        const currentTransform =
            currentPanelStyle.transform;

        const currentOpacity =
            currentPanelStyle.opacity;

        const currentContentOpacity =
            window.getComputedStyle(content).opacity;

        cancelAnimations();


        /* Recalculate positions in case of resizing */

        const panelRect =
            panel.getBoundingClientRect();

        const cardRect =
            card.getBoundingClientRect();

        if (
            !panelRect.width ||
            !panelRect.height ||
            !cardRect.width ||
            !cardRect.height
        ) {

            finishClose();

            return;
        }

        dialog.dataset.state = "closing";

        const targetTransform = getCardTransform(
            cardRect,
            panelRect
        );


        /* ========================================
           CONTENT EXIT
           ======================================== */

        contentAnimation = content.animate(

            [
                {
                    opacity: currentContentOpacity
                },
                {
                    opacity: 0
                }
            ],

            {
                duration: 150,
                easing: "ease-out",
                fill: "forwards"
            }

        );


        /* ========================================
           RETURN TO ORIGINAL CARD
           ======================================== */

        panelAnimation = panel.animate(

            [
                {
                    transform: currentTransform,
                    opacity: currentOpacity,
                    borderRadius: "24px"
                },
                {
                    transform: targetTransform,
                    opacity: 0.25,
                    borderRadius: "17px"
                }
            ],

            {
                duration: CLOSE_DURATION,
                easing: CLOSE_EASING,
                fill: "forwards"
            }

        );

        panelAnimation.onfinish = finishClose;
        panelAnimation.oncancel = finishClose;

    }


    /* ========================================
       CARD INTERACTIONS
       ======================================== */

    explorer.querySelectorAll<HTMLElement>(
        "[data-skill-card]"
    ).forEach(card => {

        const id = card.dataset.skillId;

        if (!id) {
            return;
        }

        const dialog = dialogs.get(id);

        const trigger = card.querySelector<HTMLButtonElement>(
            "[data-skill-open]"
        );

        if (!dialog || !trigger) {
            return;
        }

        trigger.addEventListener("click", () => {

            openOverview(
                card,
                trigger,
                dialog
            );

        });

    });


    /* ========================================
       DIALOG INTERACTIONS
       ======================================== */

    dialogs.forEach(dialog => {

        const closeButton =
            dialog.querySelector<HTMLButtonElement>(
                "[data-overview-close]"
            );


        /* Close button */

        closeButton?.addEventListener(
            "click",
            closeOverview
        );


        /* Escape key */

        dialog.addEventListener("cancel", event => {

            event.preventDefault();

            closeOverview();

        });


        /* Click outside panel */

        dialog.addEventListener("click", event => {

            if (event.target !== dialog) {
                return;
            }

            const rect = dialog.getBoundingClientRect();

            const outside =
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom;

            if (outside) {
                closeOverview();
            }

        });


        /* Handle unexpected native closures */

        dialog.addEventListener("close", () => {

            if (
                dialog === activeDialog &&
                !dialog.open
            ) {
                finishClose();
            }

        });

    });


    /* ========================================
       ACCESSIBILITY
       ======================================== */

    motion.addEventListener("change", event => {

        if (!event.matches) {
            return;
        }

        if (closing) {
            finishClose();
        } else {
            cancelAnimations();
        }

    });

}