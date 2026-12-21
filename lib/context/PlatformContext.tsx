"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type {
  AdmissionApplication,
  ApplicationStatus,
  Coupon,
  Course,
  CourseMainCategory,
  CoursePackage,
  ExamViolationRecord,
  Inquiry,
  Order,
  OrderItem,
  PlatformNotification,
  StreamType,
  StudentProfile,
  TestPaper,
  TestQuestion,
  TestResult,
  TestSeriesBundle,
  TestSubmissionStatus,
  User,
  WebsiteContentConfig,
} from "@/lib/types/platform";
import {
  buildQuestionDuplicateKey,
  normalizeQuestionText,
} from "@/lib/utils/question-csv";
import type { BackendTestQuestionResponse } from "@/lib/services/platform-api";
import {
  loadResultSecurityArchive,
  saveResultSecurityMetadata,
} from "@/lib/services/exam-security";
import {
  DEFAULT_WEBSITE_CONTENT,
  EMPTY_COURSE_SUBCATEGORIES,
  EMPTY_STUDENT_PROFILE,
  EMPTY_TEST_CATEGORIES,
} from "@/lib/data/platform-defaults";
import { gradeTestSubmission } from "@/lib/services/backend-adapters";
import { ApiClientError } from "@/lib/services/api-client";
import {
  AUTH_CHANGED_EVENT,
  clearAuthSession,
  getRefreshToken,
  getStoredAuthSession,
  saveAuthSession,
} from "@/lib/services/auth-storage";
import {
  type AddAcademicRecordPayload,
  type BackendAcademicRecordResponse,
  type BackendApplicationServiceResponse,
  type BackendCourseSubCategoryResponse,
  type BackendOrderResponse,
  type BackendStudentProfileResponse,
  type BackendUserRole,
  type UpsertStudentProfilePayload,
  addAcademicRecordApi,
  createEnquiryApi,
  createOrderApi,
  createStudentApplicationApi,
  createStudentProfileApi,
  deleteAcademicRecordApi,
  getAcademicRecordsApi,
  getAllOrdersApi,
  getApplicationServicesApi,
  getApplicationsByStudentApi,
  getCurrentUserApi,
  getEnquiriesApi,
  getStudentProfileByUserIdApi,
  getUserNotificationsApi,
  getUserOrdersApi,
  getUsersByRoleApi,
  loginApi,
  logoutApi,
  mapAppStatusToBackendEnquiryStatus,
  mapBackendApplicationToFrontend,
  mapBackendEnquiryToFrontend,
  mapBackendNotificationToFrontend,
  mapBackendOrderToFrontend,
  mapBackendProfileToFrontend,
  mapBackendUserToFrontend,
  mapCategoryToBackendNotificationType,
  mapFrontendApplicationTypeToEnquiryType,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  registerStudentApi,
  sendNotificationApi,
  updateEnquiryStatusApi,
  updateUserStatusApi,
  upsertStudentProfileByUserIdApi,
  bulkImportQuestionsWithSummaryApi,
  createQuestionApi,
  createTestPaperApi,
  createTestSeriesApi,
  deleteQuestionApi,
  deleteTestPaperApi,
  getCouponsApi,
  getMyTestResultsApi,
  getQuestionsApi,
  getTestPapersApi,
  getTestSeriesApi,
  mapBackendCouponToFrontend,
  mapBackendQuestionToFrontend,
  mapBackendTestPaperToFrontend,
  mapBackendTestResultToFrontend,
  mapBackendTestSeriesToFrontend,
  submitTestAttemptApi,
  updateCouponStatusApi,
  updateQuestionApi,
  updateTestPaperApi,
  updateTestSeriesApi,
  upsertCouponApi,
  addCourseSubCategoryApi,
  createCoursePackageApi,
  createTrainingCourseApi,
  deleteCouponApi,
  deleteCoursePackageApi,
  deleteCourseSubCategoryApi,
  deleteTrainingCourseApi,
  getCoursePackagesApi,
  getCourseSubCategoriesApi,
  getTrainingCoursesApi,
  mapBackendCoursePackageToFrontend,
  mapBackendSubCategoriesToRecord,
  mapBackendTrainingCourseToFrontend,
  mapCourseMainCategoryFromBackend,
  updateCoursePackageApi,
  updateTrainingCourseApi,
} from "@/lib/services/platform-api";

export interface BulkImportQuestionsSummary {
  totalRows: number;
  addedCount: number;
  skippedCount: number;
  reusedCount: number;
  inserted: TestQuestion[];
  existingQuestionIds: string[];
  matchedQuestions: TestQuestion[];
  skippedQuestions: Array<{ subject: string; questionText: string }>;
}

