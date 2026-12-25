/* ========================================
   SKILL CATEGORIES
   ======================================== */

export const skillCategories = [
    {
        id: "hardware",
        label: "Hardware"
    },
    {
        id: "software",
        label: "Software"
    },
    {
        id: "design",
        label: "Design"
    },
    {
        id: "theory",
        label: "Engineering Theory"
    }
] as const;

export type SkillCategory =
    (typeof skillCategories)[number]["id"];


/* ========================================
   SKILL ILLUSTRATIONS
   ======================================== */

export type SkillIcon =
    | "processor"
    | "programming"
    | "website"
    | "waveform"
    | "design"
    | "semiconductor"
    | "robotics"
    | "circuit"
    | "mathematics";


/* ========================================
   SUPPORTING REFERENCES
   ======================================== */

export interface SkillProject {
    slug: string;
    connection: string;
}

export interface SkillCourse {
    code: string;
    connection: string;
}

export interface SkillCertification {
    title: string;
    issuer: string;
    date?: string;
    href?: string;
}

export interface SkillResource {
    title: string;
    description?: string;
    href: string;
}


/* ========================================
   SKILL STRUCTURE
   ======================================== */

export interface Skill {
    id: string;

    title: string;
    category: SkillCategory;
    icon: SkillIcon;

    summary: string;
    overview: string;

    tools: string[];
    concepts: string[];

    projects?: SkillProject[];
    courses?: SkillCourse[];
    certifications?: SkillCertification[];
    resources?: SkillResource[];
}


/* ========================================
   SKILL LIBRARY
   ======================================== */

export const skills: Skill[] = [

    /* Embedded Systems */

    {
        id: "embedded-systems",

        title: "Embedded Systems",
        category: "hardware",
        icon: "processor",

        summary:
            "Microcontrollers, sensors and real-time control.",

        overview:
            "Development of microcontroller-based systems that interface with physical hardware, process sensor inputs and control outputs under timing constraints.",

        tools: [
            "Arduino",
            "Teensy",
            "C++",
            "Arduino IDE"
        ],

        concepts: [
            "Sensor integration",
            "Digital and analog I/O",
            "Non-blocking timing",
            "Actuator control"
        ],

        projects: [
            {
                slug: "maze-solving-robot",

                connection:
                    "Integration of sensor inputs and motor control to support autonomous navigation."
            },
            {
                slug: "teensy-synthesizer",

                connection:
                    "Microcontroller-based audio generation with physical input controls."
            }
        ]
    },


    /* C++ Programming */

    {
        id: "cpp",

        title: "C++ Programming",
        category: "software",
        icon: "programming",

        summary:
            "Control logic, algorithms and hardware interaction.",

        overview:
            "Application of C++ to embedded programming, hardware communication and responsive control systems.",

        tools: [
            "C++",
            "Arduino IDE",
            "Serial Monitor"
        ],

        concepts: [
            "Control flow",
            "Functions",
            "Conditional logic",
            "Timing",
            "Debugging"
        ],

        projects: [
            {
                slug: "maze-solving-robot",

                connection:
                    "Implementation of navigation decisions based on changing sensor readings."
            },
            {
                slug: "teensy-synthesizer",

                connection:
                    "Programming physical controls and audio parameter adjustments."
            }
        ]
    },


    /* Web Development */

    {
        id: "web-development",

        title: "Web Development",
        category: "software",
        icon: "website",

        summary:
            "Interactive interfaces and component-based websites.",

        overview:
            "Development of responsive websites using reusable components, structured content and interactive browser functionality.",

        tools: [
            "Astro",
            "TypeScript",
            "Tailwind CSS",
            "HTML",
            "CSS",
            "Git"
        ],

        concepts: [
            "Component architecture",
            "Responsive design",
            "DOM manipulation",
            "SVG animation",
            "Static site generation"
        ],

        projects: [
            {
                slug: "living-portfolio",

                connection:
                    "Development of an interactive engineering portfolio with reusable document layouts, dynamic content and animated technical illustrations."
            }
        ]
    },


    /* Engineering Design */

    {
        id: "engineering-design",

        title: "Engineering Design",
        category: "design",
        icon: "design",

        summary:
            "Problem definition, concept generation and evaluation.",

        overview:
            "Application of structured engineering design methods to translate stakeholder needs into measurable requirements and evaluate alternative solutions.",

        tools: [
            "Decision matrices",
            "Vector ranking",
            "Quadrant charts"
        ],

        concepts: [
            "Needs assessment",
            "Functional decomposition",
            "Engineering requirements",
            "Concept generation",
            "Design evaluation"
        ],

        courses: [
            {
                code: "APS111",

                connection:
                    "Application of engineering design methods to the Robert Street Park heat mitigation project, including requirements development and concept evaluation."
            }
        ]
    },


    /* Audio Electronics */

    {
        id: "audio-electronics",

        title: "Audio Electronics",
        category: "hardware",
        icon: "waveform",

        summary:
            "Digital sound synthesis and audio signal control.",

        overview:
            "Exploration of digital audio generation and the relationship between electrical signals, waveform characteristics and audible output.",

        tools: [
            "Teensy",
            "Teensy Audio Library",
            "C++"
        ],

        concepts: [
            "Waveform generation",
            "Frequency",
            "Amplitude",
            "Audio signal flow"
        ],

        projects: [
            {
                slug: "teensy-synthesizer",

                connection:
                    "Application of digital sound synthesis and physical controls to an embedded musical instrument."
            }
        ]
    },


    /* Semiconductor Fundamentals */

    {
        id: "semiconductors",

        title: "Semiconductors",
        category: "theory",
        icon: "semiconductor",

        summary:
            "Electronic materials and charge transport.",

        overview:
            "Foundational understanding of semiconductor materials, electronic band structures and the influence of impurities on electrical conductivity.",

        tools: [
            "Energy band diagrams",
            "Conductivity equations"
        ],

        concepts: [
            "Intrinsic semiconductors",
            "Extrinsic semiconductors",
            "Doping",
            "Charge carriers",
            "Electrical conductivity"
        ],

        courses: [
            {
                code: "APS110",

                connection:
                    "Analysis of semiconductor behaviour through electronic structure, carrier concentration and material properties."
            }
        ]
    }

];