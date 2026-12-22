export type PreviewConfig =
    | { type: "website" }
    | { type: "waveform" }
    | { type: "maze" }
    | { type: "image"; src: string; alt: string };

export interface Project {
    slug: string;
    title: string;
    category: string;
    summary: string;

    featured: boolean;

    preview: PreviewConfig;

    href?: string;
}

export const projects: Project[] = [
    {
        slug: "living-portfolio",
        title: "Living Portfolio",
        category: "Web Engineering",
        summary:
            "An interactive engineering portfolio connecting my education, technical projects and personal development.",

        featured: true,

        preview: {
            type: "website"
        }
    },

    {
        slug: "teensy-synthesizer",
        title: "Teensy Synthesizer",
        category: "Embedded Audio",
        summary:
            "Exploring digital sound synthesis through embedded systems and signal processing.",

        featured: true,

        preview: {
            type: "waveform"
        }
    },

    {
        slug: "maze-solving-robot",
        title: "Maze-Solving Robot",
        category: "Robotics",
        summary:
            "Exploring autonomous navigation through sensors, programming and control algorithms.",

        featured: true,

        preview: {
            type: "maze"
        }
    }
];

export const featuredProjects = projects
    .filter(project => project.featured)
    .slice(0, 3);