interface PlatformContextValue {
  // Auth (Spring Security JWT + Refresh Token)
  currentUser: User | null;
  authHydrated: boolean;
  loginWithBackend: (payload: {
    identifier: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<{ user: User; backendRole: BackendUserRole }>;
  signupStudentWithBackend: (payload: {
    fullName: string;
    email: string;
    mobile: string;
    whatsapp: string;
    password: string;
    interestedStream: StreamType;
  }) => Promise<User>;
  logout: () => void;

  // Student Profile, Academic Records & Applications
  studentProfile: StudentProfile;
  backendStudentProfile: BackendStudentProfileResponse | null;
  academicRecords: BackendAcademicRecordResponse[];
  applicationServices: BackendApplicationServiceResponse[];
  updateStudentProfile: (updates: Partial<StudentProfile>) => void;
  saveStudentProfileToBackend: (
    payload: UpsertStudentProfilePayload
  ) => Promise<BackendStudentProfileResponse>;
  addAcademicRecordToBackend: (
    payload: AddAcademicRecordPayload
  ) => Promise<BackendAcademicRecordResponse>;
  deleteAcademicRecordToBackend: (recordId: string) => Promise<void>;
  students: User[];
  toggleStudentActive: (studentId: string) => void;
  applications: AdmissionApplication[];
  submitStudentApplication: (
    payload: Omit<
      AdmissionApplication,
      | "id"
      | "referenceNumber"
      | "studentId"
      | "status"
      | "assignedCounselor"
      | "priority"
      | "submittedAt"
      | "lastUpdated"
      | "timeline"
    >
  ) => AdmissionApplication;
  submitStudentApplicationToBackend: (payload: {
    applicationServiceId?: string;
    examSession?: string;
    stream: string;
    targetExams: string[];
    packages: string[];
    certifications: string[];
    targetSegment: string;
    annualFeeBudget: string;
    notes: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  }) => Promise<string>;
  updateApplicationAdmin: (
    id: string,
    updates: {
      status?: ApplicationStatus;
      assignedCounselor?: string;
      priority?: "Hot" | "Warm" | "Nurture";
      internalNotes?: string;
      followUpDate?: string;
    }
  ) => void;

  // Inquiries
  inquiries: Inquiry[];
  addInquiry: (payload: {
    applicationType: "Engineering" | "Medical" | "Technical" | "General";
    selectedCourse: string;
    message: string;
    studentName?: string;
    studentPhone?: string;
  }) => Inquiry;
  submitEnquiryToBackend: (payload: {
    applicationType: "Engineering" | "Medical" | "Technical" | "General";
    selectedCourse: string;
    message: string;
    studentName?: string;
    studentPhone?: string;
    email?: string;
    source?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  }) => Promise<Inquiry>;
  refreshInquiries: () => Promise<void>;
  updateInquiryAdmin: (
    id: string,
    updates: Partial<
      Pick<
        Inquiry,
        "currentStatus" | "assignedCounselor" | "internalNotes" | "followUpDate"
      >
    >
  ) => void;

  // Courses & Categories & Packages
  courses: Course[];
  courseSubCategories: Record<CourseMainCategory, string[]>;
  addCourseSubCategory: (main: CourseMainCategory, name: string) => void;
  deleteCourseSubCategory: (main: CourseMainCategory, name: string) => Promise<void>;
  upsertCourse: (course: Course) => void;
  upsertCourseAsync: (course: Course) => Promise<Course>;
  deleteCourse: (id: string) => void;
  deleteCourseAsync: (id: string) => Promise<void>;
  packages: CoursePackage[];
  upsertPackage: (pkg: CoursePackage) => void;
  deletePackage: (id: string) => void;
  enrolledCourseIds: string[];

  // Test Papers, Categories, Question Bank, Series & Results
  testPapers: TestPaper[];
  testCategories: { Engineering: string[]; Medical: string[]; Other: string[] };
  addTestCategory: (
    main: "Engineering" | "Medical" | "Other",
    name: string
  ) => void;
  deleteTestCategory: (
    main: "Engineering" | "Medical" | "Other",
    name: string
  ) => void;
  upsertTestPaper: (test: TestPaper) => void;
  upsertTestPaperAsync: (test: TestPaper) => Promise<TestPaper>;
  deleteTestPaper: (id: string) => void;
  questions: TestQuestion[];
  upsertQuestion: (q: TestQuestion) => void;
  upsertQuestionAsync: (q: TestQuestion) => Promise<TestQuestion>;
  deleteQuestion: (id: string) => void;
  bulkImportQuestions: (newQuestions: TestQuestion[]) => void;
  bulkImportQuestionsAsync: (
    newQuestions: TestQuestion[]
  ) => Promise<TestQuestion[]>;
  bulkImportQuestionsWithSummaryAsync: (
    newQuestions: TestQuestion[]
  ) => Promise<BulkImportQuestionsSummary>;
  refreshQuestionsAsync: () => Promise<BackendTestQuestionResponse[]>;
  refreshTestsStudioSectionAsync: (
    scope: "all" | "papers" | "series" | "questions" | "categories"
  ) => Promise<void>;
  testSeries: TestSeriesBundle[];
  upsertTestSeries: (bundle: TestSeriesBundle) => void;
  upsertTestSeriesAsync: (bundle: TestSeriesBundle) => Promise<TestSeriesBundle>;
  results: TestResult[];
  submitTestAttempt: (payload: {
    testPaperId: string;
    answers: Record<string, number | null>;
    timeTakenSeconds: number;
    security?: {
      attemptSessionId?: string;
      status: TestSubmissionStatus;
      cheatingAttempts: number;
      finalViolationReason?: string;
      autoSubmitted: boolean;
      violations: ExamViolationRecord[];
    };
  }) => Promise<TestResult | null>;
  isItemPurchased: (
    itemType: OrderItem["itemType"],
    id: string,
    title?: string
  ) => boolean;
  isFreeTestEnrolled: (testId: string, title?: string) => boolean;
  enrollInFreeTest: (testPaper: TestPaper) => Promise<{
    enrolled: boolean;
    alreadyEnrolled: boolean;
    testId: string;
  }>;
  isTestUnlocked: (testPaper: TestPaper) => boolean;

  // Cart, Checkout, Orders & Coupons
  cart: OrderItem[];
  addToCart: (item: OrderItem) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  orders: Order[];
  refreshAdminOrders: () => Promise<void>;
  refreshStudentOrders: (
    matchOrderId?: string
  ) => Promise<{ orders: Order[]; matchedOrder: Order | null }>;
  coupons: Coupon[];
  upsertCoupon: (coupon: Coupon) => void;
  upsertCouponAsync: (coupon: Coupon) => Promise<Coupon>;
  toggleCouponStatusAsync: (id: string, isActive: boolean) => Promise<Coupon>;
  deleteCouponAsync: (id: string) => Promise<void>;

  // Notifications & Website Content
  notifications: PlatformNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => Promise<void>;
  addNotification: (
    n: Omit<PlatformNotification, "id" | "date" | "isRead">
  ) => void;
  sendNotificationToBackend: (payload: {
    userId: string;
    title: string;
    category: PlatformNotification["category"];
    message: string;
  }) => Promise<PlatformNotification>;
  websiteContent: WebsiteContentConfig;
  updateWebsiteContent: (updates: Partial<WebsiteContentConfig>) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authHydrated, setAuthHydrated] = useState(false);
  const [students, setStudents] = useState<User[]>([]);
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(
    EMPTY_STUDENT_PROFILE
  );
  const [backendStudentProfile, setBackendStudentProfile] =
    useState<BackendStudentProfileResponse | null>(null);
  const [academicRecords, setAcademicRecords] = useState<
    BackendAcademicRecordResponse[]
  >([]);
  const [applicationServices, setApplicationServices] = useState<
    BackendApplicationServiceResponse[]
  >([]);
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseSubCategories, setCourseSubCategories] = useState<
    Record<CourseMainCategory, string[]>
  >(EMPTY_COURSE_SUBCATEGORIES);
  const [courseSubCategoryItems, setCourseSubCategoryItems] = useState<
    BackendCourseSubCategoryResponse[]
  >([]);
  const [packages, setPackages] = useState<CoursePackage[]>([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);
  const [testPapers, setTestPapers] = useState<TestPaper[]>([]);
  const [testCategories, setTestCategories] = useState<{
    Engineering: string[];
    Medical: string[];
    Other: string[];
  }>(EMPTY_TEST_CATEGORIES);
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [testSeries, setTestSeries] = useState<TestSeriesBundle[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [freeEnrollmentsByUser, setFreeEnrollmentsByUser] = useState<
    Record<string, string[]>
  >({});
  const [freeEnrollmentsHydrated, setFreeEnrollmentsHydrated] = useState(false);
  const pendingFreeEnrollmentsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("dualedge_free_test_enrollments_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string[]>;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setFreeEnrollmentsByUser(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setFreeEnrollmentsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!freeEnrollmentsHydrated) return;
    try {
      window.localStorage.setItem(
        "dualedge_free_test_enrollments_v1",
        JSON.stringify(freeEnrollmentsByUser)
      );
    } catch {
      // Ignore storage errors
    }
  }, [freeEnrollmentsByUser, freeEnrollmentsHydrated]);

  // Hydrate & persist cart safely on client so login redirects preserve cart items
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("dualedge_cart_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as OrderItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem("dualedge_cart_v1", JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, cartHydrated]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [notifications, setNotifications] = useState<PlatformNotification[]>([]);
  const [websiteContent, setWebsiteContent] = useState<WebsiteContentConfig>(
    DEFAULT_WEBSITE_CONTENT
  );

  const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const loadAdminOrdersInternal = useCallback(
    async (studentsOverride?: User[]) => {
      let activeStudents = studentsOverride ?? [];
      if (activeStudents.length === 0) {
        try {
          const backendStudents = await getUsersByRoleApi("STUDENT");
          activeStudents = backendStudents.map((stu) =>
            mapBackendUserToFrontend(stu)
          );
          if (activeStudents.length > 0) setStudents(activeStudents);
        } catch {
          activeStudents = [];
        }
      }

      const studentNameMap = new Map(
        activeStudents.map((s) => [s.id, s.fullName || s.email || s.mobile])
      );

      let backendAdminOrders: BackendOrderResponse[] = [];
      try {
        backendAdminOrders = await getAllOrdersApi();
      } catch {
        const settled = await Promise.allSettled(
          activeStudents.map((stu) => getUserOrdersApi(stu.id))
        );
        for (const res of settled) {
          if (res.status === "fulfilled" && Array.isArray(res.value)) {
            backendAdminOrders.push(...res.value);
          }
        }
      }

      const mappedAdminOrders = backendAdminOrders.map((o) =>
        mapBackendOrderToFrontend(
          o,
          studentNameMap.get(o.userId) || `Student (${o.userId.slice(0, 8)})`
        )
      );

      setOrders(
        mappedAdminOrders.sort((a, b) =>
          (b.createdAt || "").localeCompare(a.createdAt || "")
        )
      );
    },
    []
  );

  const refreshAdminOrders = useCallback(async () => {
    await loadAdminOrdersInternal(students);
  }, [loadAdminOrdersInternal, students]);

  const syncUserWorkspace = useCallback(
    async (user: User) => {
      if (!UUID_REGEX.test(user.id)) return;

      try {
        const services = await getApplicationServicesApi();
        setApplicationServices(services.filter((s) => s.isActive));
      } catch {
        // Ignore if services endpoint unavailable
      }

      if (user.role === "admin") {
        const [
          enqRes,
          stuRes,
          cpnRes,
          qRes,
          papRes,
          serRes,
          crsRes,
          pkgRes,
          subCatRes,
        ] = await Promise.allSettled([
          getEnquiriesApi(),
          getUsersByRoleApi("STUDENT"),
          getCouponsApi(),
          getQuestionsApi(),
          getTestPapersApi(true),
          getTestSeriesApi(true),
          getTrainingCoursesApi(true),
          getCoursePackagesApi(true),
          getCourseSubCategoriesApi(),
        ]);

        if (enqRes.status === "fulfilled") {
          setInquiries(enqRes.value.map(mapBackendEnquiryToFrontend));
        }

        let mappedStudents: User[] = [];
        if (stuRes.status === "fulfilled") {
          mappedStudents = stuRes.value.map((stu) =>
            mapBackendUserToFrontend(stu)
          );
          setStudents(mappedStudents);
        }

        if (cpnRes.status === "fulfilled") {
          setCoupons(cpnRes.value.map(mapBackendCouponToFrontend));
        }
        if (qRes.status === "fulfilled") {
          setQuestions(qRes.value.map(mapBackendQuestionToFrontend));
        }
        if (papRes.status === "fulfilled") {
          const mappedPapers = papRes.value.map(mapBackendTestPaperToFrontend);
          setTestPapers(mappedPapers);
          setTestCategories((prev) => {
            const next = {
              Engineering: [...prev.Engineering],
              Medical: [...prev.Medical],
              Other: [...prev.Other],
            };
            for (const p of mappedPapers) {
              const cat = p.examCategory.trim();
              if (cat && !next[p.mainCategory].includes(cat)) {
                next[p.mainCategory].push(cat);
              }
            }
            return next;
          });
        }
        if (serRes.status === "fulfilled") {
          setTestSeries(serRes.value.map(mapBackendTestSeriesToFrontend));
        }
        if (crsRes.status === "fulfilled") {
          setCourses(crsRes.value.map(mapBackendTrainingCourseToFrontend));
        }
        if (pkgRes.status === "fulfilled") {
          setPackages(pkgRes.value.map(mapBackendCoursePackageToFrontend));
        }
        if (subCatRes.status === "fulfilled") {
          setCourseSubCategoryItems(subCatRes.value);
          setCourseSubCategories(
            mapBackendSubCategoriesToRecord(subCatRes.value)
          );
        }

        await loadAdminOrdersInternal(mappedStudents);
        return;
      }

      try {
        const myResults = await getMyTestResultsApi();
        const securityArchive = loadResultSecurityArchive();
        setResults(
          myResults.map((rawRes) => {
            const mapped = mapBackendTestResultToFrontend(rawRes);
            const archived =
              securityArchive[mapped.id] ?? securityArchive[mapped.attemptId];
            if (!archived) return mapped;
            return {
              ...mapped,
              studentName: mapped.studentName ?? archived.studentName,
              status:
                mapped.status === "Cheating Detected"
                  ? "Cheating Detected"
                  : archived.status,
              cheatingAttempts: Math.max(
                mapped.cheatingAttempts ?? 0,
                archived.cheatingAttempts
              ),
              finalViolationReason:
                mapped.finalViolationReason ?? archived.finalViolationReason,
              autoSubmitted:
                Boolean(mapped.autoSubmitted) || archived.autoSubmitted,
              violations:
                mapped.violations && mapped.violations.length > 0
                  ? mapped.violations
                  : archived.violations,
            };
          })
        );
      } catch {
        // Ignore if results unavailable
      }

      try {
        const notifs = await getUserNotificationsApi(user.id);
        setNotifications(notifs.map(mapBackendNotificationToFrontend));
      } catch {
        // Ignore notification fetch failure
      }

      try {
        const backendOrders = await getUserOrdersApi(user.id);
        const mapped = backendOrders.map((o) =>
          mapBackendOrderToFrontend(o, user.fullName)
        );
        setOrders(mapped);
      } catch {
        setOrders([]);
      }

      try {
        let profile: BackendStudentProfileResponse;
        try {
          profile = await getStudentProfileByUserIdApi(user.id);
        } catch (profileErr) {
          if (
            profileErr instanceof ApiClientError &&
            profileErr.status === 404
          ) {
            profile = await createStudentProfileApi({
              userId: user.id,
              fullName: user.fullName,
              email: user.email,
              phone: user.mobile,
            });
          } else {
            throw profileErr;
          }
        }
        setBackendStudentProfile(profile);
        setStudentProfile((prev) => mapBackendProfileToFrontend(profile, prev));

        const [records, apps] = await Promise.all([
          getAcademicRecordsApi(profile.id).catch(() => []),
          getApplicationsByStudentApi(profile.id).catch(() => []),
        ]);
        setAcademicRecords(records);
        if (apps.length > 0) {
          setApplications(
            apps.map((a) => mapBackendApplicationToFrontend(a, user.fullName))
          );
        }
      } catch {
        setBackendStudentProfile(null);
        setAcademicRecords([]);
      }
    },
    [loadAdminOrdersInternal]
  );

  const applyAuthenticatedUser = useCallback(
    (user: User, streamOverride?: StreamType) => {
      setCurrentUser(user);
      const stream = streamOverride ?? user.interestedStream;
      setStudentProfile((prev) => ({
        ...prev,
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        whatsapp: user.whatsapp,
        stream:
          stream === "Engineering"
            ? "Engineering (PCM)"
            : stream === "Medical"
              ? "Medical & Allied (PCB)"
              : stream === "Both"
                ? "Both (PCMB)"
                : prev.stream,
      }));
    },
    []
  );

  // Restore session from backend HttpOnly cookie / session via /api/v1/auth/me
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const backendUser = await getCurrentUserApi();
        if (cancelled) return;
        const mappedUser = mapBackendUserToFrontend(backendUser);
        applyAuthenticatedUser(mappedUser);
        await syncUserWorkspace(mappedUser);
      } catch {
        // Unauthenticated or expired session; leave as signed out
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyAuthenticatedUser, syncUserWorkspace]);

