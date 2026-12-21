import type { StudentProfile, WebsiteContentConfig } from "@/lib/types/platform";

export const EMPTY_TEST_CATEGORIES: {
  Engineering: string[];
  Medical: string[];
  Other: string[];
} = {
  Engineering: [],
  Medical: [],
  Other: [],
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
