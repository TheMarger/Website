// ========================================
// COURSE EXPERIMENT ENGINE
// ========================================

const WIDTH = 220;
const HEIGHT = 130;

const PI = Math.PI;
const TAU = PI * 2;

type Point = [number, number];

function clamp(
    value: number,
    min: number,
    max: number
) {
    return Math.max(min, Math.min(max, value));
}

export function mountCourseExperiment(
    host: HTMLElement
) {

    const element = host.querySelector("canvas");

    const card = host.closest<HTMLElement>(
        "[data-instrument]"
    );

    if (!element || !card) return;

    const context = element.getContext("2d");

    if (!context) return;

    const canvas = element;
    const ctx = context;

    const code = host.dataset.code ?? "";

    const motion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const controller = new AbortController();
    const { signal } = controller;

    const accent =
        getComputedStyle(card)
            .getPropertyValue("--instrument-accent")
            .trim() || "#528DBF";

    const navy = "#38516C";
    const light = "#F1F7FB";

    let frameId = 0;

    let visible = true;

    const isPowered = () =>
        card.dataset.powered === "true";

    let pointer = 0.5;
    let targetPointer = 0.5;

    let lastTime = 0;
    let elapsed = 0;

    // ====================================
    // CANVAS RESOLUTION
    // ====================================

    const ratio = Math.min(
        window.devicePixelRatio || 1,
        2.5
    );

    canvas.width = Math.round(WIDTH * ratio);
    canvas.height = Math.round(HEIGHT * ratio);

    ctx.setTransform(
        canvas.width / WIDTH,
        0,
        0,
        canvas.height / HEIGHT,
        0,
        0
    );

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // ====================================
    // SHARED DRAWING UTILITIES
    // ====================================

    function line(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        colour = accent,
        width = 1.5,
        opacity = 1
    ) {

        ctx.save();

        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.globalAlpha = opacity;

        ctx.beginPath();

        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);

        ctx.stroke();

        ctx.restore();

    }

    function path(
        points: Point[],
        colour = accent,
        width = 1.5,
        opacity = 1
    ) {

        if (!points.length) return;

        ctx.save();

        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.globalAlpha = opacity;

        ctx.beginPath();

        points.forEach(([x, y], index) => {

            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

        });

        ctx.stroke();

        ctx.restore();

    }

    function circle(
        x: number,
        y: number,
        radius: number,
        fill = light,
        stroke = accent,
        opacity = 1
    ) {

        ctx.save();

        ctx.globalAlpha = opacity;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);

        ctx.fillStyle = fill;
        ctx.fill();

        ctx.lineWidth = 1.4;
        ctx.strokeStyle = stroke;
        ctx.stroke();

        ctx.restore();

    }

    function rectangle(
        x: number,
        y: number,
        width: number,
        height: number,
        colour = accent,
        opacity = 1
    ) {

        ctx.save();

        ctx.globalAlpha = opacity;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.4;

        ctx.beginPath();

        ctx.roundRect(
            x,
            y,
            width,
            height,
            3
        );

        ctx.stroke();

        ctx.restore();

    }

    function fillRect(
        x: number,
        y: number,
        width: number,
        height: number,
        colour = accent,
        opacity = 0.15
    ) {

        ctx.save();

        ctx.globalAlpha = opacity;
        ctx.fillStyle = colour;

        ctx.fillRect(x, y, width, height);

        ctx.restore();

    }

    function label(
        text: string,
        x: number,
        y: number,
        size = 10,
        colour = navy
    ) {

        ctx.save();

        ctx.fillStyle = colour;

        ctx.font = `500 ${size}px monospace`;

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(text, x, y);

        ctx.restore();

    }

    function glow(
        x: number,
        y: number,
        radius = 3
    ) {

        ctx.save();

        ctx.shadowBlur = 9;
        ctx.shadowColor = accent;

        ctx.fillStyle = accent;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fill();

        ctx.restore();

    }

    function arrow(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        colour = accent
    ) {

        const angle = Math.atan2(
            y2 - y1,
            x2 - x1
        );

        line(x1, y1, x2, y2, colour, 1.8);

        for (const offset of [-0.45, 0.45]) {

            line(
                x2,
                y2,
                x2 - 7 * Math.cos(angle + offset),
                y2 - 7 * Math.sin(angle + offset),
                colour,
                1.8
            );

        }

    }

    function axes() {

        line(20, 105, 201, 105, navy, 1, 0.5);
        line(38, 116, 38, 10, navy, 1, 0.5);

        for (let i = 0; i < 8; i++) {

            const x = 38 + i * 20;

            line(x, 102, x, 108, navy, 1, 0.4);

        }

    }

    function graph(
        fn: (x: number) => number,
        start: number,
        end: number,
        colour = accent,
        opacity = 1
    ) {

        const points: Point[] = [];

        for (let x = start; x <= end; x += 1) {

            points.push([x, fn(x)]);

        }

        path(points, colour, 1.8, opacity);

    }

    function travellingPoint(
        points: Point[],
        progress: number
    ) {

        if (points.length < 2) return;

        const lengths: number[] = [];

        let total = 0;

        for (let i = 1; i < points.length; i++) {

            const a = points[i - 1]!;
            const b = points[i]!;

            const length = Math.hypot(
                b[0] - a[0],
                b[1] - a[1]
            );

            lengths.push(length);
            total += length;

        }

        let remaining =
            ((progress % 1 + 1) % 1) * total;

        for (let i = 0; i < lengths.length; i++) {

            const length = lengths[i]!;

            if (remaining <= length && length > 0) {

                const a = points[i]!;
                const b = points[i + 1]!;

                const fraction = remaining / length;

                glow(
                    a[0] + (b[0] - a[0]) * fraction,
                    a[1] + (b[1] - a[1]) * fraction
                );

                return;

            }

            remaining -= length;

        }

    }

    // ====================================
    // COURSE EXPERIMENTS
    // ====================================

    function draw(t: number, p: number) {

        ctx.clearRect(0, 0, WIDTH, HEIGHT);

        const wave = (Math.sin(t) + 1) / 2;

        switch (code) {

            // ================================
            // APS100 — COMPASS
            // ================================

            case "APS100": {

                circle(110, 65, 46, light, accent);
                circle(110, 65, 37, light, accent, 0.45);

                for (let i = 0; i < 32; i++) {

                    const angle = i * TAU / 32;

                    const inner = i % 4 === 0 ? 37 : 41;

                    line(
                        110 + Math.cos(angle) * inner,
                        65 + Math.sin(angle) * inner,
                        110 + Math.cos(angle) * 45,
                        65 + Math.sin(angle) * 45,
                        navy,
                        1,
                        0.55
                    );

                }

                label("N", 110, 9);
                label("S", 110, 122);
                label("W", 52, 65);
                label("E", 168, 65);

                const angle =
                    -1.2 +
                    Math.sin(t * 1.7) * 0.45 +
                    (p - 0.5) * 2;

                ctx.save();

                ctx.translate(110, 65);
                ctx.rotate(angle);

                ctx.fillStyle = accent;

                ctx.beginPath();

                ctx.moveTo(33, 0);
                ctx.lineTo(0, -6);
                ctx.lineTo(0, 6);

                ctx.closePath();
                ctx.fill();

                line(-26, 0, 0, 0, navy, 3);

                ctx.restore();

                circle(110, 65, 4);

                break;

            }

            // ================================
            // APS110 — CRYSTAL LATTICE
            // ================================

            case "APS110": {

                const angle = 0.55 + t * 0.55 +
                    (p - 0.5) * 1.2;

                const vertices: Point[] = [];

                for (let i = 0; i < 8; i++) {

                    const x = i & 1 ? 31 : -31;
                    const y = i & 2 ? 31 : -31;
                    const z = i & 4 ? 31 : -31;

                    const rx =
                        x * Math.cos(angle) -
                        z * Math.sin(angle);

                    const rz =
                        x * Math.sin(angle) +
                        z * Math.cos(angle);

                    vertices.push([
                        110 + rx,
                        65 + y * 0.85 + rz * 0.42
                    ]);

                }

                vertices.forEach(([x, y], i) => {

                    for (const bit of [1, 2, 4]) {

                        const j = i ^ bit;

                        if (j > i) {

                            const neighbour = vertices[j]!;

                            line(
                                x,
                                y,
                                neighbour[0],
                                neighbour[1],
                                accent,
                                1.4,
                                0.85
                            );

                        }

                    }

                    line(
                        x,
                        y,
                        110,
                        65,
                        accent,
                        0.9,
                        0.32
                    );

                });

                vertices.forEach(([x, y]) => {
                    circle(x, y, 5);
                });

                circle(110, 65, 7, accent, navy);

                break;

            }

            // ================================
            // APS111 — TECHNICAL BLUEPRINT
            // ================================

            case "APS111": {

                rectangle(44, 12, 132, 106);

                for (let i = 0; i < 3; i++) {

                    line(
                        57,
                        26 + i * 9,
                        145 - i * 15,
                        26 + i * 9,
                        navy,
                        1,
                        0.4
                    );

                }

                const blueprint: Point[] = [
                    [60, 99],
                    [108, 54],
                    [159, 99],
                    [60, 99],
                    [108, 76],
                    [159, 99],
                    [108, 99],
                    [108, 54]
                ];

                path(blueprint, accent, 1, 0.25);

                const progress =
                    (0.65 + t * 0.23 + p * 0.2) % 1;

                const count =
                    progress * (blueprint.length - 1);

                const whole = Math.floor(count);

                const partial =
                    blueprint.slice(0, whole + 1);

                const a = blueprint[whole]!;
                const b = blueprint[whole + 1]!;

                const fraction = count - whole;

                const x = a[0] + (b[0] - a[0]) * fraction;
                const y = a[1] + (b[1] - a[1]) * fraction;

                partial.push([x, y]);

                path(partial, accent, 2);

                glow(x, y);

                line(32, 12, 32, 118, navy, 1, 0.5);
                line(27, 12, 37, 12, navy, 1, 0.5);
                line(27, 118, 37, 118, navy, 1, 0.5);

                break;

            }

            // ================================
            // CIV100 — LOADED TRUSS
            // ================================

            case "CIV100": {

                const load =
                    4 + wave * 6 + p * 8;

                const topY = 26 + load;

                const bottomY = 87 + load * 0.35;

                const joints: Point[] = [
                    [24, 90],
                    [67, 53 + load * 0.5],
                    [110, topY],
                    [153, 53 + load * 0.5],
                    [196, 90],
                    [110, bottomY]
                ];

                const members = [
                    [0, 1], [1, 2],
                    [2, 3], [3, 4],
                    [0, 5], [5, 4],
                    [1, 5], [3, 5],
                    [2, 5], [1, 3]
                ];

                members.forEach(pair => {

                    const a = joints[pair[0]!]!;
                    const b = joints[pair[1]!]!;

                    line(
                        a[0],
                        a[1],
                        b[0],
                        b[1],
                        accent,
                        1.7
                    );

                });

                joints.forEach(([x, y]) => {

                    circle(x, y, 3);

                });

                path([
                    [14, 104],
                    [24, 92],
                    [34, 104],
                    [14, 104]
                ]);

                path([
                    [186, 104],
                    [196, 92],
                    [206, 104],
                    [186, 104]
                ]);

                arrow(110, 5, 110, topY - 7);

                arrow(67, 23, 67, 45 + load * 0.5);
                arrow(153, 23, 153, 45 + load * 0.5);

                break;

            }

            // ================================
            // MAT186 — DIFFERENTIATION
            // ================================

            case "MAT186": {

                axes();

                const curve = (x: number) =>
                    101 - 0.0038 * (x - 38) ** 2;

                graph(curve, 38, 188);

                const x =
                    75 + 65 * wave + (p - 0.5) * 40;

                const y = curve(x);

                const slope = -0.0076 * (x - 38);

                const distance = 35;

                line(
                    x - distance,
                    y - slope * distance,
                    x + distance,
                    y + slope * distance,
                    navy,
                    1.7
                );

                ctx.setLineDash([4, 4]);

                line(x, y, x, 105, accent, 1, 0.6);

                ctx.setLineDash([]);

                glow(x, y, 4);

                label("dy/dx", 165, 15, 10);

                break;

            }

            // ================================
            // MAT188 — LINEAR TRANSFORMATION
            // ================================

            case "MAT188": {

                const shear =
                    Math.sin(t * 1.25) * 0.4 +
                    (p - 0.5) * 0.6 +
                    0.2;

                const stretch =
                    1 + Math.sin(t * 0.85) * 0.15;

                function transform(
                    x: number,
                    y: number
                ): Point {

                    return [
                        110 + x * stretch + y * shear,
                        65 - y
                    ];

                }

                for (let i = -3; i <= 3; i++) {

                    const n = i * 15;

                    path([
                        transform(n, -45),
                        transform(n, 45)
                    ], accent, 1, 0.38);

                    path([
                        transform(-45, n),
                        transform(45, n)
                    ], accent, 1, 0.38);

                }

                const e1 = transform(43, 0);
                const e2 = transform(0, 43);

                arrow(110, 65, e1[0], e1[1]);

                arrow(
                    110,
                    65,
                    e2[0],
                    e2[1],
                    navy
                );

                circle(110, 65, 2.5);

                label("e₁", e1[0] + 10, e1[1]);
                label("e₂", e2[0], e2[1] - 10);

                break;

            }

            // ================================
            // APS105 — BINARY EXECUTION
            // ================================

            case "APS105": {

                rectangle(29, 13, 162, 104);

                line(29, 32, 191, 32);

                for (let i = 0; i < 3; i++) {
                    circle(40 + i * 10, 23, 2);
                }

                const rows = [
                    "01001101",
                    "10110010",
                    "11001001",
                    "00110110"
                ];

                const active =
                    Math.floor(t * 2.5 + p * 3) % 4;

                rows.forEach((row, i) => {

                    const y = 46 + i * 19;

                    if (i === active) {

                        fillRect(
                            40,
                            y - 8,
                            139,
                            16,
                            accent,
                            0.18
                        );

                        label(">", 49, y, 11, accent);

                    }

                    label(
                        row.split("").join(" "),
                        113,
                        y,
                        10,
                        i === active ? accent : navy
                    );

                });

                break;

            }

            // ================================
            // APS112 — EXPLODED ASSEMBLY
            // ================================

            case "APS112": {

                const separation =
                    15 + wave * 15 + p * 7;

                ctx.setLineDash([4, 4]);

                line(110, 8, 110, 122, navy, 1, 0.5);

                ctx.setLineDash([]);

                for (let i = 2; i >= 0; i--) {

                    const y = 65 + (i - 1) * separation;

                    const points: Point[] = [
                        [50, y],
                        [110, y - 17],
                        [170, y],
                        [110, y + 17],
                        [50, y]
                    ];

                    ctx.save();

                    ctx.beginPath();

                    points.forEach(([x, yy], j) => {

                        if (j === 0) {
                            ctx.moveTo(x, yy);
                        } else {
                            ctx.lineTo(x, yy);
                        }

                    });

                    ctx.fillStyle = light;
                    ctx.fill();

                    ctx.restore();

                    path(points, accent, 1.6);

                    path([
                        [50, y],
                        [50, y + 5],
                        [110, y + 22],
                        [170, y + 5],
                        [170, y]
                    ], navy, 1.25);

                    circle(110, y, 3);

                }

                break;

            }

            // ================================
            // ECE191 — BRANCHING PCB
            // ================================

            case "ECE191": {

                rectangle(84, 39, 52, 52);

                label("ECE", 110, 65, 13);

                for (let i = 0; i < 4; i++) {

                    const y = 47 + i * 12;

                    const offset =
                        (i - 1.5) * 15;

                    for (const direction of [-1, 1]) {

                        const x = direction < 0 ? 84 : 136;

                        const points: Point[] = [
                            [x, y],
                            [x + direction * 16, y],
                            [
                                x + direction * 32,
                                y + offset
                            ],
                            [
                                x + direction * 52,
                                y + offset
                            ]
                        ];

                        path(points, accent, 1.3, 0.75);

                        const end = points[3]!;

                        circle(end[0], end[1], 3);

                        travellingPoint(
                            points,
                            t * 0.5 + i * 0.24 + p
                        );

                    }

                }

                break;

            }

            // ================================
            // ECE110 — ELECTRICAL CURRENT
            // ================================

            case "ECE110": {

                const circuit: Point[] = [
                    [36, 59],
                    [36, 22],
                    [76, 22],
                    [82, 14],
                    [92, 30],
                    [102, 14],
                    [112, 30],
                    [122, 14],
                    [132, 30],
                    [138, 22],
                    [184, 22],
                    [184, 105],
                    [36, 105],
                    [36, 72]
                ];

                path(circuit, navy, 1.6);

                line(22, 59, 50, 59, accent, 2);
                line(28, 72, 44, 72, accent, 2);

                label("+", 17, 52);
                label("−", 17, 78);

                label("R", 108, 44);

                circle(184, 64, 10);

                line(178, 58, 190, 70);
                line(178, 70, 190, 58);

                for (let i = 0; i < 5; i++) {

                    travellingPoint(
                        circuit,
                        t * (0.13 + p * 0.1) + i / 5
                    );

                }

                break;

            }

            // ================================
            // MAT187 — RIEMANN SUMS
            // ================================

            case "MAT187": {

                axes();

                const curve = (x: number) =>
                    96 - 65 * Math.sin(
                        ((x - 38) / 150) * PI * 0.8
                    );

                const count =
                    4 + Math.floor(
                        (0.5 + 0.5 * Math.sin(t * 0.9)) *
                        12 + p * 6
                    );

                const width = 150 / count;

                for (let i = 0; i < count; i++) {

                    const x = 38 + width * i;
                    const y = curve(x + width / 2);

                    fillRect(
                        x,
                        y,
                        width,
                        105 - y,
                        accent,
                        0.14
                    );

                    line(x, y, x, 105, accent, 0.8, 0.65);

                    line(
                        x,
                        y,
                        x + width,
                        y,
                        accent,
                        0.9,
                        0.75
                    );

                }

                graph(curve, 38, 188, navy);

                label(`n = ${count}`, 167, 15);

                break;

            }

            // ================================
            // MIE100 — PENDULUM
            // ================================

            case "MIE100": {

                const angle =
                    Math.sin(t * 2.2 + 0.85) *
                    (0.4 + p * 0.55);

                const length = 87;

                const x =
                    110 + length * Math.sin(angle);

                const y =
                    18 + length * Math.cos(angle);

                line(65, 14, 155, 14, navy, 2);

                for (let i = 0; i < 9; i++) {

                    line(
                        69 + i * 10,
                        14,
                        75 + i * 10,
                        7,
                        navy,
                        1,
                        0.5
                    );

                }

                ctx.save();

                ctx.strokeStyle = accent;
                ctx.globalAlpha = 0.4;

                ctx.setLineDash([4, 4]);

                ctx.beginPath();

                ctx.arc(
                    110,
                    18,
                    length,
                    0.65,
                    PI - 0.65
                );

                ctx.stroke();
                ctx.restore();

                line(110, 18, 110, 105, navy, 1, 0.25);

                line(110, 18, x, y, accent, 2);

                circle(110, 18, 3);

                circle(x, y, 11, accent, navy);

                break;

            }

            // ================================
            // ECE201 — RADIO TRANSMISSION
            // ================================

            case "ECE201": {

                line(110, 39, 110, 108, navy, 2);

                path([
                    [85, 108],
                    [110, 59],
                    [135, 108],
                    [85, 108]
                ]);

                line(97, 84, 125, 94);
                line(123, 84, 95, 94);

                glow(110, 39, 4);

                for (let i = 0; i < 3; i++) {

                    const progress =
                        (t * 0.45 + i / 3 + p * 0.3) % 1;

                    const radius = 12 + progress * 47;

                    ctx.save();

                    ctx.strokeStyle = accent;
                    ctx.lineWidth = 1.8;

                    ctx.globalAlpha = 1 - progress;

                    for (const angle of [0, PI]) {

                        ctx.beginPath();

                        ctx.arc(
                            110,
                            39,
                            radius,
                            angle - 0.62,
                            angle + 0.62
                        );

                        ctx.stroke();

                    }

                    ctx.restore();

                }

                break;

            }

            // ================================
            // ECE231 — AMPLIFICATION
            // ================================

            case "ECE231": {

                path([
                    [83, 31],
                    [83, 99],
                    [139, 65],
                    [83, 31]
                ], navy, 1.8);

                label("+", 94, 51);
                label("−", 94, 78);

                const amplitude = 16 + p * 13;

                graph(
                    x => 65 +
                        Math.sin(x * 0.16 - t * 3) * 6,
                    10,
                    73
                );

                graph(
                    x => 65 +
                        Math.sin(x * 0.16 - t * 3) *
                        amplitude,
                    148,
                    210
                );

                line(73, 65, 83, 65, navy);
                line(139, 65, 148, 65, navy);

                label("IN", 40, 107);
                label("OUT", 179, 107);

                break;

            }

            // ================================
            // ECE241 — BOOLEAN AND GATE
            // ================================

            case "ECE241": {

                const state =
                    Math.floor(t * 1.2 + p * 3) % 4;

                const a = (state >> 1) & 1;
                const b = state & 1;

                const output = a & b;

                line(76, 30, 76, 100, navy, 1.8);
                line(76, 30, 110, 30, navy, 1.8);
                line(76, 100, 110, 100, navy, 1.8);

                ctx.save();

                ctx.strokeStyle = navy;
                ctx.lineWidth = 1.8;

                ctx.beginPath();

                ctx.arc(
                    110,
                    65,
                    35,
                    -PI / 2,
                    PI / 2
                );

                ctx.stroke();

                ctx.restore();

                line(30, 47, 76, 47, accent, a ? 2.6 : 1);
                line(30, 83, 76, 83, accent, b ? 2.6 : 1);

                line(
                    145,
                    65,
                    191,
                    65,
                    accent,
                    output ? 3 : 1
                );

                label(String(a), 20, 47, 13);
                label(String(b), 20, 83, 13);
                label(String(output), 201, 65, 13);

                label("AND", 104, 65, 12);

                if (a) glow(43, 47);
                if (b) glow(43, 83);
                if (output) glow(177, 65, 5);

                break;

            }

            // ================================
            // ECE244 — LINKED LIST
            // ================================

            case "ECE244": {

                const active =
                    Math.floor(t * 1.6 + p * 3) % 3;

                const values = [12, 24, 36];

                for (let i = 0; i < 3; i++) {

                    const x = 12 + i * 70;

                    if (i === active) {

                        fillRect(
                            x,
                            45,
                            50,
                            40,
                            accent,
                            0.2
                        );

                    }

                    rectangle(x, 45, 50, 40);

                    line(x + 31, 45, x + 31, 85);

                    label(
                        String(values[i]),
                        x + 16,
                        65,
                        12
                    );

                    circle(x + 40, 65, 2);

                    if (i < 2) {

                        arrow(
                            x + 40,
                            65,
                            x + 67,
                            65
                        );

                    }

                    if (i === active) {

                        arrow(
                            x + 25,
                            20,
                            x + 25,
                            38,
                            navy
                        );

                    }

                }

                label("HEAD", 37, 103);
                label("NULL", 177, 103);

                break;

            }

            // ================================
            // MAT290 — DAMPED RESPONSE
            // ================================

            case "MAT290": {

                line(24, 65, 202, 65, navy, 1, 0.4);
                line(30, 12, 30, 115, navy, 1, 0.5);

                const damping = 0.009 + p * 0.016;

                const envelope = (x: number) =>
                    45 * Math.exp(-damping * (x - 30));

                const response = (x: number) =>
                    65 - envelope(x) *
                    Math.cos((x - 30) * 0.135);

                ctx.setLineDash([4, 4]);

                graph(x => 65 - envelope(x), 30, 198, navy, 0.3);

                graph(x => 65 + envelope(x), 30, 198, navy, 0.3);

                ctx.setLineDash([]);

                graph(response, 30, 198);

                const x = 30 + ((t * 34 + 35) % 168);

                glow(x, response(x), 4);

                break;

            }

            // ================================
            // MAT291 — STANDING WAVE
            // ================================

            case "MAT291": {

                const mode = 2 + Math.floor(p * 2.9);

                line(22, 65, 198, 65, navy, 1, 0.35);

                line(22, 26, 22, 104, navy, 2);
                line(198, 26, 198, 104, navy, 2);

                const shape = (x: number) =>
                    Math.sin(
                        mode * PI * (x - 22) / 176
                    );

                graph(
                    x => 65 - 39 * shape(x),
                    22,
                    198,
                    accent,
                    0.2
                );

                graph(
                    x => 65 +
                        39 * shape(x) * Math.cos(t * 3),
                    22,
                    198
                );

                for (let i = 0; i <= mode; i++) {

                    circle(
                        22 + 176 * i / mode,
                        65,
                        3
                    );

                }

                break;

            }

            // ================================
            // ECE212 — CAPACITOR CHARGING
            // ================================

            case "ECE212": {

                const time = (t + 1.5) % 6;

                const tau = 0.4 + p * 0.7;

                const maximum =
                    1 - Math.exp(-3 / tau);

                const charge = time < 3
                    ? 1 - Math.exp(-time / tau)
                    : maximum *
                        Math.exp(-(time - 3) / tau);

                line(40, 18, 40, 51, navy, 1.8);
                line(40, 75, 40, 110, navy, 1.8);

                line(18, 51, 62, 51, accent, 3);
                line(18, 75, 62, 75, accent, 3);

                fillRect(
                    19,
                    54,
                    42,
                    18,
                    accent,
                    charge * 0.5
                );

                label("+", 54, 39);
                label("−", 54, 89);

                line(83, 105, 205, 105, navy, 1, 0.5);
                line(83, 105, 83, 18, navy, 1, 0.5);

                const response = (x: number) => {

                    const u = (x - 83) / 20;

                    return 105 - 75 * (
                        u < 3
                            ? 1 - Math.exp(-u / tau)
                            : maximum *
                                Math.exp(-(u - 3) / tau)
                    );

                };

                graph(response, 83, 203);

                const x = 83 + time * 20;

                glow(x, response(x), 4);

                break;

            }

            // ================================
            // ECE216 — OSCILLOSCOPE
            // ================================

            case "ECE216": {

                rectangle(17, 13, 186, 104, navy);

                for (let i = 0; i < 9; i++) {

                    const x = 30 + i * 20;

                    line(x, 20, x, 110, accent, 0.8, 0.2);

                }

                for (let i = 0; i < 5; i++) {

                    const y = 25 + i * 20;

                    line(24, y, 196, y, accent, 0.8, 0.2);

                }

                line(24, 65, 196, 65, navy, 1, 0.3);

                const frequency = 0.05 + p * 0.1;

                graph(
                    x => 65 -
                        25 * Math.sin(
                            x * frequency - t * 3
                        ) -
                        8 * Math.sin(
                            x * frequency * 2 - t * 6
                        ),
                    24,
                    196
                );

                const sweep =
                    24 + (t * 65 + 40) % 172;

                line(
                    sweep,
                    20,
                    sweep,
                    110,
                    accent,
                    1.5,
                    0.55
                );

                break;

            }

            // ================================
            // ECE221 — ELECTRIC FIELD
            // ================================

            case "ECE221": {

                const spacing = 35 + p * 20;

                const left = 110 - spacing;
                const right = 110 + spacing;

                for (let i = -3; i <= 3; i++) {

                    const curveHeight = i * 17;

                    const points: Point[] = [];

                    for (let j = 0; j <= 40; j++) {

                        const u = j / 40;

                        points.push([

                            left + (right - left) * u,

                            65 +
                            Math.sin(u * PI) *
                            curveHeight

                        ]);

                    }

                    path(points, accent, 1.2, 0.65);

                    travellingPoint(
                        points,
                        t * 0.25 + i * 0.12
                    );

                }

                circle(left, 65, 12, light, accent);
                circle(right, 65, 12, light, navy);

                label("+", left, 65, 17);
                label("−", right, 65, 17);

                break;

            }

            // ================================
            // ECE243 — PROCESSOR AND MEMORY
            // ================================

            case "ECE243": {

                rectangle(22, 34, 68, 62, navy);
                rectangle(31, 43, 50, 44);

                label("CPU", 56, 65, 13);

                for (let i = 0; i < 6; i++) {

                    const x = 34 + i * 9;

                    line(x, 25, x, 34);
                    line(x, 96, x, 105);

                }

                rectangle(149, 24, 49, 82, navy);

                for (let i = 0; i < 5; i++) {

                    const y = 31 + i * 15;

                    rectangle(156, y, 35, 10);

                    if (
                        i ===
                        Math.floor(t * 2 + p * 3) % 5
                    ) {

                        fillRect(
                            156,
                            y,
                            35,
                            10,
                            accent,
                            0.35
                        );

                    }

                }

                for (let i = 0; i < 4; i++) {

                    const y = 47 + i * 12;

                    line(90, y, 149, y, accent, 1.2, 0.6);

                    const progress =
                        (t * 0.7 + i * 0.22) % 1;

                    glow(
                        i % 2 === 0
                            ? 90 + progress * 59
                            : 149 - progress * 59,
                        y,
                        2.8
                    );

                }

                break;

            }

            // ================================
            // ECE295 — PCB ROUTING
            // ================================

            case "ECE295": {

                rectangle(19, 12, 182, 106, navy, 0.6);

                rectangle(82, 41, 56, 48);

                fillRect(82, 41, 56, 48, accent, 0.1);

                for (let i = 0; i < 4; i++) {

                    const y = 49 + i * 10;

                    const leftRoute: Point[] = [
                        [82, y],
                        [67 - i * 3, y],
                        [53 - i * 3, y - 14],
                        [34, y - 14]
                    ];

                    const rightRoute: Point[] = [
                        [138, y],
                        [151 + i * 3, y],
                        [165 + i * 3, y + 14],
                        [186, y + 14]
                    ];

                    for (const route of [
                        leftRoute,
                        rightRoute
                    ]) {

                        path(route, accent, 1, 0.25);

                        const progress =
                            (t * 0.28 + i * 0.14 + p) % 1;

                        ctx.setLineDash([
                            progress * 80,
                            100
                        ]);

                        path(route, accent, 1.8);

                        ctx.setLineDash([]);

                        const end = route[3]!;

                        circle(end[0], end[1], 3);

                    }

                }

                label("PCB", 110, 65, 12);

                break;

            }

            // ================================
            // FUTURE COURSES
            // ================================

            default: {

                rectangle(65, 22, 90, 86);

                circle(110, 65, 24);

                label(code, 110, 65, 11);

            }

        }

    }

    // ====================================
    // ANIMATION MANAGEMENT
    // ====================================

    function animate(now: number) {

        frameId = 0;

        if (
            !visible ||
            motion.matches ||
            !isPowered()
        ) return;

        const delta = Math.min(
            (now - lastTime) / 1000,
            0.05
        );

        lastTime = now;

        elapsed += Math.max(0, delta);

        pointer +=
            (targetPointer - pointer) *
            (1 - Math.exp(-delta * 9));

        draw(elapsed, pointer);

        frameId = requestAnimationFrame(animate);

    }

    function updateAnimation() {

        if (
            visible &&
            !motion.matches &&
            isPowered()
        ) {

            if (!frameId) {

                lastTime = performance.now();

                frameId = requestAnimationFrame(
                    animate
                );

            }

        } else {

            cancelAnimationFrame(frameId);

            frameId = 0;

            if (motion.matches) {
                draw(0, 0.5);
            }

        }

    }

    // ====================================
    // EXPERIMENT INTERACTION
    // ====================================

    card.addEventListener(
        "course-power-change",
        updateAnimation,
        { signal }
    );

    card.addEventListener("pointermove", event => {

        if (
            motion.matches ||
            event.pointerType === "touch"
        ) return;

        const rect = card.getBoundingClientRect();

        if (!rect.width) return;

        targetPointer = clamp(
            (event.clientX - rect.left) / rect.width,
            0,
            1
        );

    }, { signal });

    card.addEventListener("pointerleave", () => {

        targetPointer = 0.5;

    }, { signal });

    motion.addEventListener(
        "change",
        updateAnimation,
        { signal }
    );

    // ====================================
    // VISIBILITY OPTIMIZATION
    // ====================================

    const observer = new IntersectionObserver(
        entries => {

            visible = entries.some(
                entry => entry.isIntersecting
            );

            updateAnimation();

        }
    );

    observer.observe(host);

    // Initial resting illustration
    draw(0, 0.5);

    // Enable animation when powered
    updateAnimation();

    return () => {

        cancelAnimationFrame(frameId);

        observer.disconnect();

        controller.abort();

    };

}