export type CourseKind =
    | "vectors"
    | "crystal"
    | "truss"
    | "design"
    | "compass"
    | "calculus";

export interface Course {
    code: string;
    title: string;
    kind: CourseKind;
    description: string;
}

export const currentCourses: Course[] = [
    {
        code: "MAT188",
        title: "Linear Algebra",
        kind: "vectors",
        description: "Vectors, matrices, transformations and projections."
    },
    {
        code: "APS110",
        title: "Materials Science",
        kind: "crystal",
        description: "Crystal structures, material properties and semiconductors."
    },
    {
        code: "CIV100",
        title: "Mechanics",
        kind: "truss",
        description: "Forces, equilibrium and structural analysis."
    },
    {
        code: "APS111",
        title: "Engineering Design",
        kind: "design",
        description: "Problem definition, conceptual design and evaluation."
    },
    {
        code: "APS100",
        title: "Orientation to Engineering",
        kind: "compass",
        description: "Transition to university engineering, professional development and academic resources."
    },
    {
        code: "APS163",
        title: "Calculus I",
        kind: "calculus",
        description: "Limits, derivatives, integrals and mathematical modelling."
    }
];