  const loginWithBackend: PlatformContextValue["loginWithBackend"] = async ({
    identifier,
    password,
    rememberMe = true,
  }) => {
    const authRes = await loginApi({ identifier, password });
    const mappedUser = mapBackendUserToFrontend(authRes.user);
    saveAuthSession({
      accessToken: authRes.accessToken,
      refreshToken: authRes.refreshToken,
      user: mappedUser,
      rememberMe,
    });
    applyAuthenticatedUser(mappedUser);
    await syncUserWorkspace(mappedUser);
    return { user: mappedUser, backendRole: authRes.user.role };
  };

  const signupStudentWithBackend: PlatformContextValue["signupStudentWithBackend"] =
    async ({
      fullName,
      email,
      mobile,
      whatsapp,
      password,
      interestedStream,
    }) => {
      const authRes = await registerStudentApi({
        fullName,
        email,
        password,
        phone: mobile,
      });
      const mappedUser: User = {
        ...mapBackendUserToFrontend(authRes.user, interestedStream),
        whatsapp: whatsapp || mobile,
      };
      saveAuthSession({
        accessToken: authRes.accessToken,
        refreshToken: authRes.refreshToken,
        user: mappedUser,
        rememberMe: true,
      });
      applyAuthenticatedUser(mappedUser, interestedStream);
      await syncUserWorkspace(mappedUser);
      return mappedUser;
    };

