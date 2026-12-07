import type { StudentProfile, WebsiteContentConfig } from "@/lib/types/platform";

export const ENGINEERING_SUBCATEGORIES = [
  "JEE Main",
  "JEE Advanced",
  "BITSAT",
  "VITEEE",
  "MET",
  "COMEDK",
  "MHT-CET",
  "WBJEE",
  "SRMJEEE",
  "KIITEE",
];

export const MEDICAL_SUBCATEGORIES = [
  "NEET UG",
  "AIIMS Preparation",
  "Biology Preparation",
  "Physics Preparation",
  "Chemistry Preparation",
];

export const TECHNICAL_SUBCATEGORIES = [
  "Python for AI & ML",
  "Core Java",
  "Advanced Java",
  "MATLAB",
  "Superlog & Hardware Verification",
  "Applied AI & GenAI",
];

export const DEFAULT_TEST_CATEGORIES: {
  Engineering: string[];
  Medical: string[];
  Other: string[];
} = {
  Engineering: [
    "JEE Main Previous Year Papers",
    "JEE Advanced Previous Year Papers",
    "BITSAT Mock Tests",
    "VITEEE Mock Tests",
    "MET Mock Tests",
    "COMEDK Mock Tests",
    "MHT-CET Mock Tests",
    "WBJEE Mock Tests",
  ],
  Medical: [
    "NEET Previous Year Papers",
    "NEET Full Mock Tests",
    "NEET Physics Tests",
    "NEET Chemistry Tests",
    "NEET Biology Tests",
  ],
  Other: ["Foundation Scholarship & Aptitude"],
};

export const EMPTY_STUDENT_PROFILE: StudentProfile = {
  userId: "",
  fullName: "",
  email: "",
  mobile: "",
  whatsapp: "",
  dateOfBirth: "",
  gender: "",
  category: "",
  parentName: "",
  parentPhone: "",
  domicileState: "",
  cityAndAddress: "",
  academicStatus: "",
  board: "",
  schoolName: "",
  tenthPercentage: "",
  twelfthPercentage: "",
  physicsMarks: "",
  chemistryMarks: "",
  mathematicsMarks: "",
  biologyMarks: "",
  stream: "Undecided",
  preferredExams: [],
};

export const DEFAULT_WEBSITE_CONTENT: WebsiteContentConfig = {
  announcementBanner: "",
  showAnnouncement: false,
  promoTitle: "Zero Missed Opportunities.",
  promoSubtitle: "Your Career. Your Edge. Our Guidance.",
  featuredCourseIds: [],
  featuredTestIds: [],
  featuredPackageIds: [],
};
