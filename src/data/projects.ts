export const projectCategories = [
    { id: "embedded", label: "Embedded Systems" },
    { id: "hardware", label: "Electronics & Hardware" },
    { id: "robotics", label: "Robotics" },
    { id: "software", label: "Software" },
    { id: "research", label: "Research" },
    { id: "design", label: "Engineering Design" }
] as const;

export type ProjectCategory =
    (typeof projectCategories)[number]["id"];

export type PreviewConfig =
    | { type: "website" }
    | { type: "waveform" }
    | { type: "maze" }
    | { type: "image"; src: string; alt: string };

export interface Project {
    slug: string;
    title: string;

    category: string;
    categories: ProjectCategory[];

    summary: string;
    skills: string[];

    showOnHome: boolean;
    preview: PreviewConfig;

    href?: string;
}

export const projects: Project[] = [
    {
        slug: "living-portfolio",
        title: "Living Portfolio",

        category: "Web Engineering",
        categories: ["software"],

        summary:
            "An interactive engineering portfolio connecting my education, technical projects and personal development.",

        skills: ["Astro", "TypeScript", "SVG"],

        showOnHome: true,
        preview: { type: "website" }
    },

    {
        slug: "teensy-synthesizer",
        title: "Teensy Synthesizer",

        category: "Embedded Audio",
        categories: ["embedded", "hardware"],

        summary:
            "Exploring digital sound synthesis through embedded systems and signal processing.",

        skills: ["C++", "Teensy", "Audio DSP"],

        showOnHome: true,
        preview: { type: "waveform" }
    },

    {
        slug: "maze-solving-robot",
        title: "Maze-Solving Robot",

        category: "Robotics",
        categories: ["robotics", "embedded"],

        summary:
            "Exploring autonomous navigation through sensors, programming and control algorithms.",

        skills: ["Arduino", "C++", "Sensors"],

        showOnHome: true,
        preview: { type: "maze" }
    }
];

export const currentProjects = projects
    .filter(project => project.showOnHome)
    .slice(0, 3);