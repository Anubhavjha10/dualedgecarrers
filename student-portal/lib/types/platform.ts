export type UserRole = "student" | "admin";

export type StreamType =
  | "Engineering"
  | "Medical"
  | "Both"
  | "Technical Certifications";

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  whatsapp: string;
  role: UserRole;
  interestedStream: StreamType;
  isActive: boolean;
  createdAt: string;
}

export interface StudentProfile {
  userId: string;
  fullName: string;
  email: string;
  mobile: string;
  whatsapp: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "";
  category: string;
  parentName: string;
  parentPhone: string;
  domicileState: string;
  cityAndAddress: string;
  academicStatus: string;
  board: string;
  schoolName: string;
  tenthPercentage: string;
  twelfthPercentage: string;
  physicsMarks: string;
  chemistryMarks: string;
  mathematicsMarks: string;
  biologyMarks: string;
  stream: string;
  preferredExams: string[];
}

export type ApplicationStatus =
  | "Submitted"
  | "Under Review"
  | "Counselor Assigned"
  | "Documents Required"
  | "Counseling In Progress"
  | "Admission Guidance Completed"
  | "Closed";

export interface ApplicationTimelineEvent {
  status: ApplicationStatus;
  date: string;
  note: string;
}

export interface AdmissionApplication {
  id: string;
  referenceNumber: string;
  studentId: string;
  studentName: string;
  stream: string;
  targetExams: string[];
  packages: string[];
  certifications: string[];
  targetSegment: string;
  annualFeeBudget: string;
  status: ApplicationStatus;
  assignedCounselor: string;
  priority: "Hot" | "Warm" | "Nurture";
  internalNotes?: string;
  followUpDate?: string;
  submittedAt: string;
  lastUpdated: string;
  timeline: ApplicationTimelineEvent[];
}

export interface Inquiry {
  id: string;
  studentId: string;
  studentName: string;
  studentPhone: string;
  applicationType: "Engineering" | "Medical" | "Technical" | "General";
  selectedCourse: string;
  message: string;
  submissionDate: string;
  currentStatus: ApplicationStatus;
  assignedCounselor: string;
  lastUpdated: string;
  followUpDate?: string;
  internalNotes?: string;
}

export type CourseMainCategory = "Engineering" | "Medical" | "Technical";

export interface Course {
  id: string;
  slug: string;
  title: string;
  category: CourseMainCategory;
  subCategory: string;
  shortDescription: string;
  overview: string;
  thumbnail: string;
  duration: string;
  includedSubjects: string[];
  syllabus: string[];
  learningOutcomes: string[];
  testPapersCount: number;
  originalPrice: number;
  discountedPrice: number;
  isFeatured: boolean;
  isPublished: boolean;
  isArchived?: boolean;
}

export interface CoursePackage {
  id: string;
  title: string;
  category: CourseMainCategory | "All";
  description: string;
  includedCourseIds: string[];
  includedTestIds: string[];
  duration: string;
  originalPrice: number;
  discountedPrice: number;
  isFeatured: boolean;
  isPublished: boolean;
}

export type TestDifficulty = "Easy" | "Moderate" | "Hard";

export interface TestQuestion {
  id: string;
  testPaperId?: string;
  subject: string;
  topic: string;
  difficulty: TestDifficulty;
  questionText: string;
  questionImage?: string;
  options: [string, string, string, string];
  correctOptionIndex: number; // NEVER exposed to students before submission
  explanation: string;
  marks: number;
  negativeMarks: number;
}

export type PublicTestQuestion = Omit<
  TestQuestion,
  "correctOptionIndex" | "explanation"
>;

export interface TestPaper {
  id: string;
  slug: string;
  title: string;
  mainCategory: "Engineering" | "Medical" | "Other";
  examCategory: string;
  examYear: string;
  subject: string;
  totalQuestions: number;
  maxMarks: number;
  durationMinutes: number;
  difficulty: TestDifficulty;
  price: number;
  isFree: boolean;
  isPublished: boolean;
  isFeatured?: boolean;
  isArchived?: boolean;
  instructions: string[];
  questionIds: string[];
}

export interface TestSeriesBundle {
  id: string;
  title: string;
  category: "Engineering" | "Medical";
  description: string;
  testPaperIds: string[];
  originalPrice: number;
  discountedPrice: number;
  isPublished: boolean;
}

export interface TestAttempt {
  id: string;
  studentId: string;
  testPaperId: string;
  testTitle: string;
  examCategory: string;
  submittedAt: string;
  timeTakenSeconds: number;
  answers: Record<string, number | null>;
}

export interface QuestionEvaluation {
  questionId: string;
  questionText: string;
  subject: string;
  options: [string, string, string, string];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  isUnanswered: boolean;
  marksAwarded: number;
  explanation: string;
}

export type ExamViolationReason =
  | "FULLSCREEN_EXIT"
  | "TAB_SWITCH"
  | "WINDOW_BLUR"
  | "VISIBILITY_HIDDEN"
  | "NAVIGATION_AWAY"
  | "SCREEN_SHARE_DETECTED"
  | "EXTENSION_INTERFERENCE";

export interface ExamViolationRecord {
  violationNumber: number;
  reason: ExamViolationReason;
  reasonLabel: string;
  occurredAt: string;
  graceDurationSeconds: number;
  recoveredWithinGrace: boolean;
  recoveredAt?: string;
  triggeredAutoSubmit: boolean;
}

export type TestSubmissionStatus = "Completed" | "Cheating Detected";

export interface TestResult {
  id: string;
  attemptId: string;
  studentId: string;
  studentName?: string;
  testPaperId: string;
  testTitle: string;
  examCategory: string;
  score: number;
  maxMarks: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracyPercentage: number;
  timeTakenSeconds: number;
  submittedAt: string;
  status?: TestSubmissionStatus;
  cheatingAttempts?: number;
  finalViolationReason?: string;
  autoSubmitted?: boolean;
  violations?: ExamViolationRecord[];
  evaluations: QuestionEvaluation[];
}

export type OrderStatus =
  | "Pending"
  | "Payment Successful"
  | "Failed"
  | "Refunded";

export interface OrderItem {
  id: string;
  itemType: "course" | "test_paper" | "test_series" | "package";
  title: string;
  price: number;
  thumbnail?: string;
  details?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  gateway: "razorpay" | "demo";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amount: number;
  status: OrderStatus;
  verifiedByBackend: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  studentId: string;
  studentName: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  couponCode?: string;
  status: OrderStatus;
  payment: Payment;
  createdAt: string;
  isDemoOrder: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  discountPercent: number;
  description: string;
  isActive: boolean;
  expiryDate: string;
}

export interface PlatformNotification {
  id: string;
  title: string;
  message: string;
  category: "Exam Alert" | "Counseling" | "Test Series" | "System";
  date: string;
  isRead: boolean;
}

export interface WebsiteContentConfig {
  announcementBanner: string;
  showAnnouncement: boolean;
  promoTitle: string;
  promoSubtitle: string;
  featuredCourseIds: string[];
  featuredTestIds: string[];
  featuredPackageIds: string[];
}