  const logout = () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      void logoutApi(refreshToken).catch(() => {});
    }
    clearAuthSession();
    setCurrentUser(null);
    setBackendStudentProfile(null);
    setAcademicRecords([]);
    setOrders([]);
    setResults([]);
  };

  const updateStudentProfile = (updates: Partial<StudentProfile>) => {
    setStudentProfile((prev) => ({ ...prev, ...updates }));
  };

  const saveStudentProfileToBackend: PlatformContextValue["saveStudentProfileToBackend"] =
    async (payload) => {
      const userId = currentUser?.id;
      if (!userId || !UUID_REGEX.test(userId)) {
        throw new Error("Please sign in with your account to save your profile.");
      }
      const saved = await upsertStudentProfileByUserIdApi(userId, payload);
      setBackendStudentProfile(saved);
      setStudentProfile((prev) => mapBackendProfileToFrontend(saved, prev));
      return saved;
    };

  const addAcademicRecordToBackend: PlatformContextValue["addAcademicRecordToBackend"] =
    async (payload) => {
      if (!backendStudentProfile?.id) {
        throw new Error(
          "Please save your personal Student Profile details first before adding academic records."
        );
      }
      const created = await addAcademicRecordApi(backendStudentProfile.id, payload);
      setAcademicRecords((prev) => [created, ...prev]);
      return created;
    };

  const deleteAcademicRecordToBackend: PlatformContextValue["deleteAcademicRecordToBackend"] =
    async (recordId) => {
      if (!backendStudentProfile?.id) return;
      await deleteAcademicRecordApi(backendStudentProfile.id, recordId);
      setAcademicRecords((prev) => prev.filter((r) => r.id !== recordId));
    };

  const toggleStudentActive = (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    const nextActive = target ? !target.isActive : true;
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, isActive: nextActive } : s))
    );
    if (UUID_REGEX.test(studentId)) {
      void updateUserStatusApi(
        studentId,
        nextActive ? "ACTIVE" : "INACTIVE"
      ).catch(() => {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === studentId ? { ...s, isActive: !nextActive } : s
          )
        );
      });
    }
  };

  const submitStudentApplication: PlatformContextValue["submitStudentApplication"] =
    (payload) => {
      const today = new Date().toISOString().split("T")[0];
      const refNum = `DEC-2026-${Math.floor(1100 + Math.random() * 8800)}`;
      const newApp: AdmissionApplication = {
        ...payload,
        id: `app-${Date.now()}`,
        referenceNumber: refNum,
        studentId: currentUser?.id ?? studentProfile.userId,
        status: "Submitted",
        assignedCounselor: "Pending Assignment",
        priority: "Warm",
        submittedAt: today,
        lastUpdated: today,
        timeline: [
          {
            status: "Submitted",
            date: today,
            note: "Application submitted from Student Portal.",
          },
        ],
      };
      setApplications((prev) => [newApp, ...prev]);
      return newApp;
    };

  const submitStudentApplicationToBackend: PlatformContextValue["submitStudentApplicationToBackend"] =
    async ({
      applicationServiceId,
      examSession,
      stream,
      targetExams,
      packages: selectedPackages,
      certifications,
      targetSegment,
      annualFeeBudget,
      notes,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    }) => {
      let resolvedStudentId = backendStudentProfile?.id;
      if (!resolvedStudentId && currentUser?.id && currentUser.role === "student") {
        try {
          const existing = await getStudentProfileByUserIdApi(currentUser.id);
          resolvedStudentId = existing.id;
          setBackendStudentProfile(existing);
        } catch (err) {
          if (err instanceof ApiClientError && err.status === 404) {
            const createdProfile = await createStudentProfileApi({
              userId: currentUser.id,
              fullName: currentUser.fullName,
              email: currentUser.email,
              phone: currentUser.mobile,
            });
            resolvedStudentId = createdProfile.id;
            setBackendStudentProfile(createdProfile);
          }
        }
      }

      if (applicationServiceId && resolvedStudentId) {
        const createdApp = await createStudentApplicationApi({
          studentId: resolvedStudentId,
          applicationServiceId,
          examSession: examSession || targetExams[0] || undefined,
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
        });
        const svcName = applicationServices.find(
          (s) => s.id === applicationServiceId
        )?.name;
        const mappedApp = mapBackendApplicationToFrontend(
          createdApp,
          currentUser?.fullName || studentProfile.fullName,
          svcName
        );
        setApplications((prev) => [mappedApp, ...prev]);
        return mappedApp.referenceNumber;
      }

      const vertical: "Engineering" | "Medical" | "Technical" | "General" =
        stream.toLowerCase().includes("medical")
          ? "Medical"
          : stream.toLowerCase().includes("engineering")
            ? "Engineering"
            : certifications.length > 0
              ? "Technical"
              : "General";

      const createdEnquiry = await submitEnquiryToBackend({
        applicationType: vertical,
        selectedCourse:
          [...selectedPackages, ...certifications].join(", ") || stream,
        message: [
          `Stream: ${stream}`,
          targetExams.length ? `Exams: ${targetExams.join(", ")}` : "",
          `Segment: ${targetSegment}`,
          `Budget: ${annualFeeBudget}`,
          notes,
        ]
          .filter(Boolean)
          .join(" | "),
        source: "STUDENT_ADMISSION_PROFILING",
      });

      const localApp = submitStudentApplication({
        studentName: currentUser?.fullName || studentProfile.fullName,
        stream,
        targetExams,
        packages: selectedPackages,
        certifications,
        targetSegment,
        annualFeeBudget,
      });
      return createdEnquiry.id || localApp.referenceNumber;
    };

  const updateApplicationAdmin: PlatformContextValue["updateApplicationAdmin"] = (
    id,
    updates
  ) => {
    const today = new Date().toISOString().split("T")[0];
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== id) return app;
        const nextTimeline =
          updates.status && updates.status !== app.status
            ? [
                ...app.timeline,
                {
                  status: updates.status,
                  date: today,
                  note:
                    updates.internalNotes ||
                    `Status updated to ${updates.status}.`,
                },
              ]
            : app.timeline;
        return {
          ...app,
          ...updates,
          lastUpdated: today,
          timeline: nextTimeline,
        };
      })
    );
  };

  const refreshInquiries = useCallback(async () => {
    const session = getStoredAuthSession();
    if (!session || session.user.role !== "admin") {
      return;
    }
    try {
      const backendList = await getEnquiriesApi();
      setInquiries(backendList.map(mapBackendEnquiryToFrontend));
    } catch {
      // Keep existing/mock inquiries if backend is unreachable
    }
  }, []);

  useEffect(() => {
    let active = true;
    const hydrateAuth = async () => {
      try {
        const [
          services,
          pubPapers,
          pubSeries,
          pubCourses,
          pubPackages,
          pubSubCats,
        ] = await Promise.all([
          getApplicationServicesApi().catch(() => []),
          getTestPapersApi(false).catch(() => null),
          getTestSeriesApi(false).catch(() => null),
          getTrainingCoursesApi(false).catch(() => null),
          getCoursePackagesApi(false).catch(() => null),
          getCourseSubCategoriesApi().catch(() => null),
        ]);
        if (active) {
          setApplicationServices(services.filter((s) => s.isActive));
          if (pubPapers) {
            const mappedPubPapers = pubPapers.map(mapBackendTestPaperToFrontend);
            setTestPapers(mappedPubPapers);
            setTestCategories((prev) => {
              const next = {
                Engineering: [...prev.Engineering],
                Medical: [...prev.Medical],
                Other: [...prev.Other],
              };
              for (const p of mappedPubPapers) {
                const cat = p.examCategory.trim();
                if (cat && !next[p.mainCategory].includes(cat)) {
                  next[p.mainCategory].push(cat);
                }
              }
              return next;
            });
          }
          if (pubSeries) {
            setTestSeries(pubSeries.map(mapBackendTestSeriesToFrontend));
          }
          if (pubCourses) {
            setCourses(pubCourses.map(mapBackendTrainingCourseToFrontend));
          }
          if (pubPackages) {
            setPackages(pubPackages.map(mapBackendCoursePackageToFrontend));
          }
          if (pubSubCats) {
            setCourseSubCategoryItems(pubSubCats);
            setCourseSubCategories(mapBackendSubCategoriesToRecord(pubSubCats));
          }
        }
      } catch {
        // Backend offline fallback
      }

      const stored = getStoredAuthSession();
      if (!stored) {
        if (active) setAuthHydrated(true);
        return;
      }

      if (active) {
        applyAuthenticatedUser(stored.user);
      }

      try {
        const liveUser = await getCurrentUserApi();
        const mapped = mapBackendUserToFrontend(
          liveUser,
          stored.user.interestedStream
        );
        saveAuthSession({
          ...stored,
          user: { ...mapped, whatsapp: stored.user.whatsapp || mapped.mobile },
        });
        if (active) {
          applyAuthenticatedUser(mapped);
          await syncUserWorkspace(mapped);
        }
      } catch {
        // Session cleared by api-client if refresh failed
      } finally {
        if (active) setAuthHydrated(true);
      }
    };

    void hydrateAuth();

    const handleAuthChanged = () => {
      const updated = getStoredAuthSession();
      if (!updated) {
        setCurrentUser(null);
      } else {
        setCurrentUser(updated.user);
      }
    };

    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, [applyAuthenticatedUser, syncUserWorkspace]);

  const addInquiry: PlatformContextValue["addInquiry"] = ({
    applicationType,
    selectedCourse,
    message,
    studentName,
    studentPhone,
  }) => {
    const today = new Date().toISOString().split("T")[0];
    const newInquiry: Inquiry = {
      id: `INQ-2026-${Math.floor(500 + Math.random() * 499)}`,
      studentId: currentUser?.id ?? studentProfile.userId,
      studentName: studentName || currentUser?.fullName || studentProfile.fullName,
      studentPhone: studentPhone || currentUser?.mobile || studentProfile.mobile,
      applicationType,
      selectedCourse,
      message,
      submissionDate: today,
      currentStatus: "Submitted",
      assignedCounselor: "Unassigned",
      lastUpdated: today,
    };
    setInquiries((prev) => [newInquiry, ...prev]);
    return newInquiry;
  };

  const submitEnquiryToBackend: PlatformContextValue["submitEnquiryToBackend"] =
    async ({
      applicationType,
      selectedCourse,
      message,
      studentName,
      studentPhone,
      email,
      source,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    }) => {
      const resolvedName =
        studentName?.trim() || currentUser?.fullName || studentProfile.fullName;
      const resolvedPhone =
        studentPhone?.trim() || currentUser?.mobile || studentProfile.mobile;

      const created = await createEnquiryApi({
        studentName: resolvedName,
        phone: resolvedPhone,
        email: email || currentUser?.email || studentProfile.email || undefined,
        enquiryType: mapFrontendApplicationTypeToEnquiryType(applicationType),
        targetCourse: selectedCourse,
        source: source || "WEBSITE",
        notes: message,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });

      const mapped = mapBackendEnquiryToFrontend(created);
      setInquiries((prev) => [mapped, ...prev.filter((i) => i.id !== mapped.id)]);
      return mapped;
    };

  const updateInquiryAdmin: PlatformContextValue["updateInquiryAdmin"] = (
    id,
    updates
  ) => {
    const today = new Date().toISOString().split("T")[0];
    setInquiries((prev) =>
      prev.map((inq) =>
        inq.id === id ? { ...inq, ...updates, lastUpdated: today } : inq
      )
    );

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(id) && updates.currentStatus) {
      void updateEnquiryStatusApi(id, {
        status: mapAppStatusToBackendEnquiryStatus(updates.currentStatus),
        notes: updates.internalNotes,
      }).catch(() => {
        // Optimistic update already applied in UI
      });
    }
  };

  // Courses, Sub-Categories & Packages
  const addCourseSubCategory = (main: CourseMainCategory, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCourseSubCategories((prev) => ({
      ...prev,
      [main]: prev[main].includes(trimmed) ? prev[main] : [...prev[main], trimmed],
    }));
    void addCourseSubCategoryApi(main, trimmed)
      .then((created) => {
        setCourseSubCategoryItems((prev) => [
          ...prev.filter((i) => i.id !== created.id),
          created,
        ]);
      })
      .catch(() => {});
  };

  const deleteCourseSubCategory = async (
    main: CourseMainCategory,
    name: string
  ): Promise<void> => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const match = courseSubCategoryItems.find(
      (item) =>
        mapCourseMainCategoryFromBackend(item.mainCategory) === main &&
        item.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (match && UUID_REGEX.test(match.id)) {
      await deleteCourseSubCategoryApi(match.id);
      setCourseSubCategoryItems((prev) =>
        prev.filter((item) => item.id !== match.id)
      );
    }
    setCourseSubCategories((prev) => ({
      ...prev,
      [main]: prev[main].filter(
        (sub) => sub.trim().toLowerCase() !== trimmed.toLowerCase()
      ),
    }));
  };

  const upsertCourseAsync = async (course: Course): Promise<Course> => {
    const isUuid = UUID_REGEX.test(course.id);
    if (course.subCategory.trim()) {
      setCourseSubCategories((prev) => ({
        ...prev,
        [course.category]: prev[course.category].includes(course.subCategory.trim())
          ? prev[course.category]
          : [...prev[course.category], course.subCategory.trim()],
      }));
    }
    setCourses((prev) => {
      const exists = prev.some((c) => c.id === course.id);
      if (exists) {
        return prev.map((c) => (c.id === course.id ? course : c));
      }
      return [course, ...prev];
    });
    const saved = await (isUuid
      ? updateTrainingCourseApi(course.id, course)
      : createTrainingCourseApi(course));
    const mapped = mapBackendTrainingCourseToFrontend(saved);
    setCourses((prev) => [
      mapped,
      ...prev.filter((c) => c.id !== course.id && c.id !== mapped.id),
    ]);
    return mapped;
  };

  const upsertCourse = (course: Course) => {
    void upsertCourseAsync(course).catch(() => {});
  };

  const deleteCourseAsync = async (id: string): Promise<void> => {
    const previous = courses;
    setCourses((prev) => prev.filter((c) => c.id !== id));
    if (UUID_REGEX.test(id)) {
      try {
        await deleteTrainingCourseApi(id);
      } catch (err) {
        setCourses(previous);
        throw err;
      }
    }
  };

  const deleteCourse = (id: string) => {
    void deleteCourseAsync(id).catch(() => {});
  };

  const upsertPackage = (pkg: CoursePackage) => {
    const isUuid = UUID_REGEX.test(pkg.id);
    setPackages((prev) => {
      const exists = prev.some((p) => p.id === pkg.id);
      if (exists) return prev.map((p) => (p.id === pkg.id ? pkg : p));
      return [pkg, ...prev];
    });
    const req = isUuid
      ? updateCoursePackageApi(pkg.id, pkg)
      : createCoursePackageApi(pkg);
    void req
      .then((saved) => {
        const mapped = mapBackendCoursePackageToFrontend(saved);
        setPackages((prev) => [
          mapped,
          ...prev.filter((p) => p.id !== pkg.id && p.id !== mapped.id),
        ]);
      })
      .catch(() => {});
  };

  const deletePackage = (id: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== id));
    if (UUID_REGEX.test(id)) {
      void deleteCoursePackageApi(id).catch(() => {});
    }
  };

  // Test Papers & Questions
  const addTestCategory = (
    main: "Engineering" | "Medical" | "Other",
    name: string
  ) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setTestCategories((prev) => ({
      ...prev,
      [main]: prev[main].includes(trimmed) ? prev[main] : [...prev[main], trimmed],
    }));
  };

  const deleteTestCategory = (
    main: "Engineering" | "Medical" | "Other",
    name: string
  ) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setTestCategories((prev) => ({
      ...prev,
      [main]: prev[main].filter(
        (cat) => cat.trim().toLowerCase() !== trimmed.toLowerCase()
      ),
    }));
  };

  const upsertTestPaperAsync = async (test: TestPaper): Promise<TestPaper> => {
    const isUuid = UUID_REGEX.test(test.id);
    if (test.examCategory.trim()) {
      setTestCategories((prev) => ({
        ...prev,
        [test.mainCategory]: prev[test.mainCategory].includes(
          test.examCategory.trim()
        )
          ? prev[test.mainCategory]
          : [...prev[test.mainCategory], test.examCategory.trim()],
      }));
    }
    setTestPapers((prev) => {
      const exists = prev.some((t) => t.id === test.id);
      if (exists) return prev.map((t) => (t.id === test.id ? test : t));
      return [test, ...prev];
    });
    const saved = await (isUuid
      ? updateTestPaperApi(test.id, test)
      : createTestPaperApi(test));
    const mapped = mapBackendTestPaperToFrontend(saved);
    setTestPapers((prev) => [
      mapped,
      ...prev.filter((t) => t.id !== test.id && t.id !== mapped.id),
    ]);
    return mapped;
  };

  const upsertTestPaper = (test: TestPaper) => {
    void upsertTestPaperAsync(test).catch(() => {});
  };

  const deleteTestPaper = (id: string) => {
    setTestPapers((prev) => prev.filter((t) => t.id !== id));
    if (UUID_REGEX.test(id)) {
      void deleteTestPaperApi(id).catch(() => {});
    }
  };

  const upsertQuestionAsync = async (q: TestQuestion): Promise<TestQuestion> => {
    const isUuid = UUID_REGEX.test(q.id);
    setQuestions((prev) => {
      const exists = prev.some((item) => item.id === q.id);
      if (exists) return prev.map((item) => (item.id === q.id ? q : item));
      return [q, ...prev];
    });
    const saved = await (isUuid
      ? updateQuestionApi(q.id, q)
      : createQuestionApi(q));
    const mapped = mapBackendQuestionToFrontend(saved);
    setQuestions((prev) => [
      mapped,
      ...prev.filter((item) => item.id !== q.id && item.id !== mapped.id),
    ]);
    return mapped;
  };

  const upsertQuestion = (q: TestQuestion) => {
    void upsertQuestionAsync(q).catch(() => {});
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    if (UUID_REGEX.test(id)) {
      void deleteQuestionApi(id).catch(() => {});
    }
  };

  const refreshQuestionsAsync = useCallback(async (): Promise<
    BackendTestQuestionResponse[]
  > => {
    const raw = await getQuestionsApi();
    setQuestions(raw.map(mapBackendQuestionToFrontend));
    return raw;
  }, []);

  const refreshTestsStudioSectionAsync = useCallback(
    async (
      scope: "all" | "papers" | "series" | "questions" | "categories"
    ): Promise<void> => {
      const fetchPapers = async () => {
        const rawPapers = await getTestPapersApi(true);
        const mappedPapers = rawPapers.map(mapBackendTestPaperToFrontend);
        setTestPapers(mappedPapers);
        setTestCategories((prev) => {
          const next = {
            Engineering: [...prev.Engineering],
            Medical: [...prev.Medical],
            Other: [...prev.Other],
          };
          for (const p of mappedPapers) {
            const cat = p.examCategory.trim();
            if (cat && !next[p.mainCategory].includes(cat)) {
              next[p.mainCategory].push(cat);
            }
          }
          return next;
        });
      };

      const fetchSeries = async () => {
        const rawSeries = await getTestSeriesApi(true);
        setTestSeries(rawSeries.map(mapBackendTestSeriesToFrontend));
      };

      const fetchSubCategories = async () => {
        const subCats = await getCourseSubCategoriesApi();
        setCourseSubCategoryItems(subCats);
        setCourseSubCategories(mapBackendSubCategoriesToRecord(subCats));
      };

      if (scope === "papers") {
        await fetchPapers();
        return;
      }
      if (scope === "series") {
        await Promise.all([fetchSeries(), fetchPapers()]);
        return;
      }
      if (scope === "questions") {
        await refreshQuestionsAsync();
        return;
      }
      if (scope === "categories") {
        await Promise.all([fetchPapers(), fetchSubCategories()]);
        return;
      }

      const settled = await Promise.allSettled([
        fetchPapers(),
        fetchSeries(),
        refreshQuestionsAsync(),
        fetchSubCategories(),
      ]);
      const firstRejected = settled.find(
        (res): res is PromiseRejectedResult => res.status === "rejected"
      );
      if (firstRejected) {
        throw firstRejected.reason instanceof Error
          ? firstRejected.reason
          : new Error("Failed to sync Test & Series data from server.");
      }
    },
    [refreshQuestionsAsync]
  );

  const bulkImportQuestionsWithSummaryAsync = async (
    newQuestions: TestQuestion[]
  ): Promise<BulkImportQuestionsSummary> => {
    if (newQuestions.length === 0) {
      return {
        totalRows: 0,
        addedCount: 0,
        skippedCount: 0,
        reusedCount: 0,
        inserted: [],
        existingQuestionIds: [],
        matchedQuestions: [],
        skippedQuestions: [],
      };
    }

    // If client bypasses Next.js proxy (NEXT_PUBLIC_DIRECT_API=true), enforce
    // client-side duplicate matching and reuse existing library IDs.
    if (process.env.NEXT_PUBLIC_DIRECT_API === "true") {
      const existingByKey = new Map<string, TestQuestion>();
      for (const existing of questions) {
        if (existing.questionText && normalizeQuestionText(existing.questionText)) {
          const key = buildQuestionDuplicateKey(
            existing.questionText,
            existing.subject
          );
          if (!existingByKey.has(key)) {
            existingByKey.set(key, existing);
          }
        }
      }

      const seenInCsvKeys = new Set<string>();
      const toInsert: TestQuestion[] = [];
      const existingIdSet = new Set<string>();
      const matchedMap = new Map<string, TestQuestion>();
      const localSkipped: Array<{ subject: string; questionText: string }> = [];

      for (const q of newQuestions) {
        if (!normalizeQuestionText(q.questionText)) continue;
        const key = buildQuestionDuplicateKey(q.questionText, q.subject);
        const match = existingByKey.get(key);
        if (match) {
          localSkipped.push({
            subject: q.subject,
            questionText: q.questionText,
          });
          if (match.id) {
            existingIdSet.add(match.id);
            matchedMap.set(match.id, match);
          }
          continue;
        }
        if (seenInCsvKeys.has(key)) {
          localSkipped.push({
            subject: q.subject,
            questionText: q.questionText,
          });
          continue;
        }
        seenInCsvKeys.add(key);
        toInsert.push(q);
      }

      const localReusedIds = Array.from(existingIdSet);
      const localMatched = Array.from(matchedMap.values());

      if (toInsert.length === 0) {
        return {
          totalRows: newQuestions.length,
          addedCount: 0,
          skippedCount: localSkipped.length,
          reusedCount: localReusedIds.length,
          inserted: [],
          existingQuestionIds: localReusedIds,
          matchedQuestions: localMatched,
          skippedQuestions: localSkipped,
        };
      }

      const res = await bulkImportQuestionsWithSummaryApi(toInsert);
      const mapped = res.inserted.map(mapBackendQuestionToFrontend);
      const mappedIds = new Set(mapped.map((m) => m.id));
      setQuestions((prev) => [
        ...mapped,
        ...prev.filter((q) => !mappedIds.has(q.id)),
      ]);
      const allSkipped = [...localSkipped, ...(res.skippedQuestions ?? [])];
      const combinedReusedIds = Array.from(
        new Set([...localReusedIds, ...(res.existingQuestionIds ?? [])])
      );
      const combinedMatched = [
        ...localMatched,
        ...(res.matchedQuestions ?? []).map(mapBackendQuestionToFrontend),
      ];
      return {
        totalRows: newQuestions.length,
        addedCount: mapped.length,
        skippedCount: allSkipped.length,
        reusedCount: combinedReusedIds.length,
        inserted: mapped,
        existingQuestionIds: combinedReusedIds,
        matchedQuestions: combinedMatched,
        skippedQuestions: allSkipped,
      };
    }

    const res = await bulkImportQuestionsWithSummaryApi(newQuestions);
    const mappedInserted = res.inserted.map(mapBackendQuestionToFrontend);
    const mappedMatched = (res.matchedQuestions ?? []).map(
      mapBackendQuestionToFrontend
    );

    if (mappedInserted.length > 0 || mappedMatched.length > 0) {
      setQuestions((prev) => {
        const prevMap = new Map(prev.map((q) => [q.id, q]));
        const missingMatched = mappedMatched.filter((m) => !prevMap.has(m.id));
        const insertedIds = new Set(mappedInserted.map((m) => m.id));
        return [
          ...mappedInserted,
          ...missingMatched,
          ...prev.filter((q) => !insertedIds.has(q.id)),
        ];
      });
    }

    const existingQuestionIds = Array.from(
      new Set(
        (res.existingQuestionIds ?? []).length > 0
          ? (res.existingQuestionIds ?? [])
          : mappedMatched.map((m) => m.id)
      )
    );

    return {
      totalRows: res.totalRows,
      addedCount: mappedInserted.length,
      skippedCount: res.skippedCount,
      reusedCount: res.reusedCount ?? existingQuestionIds.length,
      inserted: mappedInserted,
      existingQuestionIds,
      matchedQuestions: mappedMatched,
      skippedQuestions: res.skippedQuestions ?? [],
    };
  };

  const bulkImportQuestionsAsync = async (
    newQuestions: TestQuestion[]
  ): Promise<TestQuestion[]> => {
    const summary = await bulkImportQuestionsWithSummaryAsync(newQuestions);
    return summary.inserted;
  };

  const bulkImportQuestions = (newQuestions: TestQuestion[]) => {
    void bulkImportQuestionsAsync(newQuestions).catch(() => {});
  };

  const upsertTestSeriesAsync = async (
    bundle: TestSeriesBundle
  ): Promise<TestSeriesBundle> => {
    const isUuid = UUID_REGEX.test(bundle.id);
    setTestSeries((prev) => {
      const exists = prev.some((b) => b.id === bundle.id);
      if (exists) return prev.map((b) => (b.id === bundle.id ? bundle : b));
      return [bundle, ...prev];
    });
    const saved = await (isUuid
      ? updateTestSeriesApi(bundle.id, bundle)
      : createTestSeriesApi(bundle));
    const mapped = mapBackendTestSeriesToFrontend(saved);
    setTestSeries((prev) => [
      mapped,
      ...prev.filter((b) => b.id !== bundle.id && b.id !== mapped.id),
    ]);
    return mapped;
  };

  const upsertTestSeries = (bundle: TestSeriesBundle) => {
    void upsertTestSeriesAsync(bundle).catch(() => {});
  };

  const submitTestAttempt: PlatformContextValue["submitTestAttempt"] = async ({
    testPaperId,
    answers,
    timeTakenSeconds,
    security,
  }) => {
    const resolvedSecurity = security ?? {
      status: "Completed" as const,
      cheatingAttempts: 0,
      autoSubmitted: false,
      violations: [],
    };

    if (UUID_REGEX.test(testPaperId)) {
      const serverRes = await submitTestAttemptApi(testPaperId, {
        answers,
        timeTakenSeconds,
        security: resolvedSecurity,
      });
      const baseMapped = mapBackendTestResultToFrontend(serverRes);
      const mapped: TestResult = {
        ...baseMapped,
        studentName: baseMapped.studentName ?? currentUser?.fullName,
        status:
          baseMapped.status === "Cheating Detected"
            ? "Cheating Detected"
            : resolvedSecurity.status,
        cheatingAttempts: Math.max(
          baseMapped.cheatingAttempts ?? 0,
          resolvedSecurity.cheatingAttempts
        ),
        finalViolationReason:
          baseMapped.finalViolationReason ??
          resolvedSecurity.finalViolationReason,
        autoSubmitted:
          Boolean(baseMapped.autoSubmitted) || resolvedSecurity.autoSubmitted,
        violations:
          baseMapped.violations && baseMapped.violations.length > 0
            ? baseMapped.violations
            : resolvedSecurity.violations,
      };
      saveResultSecurityMetadata(mapped.id, {
        attemptId: mapped.attemptId,
        testPaperId: mapped.testPaperId,
        studentId: mapped.studentId,
        studentName: mapped.studentName ?? currentUser?.fullName,
        status: mapped.status ?? "Completed",
        cheatingAttempts: mapped.cheatingAttempts ?? 0,
        finalViolationReason: mapped.finalViolationReason,
        autoSubmitted: Boolean(mapped.autoSubmitted),
        violations: mapped.violations ?? [],
        recordedAt: new Date().toISOString(),
      });
      setResults((prev) => [mapped, ...prev]);
      return mapped;
    }

    const paper = testPapers.find((t) => t.id === testPaperId);
    if (!paper) return null;
    const paperQuestions = paper.questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter((q): q is TestQuestion => Boolean(q));

    const graded = gradeTestSubmission({
      studentId: currentUser?.id ?? studentProfile.userId,
      testPaper: paper,
      questions: paperQuestions,
      answers,
      timeTakenSeconds,
    });
    const result: TestResult = {
      ...graded,
      studentName: currentUser?.fullName,
      status: resolvedSecurity.status,
      cheatingAttempts: resolvedSecurity.cheatingAttempts,
      finalViolationReason: resolvedSecurity.finalViolationReason,
      autoSubmitted: resolvedSecurity.autoSubmitted,
      violations: resolvedSecurity.violations,
    };
    saveResultSecurityMetadata(result.id, {
      attemptId: result.attemptId,
      testPaperId: result.testPaperId,
      studentId: result.studentId,
      studentName: result.studentName,
      status: result.status ?? "Completed",
      cheatingAttempts: result.cheatingAttempts ?? 0,
      finalViolationReason: result.finalViolationReason,
      autoSubmitted: Boolean(result.autoSubmitted),
      violations: result.violations ?? [],
      recordedAt: new Date().toISOString(),
    });
    setResults((prev) => [result, ...prev]);
    return result;
  };

  const isItemPurchased = useCallback(
    (
      itemType: OrderItem["itemType"],
      id: string,
      title?: string
    ): boolean => {
      const uid = currentUser?.id ?? studentProfile.userId;
      if (!uid) return false;
      const normalizedTitle = title?.trim().toLowerCase();

      return orders.some((ord) => {
        if (
          ord.studentId !== uid ||
          ord.status !== "Payment Successful" ||
          !ord.payment.verifiedByBackend
        ) {
          return false;
        }

        return ord.items.some((it) => {
          const directMatch =
            it.id === id ||
            (Boolean(normalizedTitle) &&
              !it.title.startsWith("Order #") &&
              it.title.trim().toLowerCase() === normalizedTitle &&
              it.itemType === itemType);
          if (directMatch) return true;

          if (itemType === "test_paper") {
            if (it.itemType === "test_series") {
              const bundle = testSeries.find((b) => b.id === it.id);
              return Boolean(bundle?.testPaperIds.includes(id));
            }
            if (it.itemType === "package") {
              const pkg = packages.find((p) => p.id === it.id);
              return Boolean(pkg?.includedTestIds.includes(id));
            }
          }

          if (itemType === "course" && it.itemType === "package") {
            const pkg = packages.find((p) => p.id === it.id);
            return Boolean(pkg?.includedCourseIds.includes(id));
          }

          return false;
        });
      });
    },
    [currentUser?.id, studentProfile.userId, orders, testSeries, packages]
  );

  const isFreeTestEnrolled = useCallback(
    (testId: string, title?: string): boolean => {
      if (!currentUser || currentUser.role !== "student") return false;
      const uid = currentUser.id;
      const normalizedTitle = title?.trim().toLowerCase();

      const localEnrolled = (freeEnrollmentsByUser[uid] ?? []).includes(testId);
      if (localEnrolled) return true;

      const hasExistingAttempt = results.some(
        (r) => r.studentId === uid && r.testPaperId === testId
      );
      if (hasExistingAttempt) return true;

      return orders.some((ord) => {
        if (
          ord.studentId !== uid ||
          ord.status === "Failed" ||
          ord.status === "Refunded"
        ) {
          return false;
        }
        return ord.items.some(
          (it) =>
            it.itemType === "test_paper" &&
            (it.id === testId ||
              (Boolean(normalizedTitle) &&
                !it.title.startsWith("Order #") &&
                it.title.trim().toLowerCase() === normalizedTitle))
        );
      });
    },
    [currentUser, freeEnrollmentsByUser, results, orders]
  );

  const enrollInFreeTest: PlatformContextValue["enrollInFreeTest"] =
    useCallback(
      async (testPaper: TestPaper) => {
        if (!currentUser || currentUser.role !== "student") {
          throw new Error(
            "Please sign in with a student account to enroll in this test."
          );
        }
        if (!testPaper.isFree) {
          throw new Error(
            "Paid tests require verified payment at checkout before access."
          );
        }

        const uid = currentUser.id;
        const lockKey = `${uid}::${testPaper.id}`;

        if (isFreeTestEnrolled(testPaper.id, testPaper.title)) {
          return { enrolled: true, alreadyEnrolled: true, testId: testPaper.id };
        }

        if (pendingFreeEnrollmentsRef.current.has(lockKey)) {
          return { enrolled: true, alreadyEnrolled: true, testId: testPaper.id };
        }

        pendingFreeEnrollmentsRef.current.add(lockKey);
        try {
          if (UUID_REGEX.test(uid)) {
            await getCurrentUserApi();

            try {
              const serverOrders = await getUserOrdersApi(uid);
              const mappedOrders = serverOrders.map((o) =>
                mapBackendOrderToFrontend(o, currentUser.fullName)
              );
              setOrders(mappedOrders);

              const normalizedTitle = testPaper.title.trim().toLowerCase();
              const alreadyOnServer = mappedOrders.some(
                (ord) =>
                  ord.studentId === uid &&
                  ord.status !== "Failed" &&
                  ord.status !== "Refunded" &&
                  ord.items.some(
                    (it) =>
                      it.itemType === "test_paper" &&
                      (it.id === testPaper.id ||
                        (!it.title.startsWith("Order #") &&
                          it.title.trim().toLowerCase() === normalizedTitle))
                  )
              );

              if (alreadyOnServer) {
                setFreeEnrollmentsByUser((prev) => {
                  const existing = prev[uid] ?? [];
                  return existing.includes(testPaper.id)
                    ? prev
                    : { ...prev, [uid]: [...existing, testPaper.id] };
                });
                return {
                  enrolled: true,
                  alreadyEnrolled: true,
                  testId: testPaper.id,
                };
              }

              if (UUID_REGEX.test(testPaper.id)) {
                try {
                  const createdOrder = await createOrderApi({
                    userId: uid,
                    discountAmount: 0,
                    items: [
                      {
                        itemType: "test_paper",
                        itemId: testPaper.id,
                        title: testPaper.title,
                        price: 0,
                      },
                    ],
                  });
                  const mappedNew = mapBackendOrderToFrontend(
                    createdOrder,
                    currentUser.fullName
                  );
                  setOrders((prev) => [mappedNew, ...prev]);
                } catch (err) {
                  const msg =
                    err instanceof Error ? err.message.toLowerCase() : "";
                  if (
                    msg.includes("401") ||
                    msg.includes("403") ||
                    msg.includes("unauthorized") ||
                    msg.includes("session expired")
                  ) {
                    throw err;
                  }
                }
              }
            } catch (err) {
              const msg =
                err instanceof Error ? err.message.toLowerCase() : "";
              if (
                msg.includes("401") ||
                msg.includes("403") ||
                msg.includes("unauthorized") ||
                msg.includes("session expired")
              ) {
                throw err;
              }
            }
          }

          setFreeEnrollmentsByUser((prev) => {
            const existing = prev[uid] ?? [];
            if (existing.includes(testPaper.id)) return prev;
            return { ...prev, [uid]: [...existing, testPaper.id] };
          });

          return {
            enrolled: true,
            alreadyEnrolled: false,
            testId: testPaper.id,
          };
        } finally {
          pendingFreeEnrollmentsRef.current.delete(lockKey);
        }
      },
      [currentUser, isFreeTestEnrolled]
    );

  const isTestUnlocked = (testPaper: TestPaper): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === "admin") return true;
    if (testPaper.isFree) {
      return isFreeTestEnrolled(testPaper.id, testPaper.title);
    }
    return isItemPurchased("test_paper", testPaper.id, testPaper.title);
  };

  // Cart & Orders
  const addToCart = (item: OrderItem) => {
    if (currentUser?.role === "admin") return;
    if (isItemPurchased(item.itemType, item.id, item.title)) return;
    setCart((prev) =>
      prev.some((i) => i.id === item.id) ? prev : [...prev, item]
    );
  };

  // Automatically drop any item from cart once verified as purchased
  useEffect(() => {
    if (!cartHydrated || cart.length === 0) return;
    const filtered = cart.filter(
      (item) => !isItemPurchased(item.itemType, item.id, item.title)
    );
    if (filtered.length !== cart.length) {
      setCart(filtered);
    }
  }, [cart, cartHydrated, isItemPurchased]);

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setCart([]);

  const upsertCouponAsync = async (coupon: Coupon): Promise<Coupon> => {
    const prevCoupons = coupons;
    setCoupons((prev) => {
      const exists = prev.some((c) => c.id === coupon.id);
      if (exists) return prev.map((c) => (c.id === coupon.id ? coupon : c));
      return [coupon, ...prev];
    });

    try {
      const saved = await upsertCouponApi({
        code: coupon.code,
        discountPercent: coupon.discountPercent,
        description: coupon.description,
        active: coupon.isActive,
        expiryDate: coupon.expiryDate,
      });
      const mapped = mapBackendCouponToFrontend(saved);
      setCoupons((prev) => [
        mapped,
        ...prev.filter((c) => c.id !== coupon.id && c.id !== mapped.id),
      ]);
      return mapped;
    } catch (err) {
      setCoupons(prevCoupons);
      throw err;
    }
  };

  const toggleCouponStatusAsync = async (
    id: string,
    isActive: boolean
  ): Promise<Coupon> => {
    const prevCoupons = coupons;
    setCoupons((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive } : c))
    );
    try {
      const saved = await updateCouponStatusApi(id, isActive);
      const mapped = mapBackendCouponToFrontend(saved);
      setCoupons((prev) => prev.map((c) => (c.id === mapped.id ? mapped : c)));
      return mapped;
    } catch (err) {
      setCoupons(prevCoupons);
      throw err;
    }
  };

  const deleteCouponAsync = async (id: string): Promise<void> => {
    const prevCoupons = coupons;
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    if (UUID_REGEX.test(id)) {
      try {
        await deleteCouponApi(id);
      } catch (err) {
        setCoupons(prevCoupons);
        throw err;
      }
    }
  };

  const upsertCoupon = (coupon: Coupon) => {
    const existing = coupons.find((c) => c.id === coupon.id);
    if (existing && UUID_REGEX.test(coupon.id) && existing.isActive !== coupon.isActive) {
      void toggleCouponStatusAsync(coupon.id, coupon.isActive).catch(() => {});
      return;
    }
    void upsertCouponAsync(coupon).catch(() => {});
  };

  // Keep enrolledCourseIds synced cleanly with verified paid backend orders
  useEffect(() => {
    if (!currentUser || currentUser.role !== "student") {
      setEnrolledCourseIds([]);
      return;
    }
    const unlocked: string[] = [];
    for (const ord of orders) {
      if (
        ord.studentId !== currentUser.id ||
        ord.status !== "Payment Successful" ||
        !ord.payment.verifiedByBackend
      ) {
        continue;
      }
      for (const item of ord.items) {
        if (item.itemType === "course") {
          unlocked.push(item.id);
        } else if (item.itemType === "package") {
          const pkg = packages.find((p) => p.id === item.id);
          if (pkg) unlocked.push(...pkg.includedCourseIds);
        }
      }
    }
    setEnrolledCourseIds(Array.from(new Set(unlocked)));
  }, [orders, currentUser, packages]);

  const refreshStudentOrders: PlatformContextValue["refreshStudentOrders"] =
    async (matchOrderId?: string) => {
      if (!currentUser || !UUID_REGEX.test(currentUser.id)) {
        return { orders: [], matchedOrder: null };
      }
      const backendOrders = await getUserOrdersApi(currentUser.id);
      const mapped = backendOrders.map((o) =>
        mapBackendOrderToFrontend(o, currentUser.fullName)
      );
      setOrders(mapped);

      let matchedOrder: Order | null = null;
      if (matchOrderId) {
        const rawMatch = backendOrders.find(
          (raw) =>
            raw.id === matchOrderId || raw.orderNumber === matchOrderId
        );
        if (rawMatch) {
          matchedOrder = mapBackendOrderToFrontend(
            rawMatch,
            currentUser.fullName
          );
        } else {
          matchedOrder =
            mapped.find(
              (o) =>
                o.id === matchOrderId ||
                o.payment.orderId === matchOrderId ||
                o.payment.id === matchOrderId
            ) ?? null;
        }
      }

      return { orders: mapped, matchedOrder };
    };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    if (currentUser?.id && UUID_REGEX.test(id) && UUID_REGEX.test(currentUser.id)) {
      void markNotificationReadApi(id, currentUser.id).catch(() => {});
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (currentUser?.id && UUID_REGEX.test(currentUser.id)) {
      await markAllNotificationsReadApi(currentUser.id);
    }
  };

  const addNotification = (
    n: Omit<PlatformNotification, "id" | "date" | "isRead">
  ) => {
    const newNotif: PlatformNotification = {
      ...n,
      id: `not-${Date.now()}`,
      date: new Date().toISOString().split("T")[0],
      isRead: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const sendNotificationToBackend: PlatformContextValue["sendNotificationToBackend"] =
    async ({ userId, title, category, message }) => {
      const created = await sendNotificationApi({
        userId,
        title,
        message,
        notificationType: mapCategoryToBackendNotificationType(category),
      });
      const mapped = mapBackendNotificationToFrontend(created);
      setNotifications((prev) => [mapped, ...prev]);
      return mapped;
    };

  const updateWebsiteContent = (updates: Partial<WebsiteContentConfig>) => {
    setWebsiteContent((prev) => ({ ...prev, ...updates }));
  };

  return (
    <PlatformContext.Provider
      value={{
        currentUser,
        authHydrated,
        loginWithBackend,
        signupStudentWithBackend,
        logout,
        studentProfile,
        backendStudentProfile,
        academicRecords,
        applicationServices,
        updateStudentProfile,
        saveStudentProfileToBackend,
        addAcademicRecordToBackend,
        deleteAcademicRecordToBackend,
        students,
        toggleStudentActive,
        applications,
        submitStudentApplication,
        submitStudentApplicationToBackend,
        updateApplicationAdmin,
        inquiries,
        addInquiry,
        submitEnquiryToBackend,
        refreshInquiries,
        updateInquiryAdmin,
        courses,
        courseSubCategories,
        addCourseSubCategory,
        deleteCourseSubCategory,
        upsertCourse,
        upsertCourseAsync,
        deleteCourse,
        deleteCourseAsync,
        packages,
        upsertPackage,
        deletePackage,
        enrolledCourseIds,
        testPapers,
        testCategories,
        addTestCategory,
        deleteTestCategory,
        upsertTestPaper,
        upsertTestPaperAsync,
        deleteTestPaper,
        questions,
        upsertQuestion,
        upsertQuestionAsync,
        deleteQuestion,
        bulkImportQuestions,
        bulkImportQuestionsAsync,
        bulkImportQuestionsWithSummaryAsync,
        refreshQuestionsAsync,
        refreshTestsStudioSectionAsync,
        testSeries,
        upsertTestSeries,
        upsertTestSeriesAsync,
        results,
        submitTestAttempt,
        isItemPurchased,
        isFreeTestEnrolled,
        enrollInFreeTest,
        isTestUnlocked,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        orders,
        refreshAdminOrders,
        refreshStudentOrders,
        coupons,
        upsertCoupon,
        upsertCouponAsync,
        toggleCouponStatusAsync,
        deleteCouponAsync,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        sendNotificationToBackend,
        websiteContent,
        updateWebsiteContent,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform must be used within a PlatformProvider");
  }
  return ctx;
}
