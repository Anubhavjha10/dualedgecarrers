import type { TestPaper } from "@/lib/types/platform";

export interface ExamTopicWeightRule {
  topic: string;
  /** Target count (integer for JEE Main, fractional/weighted target for NEET) */
  weight: number;
  /** Optional display percentage from specification */
  percentage?: number;
  /** Subject-scoped alternative topic names allowed in Question Library */
  aliases: string[];
}

export interface ExamSubjectWeightRule {
  examKey: "JEE_MAIN" | "NEET";
  examLabel: string;
  mainCategory: TestPaper["mainCategory"];
  subject: string;
  subjectAliases: string[];
  targetTotal: number;
  /** True when weights may be fractional and need largest-remainder integer allocation */
  usesWeightedAllocation: boolean;
  topics: ExamTopicWeightRule[];
}

export function normalizeRuleLabel(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\//g, " and ")
    .replace(/[-–—,:()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripLeadingArticle(normalized: string): string {
  return normalized.replace(/^the\s+/, "").trim();
}

export function topicStringsMatch(a: string, b: string): boolean {
  const na = normalizeRuleLabel(a);
  const nb = normalizeRuleLabel(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  return stripLeadingArticle(na) === stripLeadingArticle(nb);
}

// ---------------------------------------------------------------------------
// JEE MAIN — PHYSICS (60 Questions)
// ---------------------------------------------------------------------------
const JEE_MAIN_PHYSICS: ExamTopicWeightRule[] = [
  { topic: "Gravitation", weight: 5, percentage: 8.33, aliases: [] },
  {
    topic: "Laws of Motion",
    weight: 4,
    percentage: 6.67,
    aliases: ["Newton's Laws of Motion", "NLM", "Newton Laws of Motion"],
  },
  {
    topic: "Units and Dimensions",
    weight: 4,
    percentage: 6.67,
    aliases: [
      "Units & Measurements",
      "Units and Measurements",
      "Units & Dimensions",
      "Units, Dimensions and Error Analysis",
    ],
  },
  { topic: "Current Electricity", weight: 4, percentage: 6.67, aliases: [] },
  {
    topic: "Moving Charges and Magnetism",
    weight: 4,
    percentage: 6.67,
    aliases: [
      "Moving Charges & Magnetism",
      "Magnetic Effects of Current",
      "Magnetism",
    ],
  },
  {
    topic: "Semiconductors",
    weight: 3,
    percentage: 5.0,
    aliases: ["Semiconductor Electronics", "Electronic Devices"],
  },
  {
    topic: "Mechanical Properties of Fluids",
    weight: 3,
    percentage: 5.0,
    aliases: ["Fluid Mechanics", "Properties of Fluids", "Fluids"],
  },
  {
    topic: "Electrostatics",
    weight: 3,
    percentage: 5.0,
    aliases: [
      "Electric Charges and Fields",
      "Electrostatic Potential and Capacitance",
    ],
  },
  { topic: "Atoms", weight: 3, percentage: 5.0, aliases: ["Atomic Physics"] },
  {
    topic: "Thermodynamics",
    weight: 3,
    percentage: 5.0,
    aliases: ["Laws of Thermodynamics", "Thermal Physics"],
  },
  {
    topic: "Electromagnetic Induction",
    weight: 3,
    percentage: 5.0,
    aliases: ["EMI"],
  },
  {
    topic: "Ray Optics",
    weight: 2,
    percentage: 3.33,
    aliases: ["Ray Optics and Optical Instruments", "Geometrical Optics"],
  },
  {
    topic: "Work, Energy and Power",
    weight: 2,
    percentage: 3.33,
    aliases: [
      "Work/Energy/Power",
      "Work Energy and Power",
      "Work, Energy & Power",
    ],
  },
  {
    topic: "Rotational Motion",
    weight: 2,
    percentage: 3.33,
    aliases: [
      "System of Particles and Rotational Motion",
      "Rotational Dynamics",
    ],
  },
  {
    topic: "Electromagnetic Waves",
    weight: 2,
    percentage: 3.33,
    aliases: ["EM Waves"],
  },
  {
    topic: "Kinetic Theory of Gases",
    weight: 2,
    percentage: 3.33,
    aliases: ["Kinetic Theory", "KTG"],
  },
  {
    topic: "Dual Nature of Radiation and Matter",
    weight: 2,
    percentage: 3.33,
    aliases: [
      "Dual Nature of Radiation",
      "Dual Nature of Matter and Radiation",
      "Photoelectric Effect",
    ],
  },
  {
    topic: "Kinematics",
    weight: 1,
    percentage: 1.67,
    aliases: ["Motion in a Straight Line", "Motion in a Plane"],
  },
  { topic: "Communication Systems", weight: 1, percentage: 1.67, aliases: [] },
  { topic: "Waves", weight: 1, percentage: 1.67, aliases: ["Wave Motion"] },
  { topic: "Wave Optics", weight: 1, percentage: 1.67, aliases: [] },
  {
    topic: "Experimental Physics",
    weight: 1,
    percentage: 1.67,
    aliases: ["Experimental Skills"],
  },
  {
    topic: "Oscillations",
    weight: 1,
    percentage: 1.67,
    aliases: ["Simple Harmonic Motion", "SHM"],
  },
  {
    topic: "Alternating Current",
    weight: 1,
    percentage: 1.67,
    aliases: ["AC", "Alternating Currents"],
  },
  { topic: "Vectors", weight: 1, percentage: 1.67, aliases: [] },
  { topic: "Vector Algebra", weight: 1, percentage: 1.67, aliases: [] },
];

// ---------------------------------------------------------------------------
// JEE MAIN — CHEMISTRY (60 Questions)
// ---------------------------------------------------------------------------
const JEE_MAIN_CHEMISTRY: ExamTopicWeightRule[] = [
  { topic: "Coordination Compounds", weight: 7, percentage: 11.67, aliases: [] },
  {
    topic: "The p-Block Elements",
    weight: 5,
    percentage: 8.33,
    aliases: ["p-Block Elements", "p Block Elements"],
  },
  {
    topic: "Haloalkanes and Haloarenes",
    weight: 4,
    percentage: 6.67,
    aliases: ["Haloalkanes & Haloarenes"],
  },
  {
    topic: "Organic Chemistry - GOC",
    weight: 4,
    percentage: 6.67,
    aliases: [
      "GOC",
      "General Organic Chemistry",
      "Organic Chemistry - Some Basic Principles",
    ],
  },
  {
    topic: "Aldehydes, Ketones and Carboxylic Acids",
    weight: 4,
    percentage: 6.67,
    aliases: [
      "Aldehydes and Ketones",
      "Aldehydes, Ketones & Carboxylic Acids",
    ],
  },
  {
    topic: "d and f Block Elements",
    weight: 4,
    percentage: 6.67,
    aliases: [
      "d & f Block Elements",
      "d & f Block",
      "The d- and f-Block Elements",
    ],
  },
  {
    topic: "Some Basic Concepts of Chemistry",
    weight: 3,
    percentage: 5.0,
    aliases: ["Basic Concepts", "Basic Concepts of Chemistry", "Mole Concept"],
  },
  {
    topic: "Alcohols, Phenols and Ethers",
    weight: 3,
    percentage: 5.0,
    aliases: ["Alcohols/Phenols/Ethers", "Alcohols, Phenols & Ethers"],
  },
  { topic: "Biomolecules", weight: 3, percentage: 5.0, aliases: [] },
  { topic: "Hydrocarbons", weight: 2, percentage: 3.33, aliases: [] },
  { topic: "Solutions", weight: 2, percentage: 3.33, aliases: [] },
  { topic: "Electrochemistry", weight: 2, percentage: 3.33, aliases: [] },
  {
    topic: "Chemical Bonding",
    weight: 2,
    percentage: 3.33,
    aliases: ["Chemical Bonding and Molecular Structure"],
  },
  {
    topic: "Classification of Elements and Periodicity",
    weight: 2,
    percentage: 3.33,
    aliases: [
      "Periodic Properties",
      "Classification of Elements and Periodicity in Properties",
      "Periodicity",
    ],
  },
  {
    topic: "Chemical Equilibrium",
    weight: 1,
    percentage: 1.67,
    aliases: ["Equilibrium"],
  },
  { topic: "Ionic Equilibrium", weight: 1, percentage: 1.67, aliases: [] },
  {
    topic: "Redox Reactions",
    weight: 1,
    percentage: 1.67,
    aliases: ["Redox"],
  },
  {
    topic: "Thermodynamics",
    weight: 1,
    percentage: 1.67,
    aliases: ["Chemical Thermodynamics"],
  },
  {
    topic: "Organic Chemistry - IUPAC",
    weight: 1,
    percentage: 1.67,
    aliases: ["IUPAC Nomenclature", "IUPAC"],
  },
  {
    topic: "Structure of Atom",
    weight: 1,
    percentage: 1.67,
    aliases: ["Atomic Structure"],
  },
  { topic: "Hydrogen", weight: 1, percentage: 1.67, aliases: [] },
  { topic: "Chemical Kinetics", weight: 1, percentage: 1.67, aliases: [] },
  { topic: "Polymers", weight: 1, percentage: 1.67, aliases: [] },
  { topic: "Amines", weight: 1, percentage: 1.67, aliases: [] },
  {
    topic: "The Solid State",
    weight: 1,
    percentage: 1.67,
    aliases: ["Solid State"],
  },
  {
    topic: "Metallurgy",
    weight: 1,
    percentage: 1.67,
    aliases: ["General Principles and Processes of Isolation of Elements"],
  },
  {
    topic: "The s-Block Elements",
    weight: 1,
    percentage: 1.67,
    aliases: ["s-Block Elements", "s Block Elements"],
  },
];

// ---------------------------------------------------------------------------
// JEE MAIN — MATHEMATICS (60 Questions)
// ---------------------------------------------------------------------------
const JEE_MAIN_MATHEMATICS: ExamTopicWeightRule[] = [
  {
    topic: "Definite Integration",
    weight: 5,
    percentage: 8.33,
    aliases: ["Definite Integrals", "Integrals"],
  },
  {
    topic: "Three Dimensional Geometry",
    weight: 4,
    percentage: 6.67,
    aliases: ["3D Geometry", "Three-Dimensional Geometry"],
  },
  {
    topic: "Relations and Functions",
    weight: 4,
    percentage: 6.67,
    aliases: ["Relations & Functions"],
  },
  { topic: "Differential Equations", weight: 4, percentage: 6.67, aliases: [] },
  {
    topic: "Vector Algebra",
    weight: 4,
    percentage: 6.67,
    aliases: ["Vectors"],
  },
  {
    topic: "Sequences and Series",
    weight: 4,
    percentage: 6.67,
    aliases: ["Sequence and Series", "Sequences & Series"],
  },
  {
    topic: "Complex Numbers",
    weight: 3,
    percentage: 5.0,
    aliases: ["Complex Numbers and Quadratic Equations"],
  },
  { topic: "Binomial Theorem", weight: 3, percentage: 5.0, aliases: [] },
  {
    topic: "Permutations and Combinations",
    weight: 3,
    percentage: 5.0,
    aliases: ["Permutations & Combinations", "P&C"],
  },
  {
    topic: "Continuity and Differentiability",
    weight: 3,
    percentage: 5.0,
    aliases: ["Continuity & Differentiability"],
  },
  {
    topic: "Trigonometry",
    weight: 3,
    percentage: 5.0,
    aliases: ["Trigonometric Functions", "Inverse Trigonometric Functions"],
  },
  { topic: "Ellipse", weight: 3, percentage: 5.0, aliases: ["Conic Sections"] },
  { topic: "Statistics", weight: 2, percentage: 3.33, aliases: [] },
  { topic: "Circles", weight: 2, percentage: 3.33, aliases: ["Circle"] },
  { topic: "Matrices", weight: 2, percentage: 3.33, aliases: [] },
  { topic: "Determinants", weight: 2, percentage: 3.33, aliases: [] },
  {
    topic: "Applications of Derivatives",
    weight: 2,
    percentage: 3.33,
    aliases: ["Application of Derivatives", "AOD"],
  },
  { topic: "Straight Lines", weight: 2, percentage: 3.33, aliases: [] },
  { topic: "Probability", weight: 1, percentage: 1.67, aliases: [] },
  {
    topic: "Limits",
    weight: 1,
    percentage: 1.67,
    aliases: ["Limits and Derivatives", "Limits and Continuity"],
  },
  {
    topic: "Matrices and Determinants",
    weight: 1,
    percentage: 1.67,
    aliases: ["Matrices & Determinants"],
  },
  { topic: "Mathematical Reasoning", weight: 1, percentage: 1.67, aliases: [] },
  {
    topic: "Heights and Distances",
    weight: 1,
    percentage: 1.67,
    aliases: ["Heights & Distances"],
  },
];

// ---------------------------------------------------------------------------
// NEET — PHYSICS (50 Questions via Largest-Remainder Allocation)
// ---------------------------------------------------------------------------
const NEET_PHYSICS: ExamTopicWeightRule[] = [
  { topic: "Current Electricity", weight: 4.3, percentage: 8.7, aliases: [] },
  {
    topic: "Alternating Current",
    weight: 3.3,
    percentage: 6.7,
    aliases: ["AC", "Alternating Currents"],
  },
  {
    topic: "Moving Charges and Magnetism",
    weight: 3.3,
    percentage: 6.7,
    aliases: ["Moving Charges & Magnetism", "Magnetic Effects of Current"],
  },
  {
    topic: "Electrostatics",
    weight: 3.0,
    percentage: 6.0,
    aliases: ["Electric Charges and Fields"],
  },
  {
    topic: "Ray Optics",
    weight: 3.0,
    percentage: 6.0,
    aliases: ["Ray Optics and Optical Instruments", "Geometrical Optics"],
  },
  {
    topic: "Kinematics",
    weight: 3.0,
    percentage: 6.0,
    aliases: ["Motion in a Straight Line", "Motion in a Plane"],
  },
  {
    topic: "Oscillations",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Simple Harmonic Motion", "SHM"],
  },
  {
    topic: "Semiconductors",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Semiconductor Electronics", "Electronic Devices"],
  },
  { topic: "Gravitation", weight: 2.0, percentage: 4.0, aliases: [] },
  { topic: "Nuclei", weight: 2.0, percentage: 4.0, aliases: ["Nuclear Physics"] },
  {
    topic: "Dual Nature of Radiation",
    weight: 2.0,
    percentage: 4.0,
    aliases: [
      "Dual Nature of Radiation and Matter",
      "Dual Nature of Matter and Radiation",
    ],
  },
  {
    topic: "Laws of Motion",
    weight: 1.7,
    percentage: 3.3,
    aliases: ["Newton's Laws of Motion", "NLM"],
  },
  {
    topic: "Capacitance",
    weight: 1.7,
    percentage: 3.3,
    aliases: ["Electrostatic Potential and Capacitance", "Capacitors"],
  },
  {
    topic: "Mechanical Properties of Fluids",
    weight: 1.7,
    percentage: 3.3,
    aliases: ["Fluid Mechanics", "Properties of Fluids"],
  },
  {
    topic: "Electromagnetic Waves",
    weight: 1.7,
    percentage: 3.3,
    aliases: ["EM Waves"],
  },
  {
    topic: "Units & Measurements",
    weight: 1.2,
    aliases: ["Units and Dimensions", "Units and Measurements"],
  },
  {
    topic: "Rotational Motion",
    weight: 1.2,
    aliases: ["System of Particles and Rotational Motion"],
  },
  { topic: "Wave Optics", weight: 1.2, aliases: [] },
  {
    topic: "Kinetic Theory of Gases",
    weight: 1.2,
    aliases: ["Kinetic Theory", "KTG"],
  },
  { topic: "Logic Gates", weight: 1.2, aliases: ["Digital Electronics"] },
  {
    topic: "Work/Energy/Power",
    weight: 1.2,
    aliases: ["Work, Energy and Power", "Work Energy and Power"],
  },
  {
    topic: "EMI",
    weight: 1.2,
    aliases: ["Electromagnetic Induction"],
  },
  { topic: "Atoms", weight: 1.2, aliases: ["Atomic Physics"] },
];

// ---------------------------------------------------------------------------
// NEET — CHEMISTRY (50 Questions via Largest-Remainder Allocation)
// ---------------------------------------------------------------------------
const NEET_CHEMISTRY: ExamTopicWeightRule[] = [
  {
    topic: "p-Block Elements",
    weight: 3.7,
    percentage: 7.3,
    aliases: ["The p-Block Elements", "p Block Elements"],
  },
  {
    topic: "Aldehydes and Ketones",
    weight: 3.3,
    percentage: 6.7,
    aliases: ["Aldehydes, Ketones and Carboxylic Acids"],
  },
  {
    topic: "Chemical Bonding",
    weight: 2.7,
    percentage: 5.3,
    aliases: ["Chemical Bonding and Molecular Structure"],
  },
  { topic: "Hydrocarbons", weight: 2.3, percentage: 4.7, aliases: [] },
  {
    topic: "Alcohols/Phenols/Ethers",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Alcohols, Phenols and Ethers"],
  },
  { topic: "Chemical Kinetics", weight: 2.0, percentage: 4.0, aliases: [] },
  { topic: "Coordination Compounds", weight: 2.0, percentage: 4.0, aliases: [] },
  {
    topic: "States of Matter",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Gaseous State"],
  },
  {
    topic: "Solid State",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["The Solid State"],
  },
  {
    topic: "Atomic Structure",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Structure of Atom"],
  },
  {
    topic: "Haloalkanes & Haloarenes",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Haloalkanes and Haloarenes"],
  },
  {
    topic: "d & f Block Elements",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["d and f Block Elements", "d & f Block", "The d- and f-Block Elements"],
  },
  { topic: "Electrochemistry", weight: 2.0, percentage: 4.0, aliases: [] },
  { topic: "Amines", weight: 1.7, percentage: 3.3, aliases: [] },
  {
    topic: "s-Block Elements",
    weight: 1.7,
    percentage: 3.3,
    aliases: ["The s-Block Elements"],
  },
  {
    topic: "General Organic Chemistry",
    weight: 1.7,
    percentage: 3.3,
    aliases: ["Organic Chemistry - GOC", "GOC"],
  },
  {
    topic: "Metallurgy",
    weight: 1.15,
    aliases: ["General Principles and Processes of Isolation of Elements"],
  },
  {
    topic: "Thermodynamics",
    weight: 1.15,
    aliases: ["Chemical Thermodynamics"],
  },
  { topic: "Surface Chemistry", weight: 1.15, aliases: [] },
  { topic: "Environmental Chemistry", weight: 1.15, aliases: [] },
  {
    topic: "Basic Concepts",
    weight: 1.15,
    aliases: ["Some Basic Concepts of Chemistry", "Mole Concept"],
  },
  {
    topic: "Periodic Properties",
    weight: 1.15,
    aliases: ["Classification of Elements and Periodicity"],
  },
  {
    topic: "Everyday Life",
    weight: 1.15,
    aliases: ["Chemistry in Everyday Life"],
  },
  { topic: "Redox", weight: 1.15, aliases: ["Redox Reactions"] },
  { topic: "Solutions", weight: 1.15, aliases: [] },
  { topic: "Ionic Equilibrium", weight: 1.15, aliases: [] },
  { topic: "Hydrogen", weight: 1.15, aliases: [] },
  { topic: "Polymers", weight: 1.15, aliases: [] },
  { topic: "Biomolecules", weight: 1.15, aliases: [] },
];

// ---------------------------------------------------------------------------
// NEET — BOTANY (50 Questions via Largest-Remainder Allocation)
// ---------------------------------------------------------------------------
const NEET_BOTANY: ExamTopicWeightRule[] = [
  {
    topic: "Biotechnology",
    weight: 5.0,
    percentage: 10.0,
    aliases: [
      "Biotechnology: Principles and Processes",
      "Biotechnology and its Applications",
    ],
  },
  {
    topic: "Molecular Basis of Inheritance",
    weight: 4.0,
    percentage: 8.0,
    aliases: [],
  },
  {
    topic: "Sexual Reproduction in Flowering Plants",
    weight: 3.3,
    percentage: 6.7,
    aliases: ["Reproduction in Flowering Plants"],
  },
  {
    topic: "Anatomy of Flowering Plants",
    weight: 3.3,
    percentage: 6.7,
    aliases: ["Plant Anatomy"],
  },
  {
    topic: "Plant Growth and Development",
    weight: 3.0,
    percentage: 6.0,
    aliases: ["Plant Growth & Development"],
  },
  { topic: "Ecosystem", weight: 3.0, percentage: 6.0, aliases: [] },
  {
    topic: "Cell Cycle & Division",
    weight: 3.0,
    percentage: 6.0,
    aliases: ["Cell Cycle and Cell Division"],
  },
  { topic: "Plant Kingdom", weight: 3.0, percentage: 6.0, aliases: [] },
  {
    topic: "Genetics",
    weight: 2.7,
    percentage: 5.3,
    aliases: ["Principles of Inheritance and Variation"],
  },
  {
    topic: "Morphology of Flowering Plants",
    weight: 2.7,
    percentage: 5.3,
    aliases: ["Plant Morphology"],
  },
  {
    topic: "Photosynthesis in Higher Plants",
    weight: 2.3,
    percentage: 4.7,
    aliases: ["Photosynthesis"],
  },
  { topic: "Biomolecules", weight: 2.0, percentage: 4.0, aliases: [] },
  {
    topic: "Biodiversity & Conservation",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Biodiversity and Conservation"],
  },
  {
    topic: "Transport in Plants",
    weight: 2.0,
    percentage: 4.0,
    aliases: [],
  },
  { topic: "Respiration in Plants", weight: 1.5, aliases: [] },
  { topic: "Mineral Nutrition", weight: 1.5, aliases: [] },
  {
    topic: "Cell: Unit of Life",
    weight: 1.5,
    aliases: ["Cell: The Unit of Life", "Cell Unit of Life"],
  },
  {
    topic: "Organisms & Populations",
    weight: 1.5,
    aliases: ["Organisms and Populations"],
  },
];

// ---------------------------------------------------------------------------
// NEET — ZOOLOGY (50 Questions via Largest-Remainder Allocation)
// ---------------------------------------------------------------------------
const NEET_ZOOLOGY: ExamTopicWeightRule[] = [
  {
    topic: "Structural Organisation in Animals",
    weight: 4.3,
    percentage: 8.7,
    aliases: ["Structural Organization in Animals", "Animal Tissues"],
  },
  {
    topic: "Molecular Basis of Inheritance",
    weight: 4.0,
    percentage: 8.0,
    aliases: [],
  },
  {
    topic: "Biotechnology",
    weight: 3.7,
    percentage: 7.3,
    aliases: [
      "Biotechnology: Principles and Processes",
      "Biotechnology and its Applications",
    ],
  },
  { topic: "Animal Kingdom", weight: 3.0, percentage: 6.0, aliases: [] },
  { topic: "Reproductive Health", weight: 2.7, percentage: 5.3, aliases: [] },
  { topic: "Human Reproduction", weight: 2.7, percentage: 5.3, aliases: [] },
  {
    topic: "Locomotion & Movement",
    weight: 2.3,
    percentage: 4.7,
    aliases: ["Locomotion and Movement"],
  },
  {
    topic: "Cell Cycle & Division",
    weight: 2.3,
    percentage: 4.7,
    aliases: ["Cell Cycle and Cell Division"],
  },
  {
    topic: "Digestion",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Digestion and Absorption"],
  },
  {
    topic: "Breathing",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Breathing and Exchange of Gases"],
  },
  {
    topic: "Human Health & Disease",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Human Health and Disease", "Human Health and Diseases"],
  },
  {
    topic: "Body Fluids",
    weight: 2.0,
    percentage: 4.0,
    aliases: ["Body Fluids and Circulation"],
  },
  { topic: "Biomolecules", weight: 2.0, percentage: 4.0, aliases: [] },
  {
    topic: "Genetics",
    weight: 1.66,
    aliases: ["Principles of Inheritance and Variation"],
  },
  {
    topic: "Excretory Products",
    weight: 1.66,
    aliases: ["Excretory Products and their Elimination"],
  },
  {
    topic: "Organisms & Populations",
    weight: 1.66,
    aliases: ["Organisms and Populations"],
  },
  {
    topic: "Chemical Coordination",
    weight: 1.66,
    aliases: ["Chemical Coordination and Integration"],
  },
  { topic: "Evolution", weight: 1.66, aliases: [] },
  {
    topic: "Food Production",
    weight: 1.66,
    aliases: ["Strategies for Enhancement in Food Production"],
  },
  {
    topic: "Cell: Unit of Life",
    weight: 1.66,
    aliases: ["Cell: The Unit of Life", "Cell Unit of Life"],
  },
  { topic: "Environmental Issues", weight: 1.66, aliases: [] },
  {
    topic: "Neural Control",
    weight: 1.66,
    aliases: ["Neural Control and Coordination"],
  },
];

// ---------------------------------------------------------------------------
// Extensible Exam Weightage Registry (CUET and others can be added here later)
// ---------------------------------------------------------------------------
export const EXAM_PAPER_RULES: ExamSubjectWeightRule[] = [
  {
    examKey: "JEE_MAIN",
    examLabel: "JEE Main",
    mainCategory: "Engineering",
    subject: "Physics",
    subjectAliases: ["Physics"],
    targetTotal: 60,
    usesWeightedAllocation: false,
    topics: JEE_MAIN_PHYSICS,
  },
  {
    examKey: "JEE_MAIN",
    examLabel: "JEE Main",
    mainCategory: "Engineering",
    subject: "Chemistry",
    subjectAliases: ["Chemistry"],
    targetTotal: 60,
    usesWeightedAllocation: false,
    topics: JEE_MAIN_CHEMISTRY,
  },
  {
    examKey: "JEE_MAIN",
    examLabel: "JEE Main",
    mainCategory: "Engineering",
    subject: "Mathematics",
    subjectAliases: ["Mathematics", "Maths"],
    targetTotal: 60,
    usesWeightedAllocation: false,
    topics: JEE_MAIN_MATHEMATICS,
  },
  {
    examKey: "NEET",
    examLabel: "NEET",
    mainCategory: "Medical",
    subject: "Physics",
    subjectAliases: ["Physics"],
    targetTotal: 50,
    usesWeightedAllocation: true,
    topics: NEET_PHYSICS,
  },
  {
    examKey: "NEET",
    examLabel: "NEET",
    mainCategory: "Medical",
    subject: "Chemistry",
    subjectAliases: ["Chemistry"],
    targetTotal: 50,
    usesWeightedAllocation: true,
    topics: NEET_CHEMISTRY,
  },
  {
    examKey: "NEET",
    examLabel: "NEET",
    mainCategory: "Medical",
    subject: "Botany",
    subjectAliases: ["Botany"],
    targetTotal: 50,
    usesWeightedAllocation: true,
    topics: NEET_BOTANY,
  },
  {
    examKey: "NEET",
    examLabel: "NEET",
    mainCategory: "Medical",
    subject: "Zoology",
    subjectAliases: ["Zoology"],
    targetTotal: 50,
    usesWeightedAllocation: true,
    topics: NEET_ZOOLOGY,
  },
];

export function resolveExamKeyFromTest(
  mainCategory: TestPaper["mainCategory"],
  examSubCategory: string
): "JEE_MAIN" | "NEET" | null {
  const sub = normalizeRuleLabel(examSubCategory);
  if (mainCategory === "Engineering" && sub.includes("jee") && sub.includes("main")) {
    return "JEE_MAIN";
  }
  if (mainCategory === "Medical" && sub.includes("neet")) {
    return "NEET";
  }
  return null;
}

export function resolveExamSubjectRule(
  mainCategory: TestPaper["mainCategory"],
  examSubCategory: string,
  subject: string
): ExamSubjectWeightRule | null {
  const examKey = resolveExamKeyFromTest(mainCategory, examSubCategory);
  if (!examKey) return null;

  const normSub = normalizeRuleLabel(subject);
  if (!normSub) return null;

  return (
    EXAM_PAPER_RULES.find(
      (rule) =>
        rule.examKey === examKey &&
        rule.mainCategory === mainCategory &&
        (normalizeRuleLabel(rule.subject) === normSub ||
          rule.subjectAliases.some((al) => normalizeRuleLabel(al) === normSub))
    ) ?? null
  );
}
