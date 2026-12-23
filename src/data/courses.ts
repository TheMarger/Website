export const academicYears = [
    { year: 1, label: "Year 1", color: "#507FA7" },
    { year: 2, label: "Year 2", color: "#777FB0" },
    { year: 3, label: "Year 3", color: "#488E9F" },
    { year: 4, label: "Year 4", color: "#647792" }
] as const;

export type AcademicYear =
    (typeof academicYears)[number]["year"];

export type Semester = "fall" | "winter";

export type CourseKind =
    | "vectors"
    | "crystal"
    | "truss"
    | "design"
    | "compass"
    | "calculus"
    | "code"
    | "circuit"
    | "logic"
    | "wave"
    | "field"
    | "processor";

export interface Course {
    code: string;
    title: string;
    officialTitle?: string;
    description: string;
    kind: CourseKind;
    year: AcademicYear;
    semester: Semester;
}

export const courses: Course[] = [

    // ====================================
    // YEAR 1 — FALL
    // ====================================

    {
        code: "APS100",
        title: "Orientation to Engineering",
        kind: "compass",
        description: "Engineering practice, professional development and academic success.",
        year: 1,
        semester: "fall"
    },
    {
        code: "APS110",
        title: "Chemistry & Materials",
        officialTitle: "Engineering Chemistry and Materials Science",
        kind: "crystal",
        description: "Material structures, chemistry, material properties and semiconductors.",
        year: 1,
        semester: "fall"
    },
    {
        code: "APS111",
        title: "Engineering Design I",
        officialTitle: "Engineering Strategies & Practice I",
        kind: "design",
        description: "Problem definition, conceptual design and engineering evaluation.",
        year: 1,
        semester: "fall"
    },
    {
        code: "CIV100",
        title: "Mechanics",
        kind: "truss",
        description: "Forces, equilibrium, statics and structural analysis.",
        year: 1,
        semester: "fall"
    },
    {
        code: "MAT186",
        title: "Calculus I",
        kind: "calculus",
        description: "Differentiation, integration and mathematical modelling.",
        year: 1,
        semester: "fall"
    },
    {
        code: "MAT188",
        title: "Linear Algebra",
        kind: "vectors",
        description: "Vectors, matrices, transformations and projections.",
        year: 1,
        semester: "fall"
    },

    // ====================================
    // YEAR 1 — WINTER
    // ====================================

    {
        code: "APS105",
        title: "Computer Fundamentals",
        kind: "code",
        description: "Programming, algorithms and computational problem solving.",
        year: 1,
        semester: "winter"
    },
    {
        code: "APS112",
        title: "Engineering Design II",
        officialTitle: "Engineering Strategies & Practice II",
        kind: "design",
        description: "Collaborative engineering design, communication and prototyping.",
        year: 1,
        semester: "winter"
    },
    {
        code: "ECE191",
        title: "Introduction to ECE",
        officialTitle: "Introduction to Electrical and Computer Engineering",
        kind: "compass",
        description: "Exploring electrical and computer engineering disciplines and applications.",
        year: 1,
        semester: "winter"
    },
    {
        code: "ECE110",
        title: "Electrical Fundamentals",
        kind: "circuit",
        description: "Voltage, current, electrical components and fundamental circuit principles.",
        year: 1,
        semester: "winter"
    },
    {
        code: "MAT187",
        title: "Calculus II",
        kind: "calculus",
        description: "Advanced integration, mathematical series and calculus applications.",
        year: 1,
        semester: "winter"
    },
    {
        code: "MIE100",
        title: "Dynamics",
        kind: "vectors",
        description: "Motion, forces, energy and dynamic mechanical systems.",
        year: 1,
        semester: "winter"
    },

    // ====================================
    // YEAR 2 — FALL
    // ====================================

    {
        code: "ECE201",
        title: "ECE Seminar",
        officialTitle: "Electrical and Computer Engineering Seminar",
        kind: "compass",
        description: "Professional development and exploration of engineering disciplines.",
        year: 2,
        semester: "fall"
    },
    {
        code: "ECE231",
        title: "Introductory Electronics",
        kind: "circuit",
        description: "Electronic devices, semiconductor components and circuit design.",
        year: 2,
        semester: "fall"
    },
    {
        code: "ECE241",
        title: "Digital Systems",
        kind: "logic",
        description: "Boolean logic, digital circuits and sequential systems.",
        year: 2,
        semester: "fall"
    },
    {
        code: "ECE244",
        title: "Programming Fundamentals",
        kind: "code",
        description: "Software development, programming principles and data structures.",
        year: 2,
        semester: "fall"
    },
    {
        code: "MAT290",
        title: "Advanced Engineering Math",
        officialTitle: "Advanced Engineering Mathematics",
        kind: "calculus",
        description: "Mathematical methods for modelling and solving engineering problems.",
        year: 2,
        semester: "fall"
    },
    {
        code: "MAT291",
        title: "Mathematical Physics",
        officialTitle: "Introduction to Mathematical Physics",
        kind: "wave",
        description: "Mathematical techniques for describing physical systems.",
        year: 2,
        semester: "fall"
    },

    // ====================================
    // YEAR 2 — WINTER
    // ====================================

    {
        code: "ECE212",
        title: "Circuit Analysis",
        kind: "circuit",
        description: "Analysis of electrical networks and circuit behaviour.",
        year: 2,
        semester: "winter"
    },
    {
        code: "ECE216",
        title: "Signals and Systems",
        kind: "wave",
        description: "Signal representation, system behaviour and frequency-domain analysis.",
        year: 2,
        semester: "winter"
    },
    {
        code: "ECE221",
        title: "Electric & Magnetic Fields",
        officialTitle: "Electric and Magnetic Fields",
        kind: "field",
        description: "Electric fields, magnetic fields and electromagnetic principles.",
        year: 2,
        semester: "winter"
    },
    {
        code: "ECE243",
        title: "Computer Organization",
        kind: "processor",
        description: "Processor architecture, memory systems and computer hardware.",
        year: 2,
        semester: "winter"
    },
    {
        code: "ECE295",
        title: "Hardware Design",
        officialTitle: "Hardware Design and Communication",
        kind: "design",
        description: "Hardware implementation, engineering communication and collaborative design.",
        year: 2,
        semester: "winter"
    }

];

// ========================================
// ACADEMIC TERM MANAGEMENT
// ========================================

export const featuredTerm: {
    year: AcademicYear;
    semester: Semester;
} = {
    year: 1,
    semester: "fall"
};

export type CourseStatus =
    | "previous"
    | "current"
    | "planned";

function termIndex(
    year: AcademicYear,
    semester: Semester
) {
    return (year - 1) * 2 +
        (semester === "winter" ? 1 : 0);
}

export function getCourseStatus(
    course: Course
): CourseStatus {

    const courseTerm = termIndex(
        course.year,
        course.semester
    );

    const activeTerm = termIndex(
        featuredTerm.year,
        featuredTerm.semester
    );

    if (courseTerm < activeTerm) return "previous";
    if (courseTerm > activeTerm) return "planned";

    return "current";
}

export const currentCourses = courses.filter(
    course => getCourseStatus(course) === "current"
);

export function getCoursesByYear(
    year: AcademicYear
): Course[] {

    return courses.filter(
        course => course.year === year
    );

}

export function getCourseCalendarUrl(course: Course) {

    return `https://engineering.calendar.utoronto.ca/course/${course.code}H1`;

}