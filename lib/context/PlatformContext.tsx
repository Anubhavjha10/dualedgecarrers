"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AdmissionApplication,
  ApplicationStatus,
  Coupon,
  Course,
  CourseMainCategory,
  CoursePackage,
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
  User,
  WebsiteContentConfig,
} from "@/lib/types/platform";
import {
  DEFAULT_TEST_CATEGORIES,
  DEFAULT_WEBSITE_CONTENT,
  EMPTY_STUDENT_PROFILE,
  ENGINEERING_SUBCATEGORIES,
  MEDICAL_SUBCATEGORIES,
  TECHNICAL_SUBCATEGORIES,
} from "@/lib/data/platform-defaults";
import { gradeTestSubmission } from "@/lib/services/backend-adapters";
import {
  AUTH_CHANGED_EVENT,
  clearAuthSession,
  getRefreshToken,
  getStoredAuthSession,
  saveAuthSession,
} from "@/lib/services/auth-storage";
import {
  type BackendUserRole,
  createEnquiryApi,
  getCurrentUserApi,
  getEnquiriesApi,
  loginApi,
  logoutApi,
  mapAppStatusToBackendEnquiryStatus,
  mapBackendEnquiryToFrontend,
  mapBackendUserToFrontend,
  mapFrontendApplicationTypeToEnquiryType,
  registerStudentApi,
  updateEnquiryStatusApi,
} from "@/lib/services/platform-api";

interface PlatformContextValue {
  // Auth (Spring Security JWT + Refresh Token, with Demo preview fallback)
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
  loginAsDemoStudent: (identifier?: string) => void;
  signupStudent: (payload: {
    fullName: string;
    email: string;
    mobile: string;
    whatsapp: string;
    interestedStream: StreamType;
  }) => void;
  loginAsDemoAdminPreview: () => void;
  logout: () => void;

  // Student Profile & Applications
  studentProfile: StudentProfile;
  updateStudentProfile: (updates: Partial<StudentProfile>) => void;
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
  upsertCourse: (course: Course) => void;
  deleteCourse: (id: string) => void;
  packages: CoursePackage[];
  upsertPackage: (pkg: CoursePackage) => void;
  deletePackage: (id: string) => void;
  enrolledCourseIds: string[];
  enrollDemoCourse: (courseId: string) => void;

  // Test Papers, Categories, Question Bank, Series & Results
  testPapers: TestPaper[];
  testCategories: { Engineering: string[]; Medical: string[]; Other: string[] };
  addTestCategory: (
    main: "Engineering" | "Medical" | "Other",
    name: string
  ) => void;
  upsertTestPaper: (test: TestPaper) => void;
  deleteTestPaper: (id: string) => void;
  questions: TestQuestion[];
  upsertQuestion: (q: TestQuestion) => void;
  deleteQuestion: (id: string) => void;
  bulkImportQuestions: (newQuestions: TestQuestion[]) => void;
  testSeries: TestSeriesBundle[];
  upsertTestSeries: (bundle: TestSeriesBundle) => void;
  results: TestResult[];
  submitTestAttempt: (payload: {
    testPaperId: string;
    answers: Record<string, number | null>;
    timeTakenSeconds: number;
  }) => TestResult | null;
  isTestUnlocked: (testPaper: TestPaper) => boolean;

  // Cart, Checkout, Orders & Coupons
  cart: OrderItem[];
  addToCart: (item: OrderItem) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  orders: Order[];
  coupons: Coupon[];
  upsertCoupon: (coupon: Coupon) => void;
  createDemoCheckoutOrder: (couponCode?: string) => Order | null;
  recordVerifiedRazorpayOrder: (payload: {
    subtotal: number;
    discountAmount: number;
    totalAmount: number;
    couponCode?: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
  }) => Order;

  // Notifications & Website Content
  notifications: PlatformNotification[];
  markNotificationRead: (id: string) => void;
  addNotification: (
    n: Omit<PlatformNotification, "id" | "date" | "isRead">
  ) => void;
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
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseSubCategories, setCourseSubCategories] = useState<
    Record<CourseMainCategory, string[]>
  >({
    Engineering: ENGINEERING_SUBCATEGORIES,
    Medical: MEDICAL_SUBCATEGORIES,
    Technical: TECHNICAL_SUBCATEGORIES,
  });
  const [packages, setPackages] = useState<CoursePackage[]>([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);
  const [testPapers, setTestPapers] = useState<TestPaper[]>([]);
  const [testCategories, setTestCategories] = useState<{
    Engineering: string[];
    Medical: string[];
    Other: string[];
  }>(DEFAULT_TEST_CATEGORIES);
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [testSeries, setTestSeries] = useState<TestSeriesBundle[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [notifications, setNotifications] = useState<PlatformNotification[]>([]);
  const [websiteContent, setWebsiteContent] = useState<WebsiteContentConfig>(
    DEFAULT_WEBSITE_CONTENT
  );

  // Auth Actions (strictly frontend prototype state — no localStorage passwords)
  const loginAsDemoStudent = (identifier?: string) => {
    const matched = identifier
      ? students.find(
          (s) =>
            s.email.toLowerCase() === identifier.toLowerCase() ||
            s.mobile === identifier
        )
      : students[0];
    const student: User = matched ?? {
      id: "stu-preview",
      fullName: "Student Preview",
      email: identifier?.includes("@")
        ? identifier
        : "student-preview@dualedgecareers.local",
      mobile: identifier && !identifier.includes("@") ? identifier : "",
      whatsapp: identifier && !identifier.includes("@") ? identifier : "",
      role: "student",
      interestedStream: "Engineering",
      isActive: true,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setCurrentUser(student);
    setStudentProfile((prev) => ({
      ...prev,
      userId: student.id,
      fullName: student.fullName,
      email: student.email,
      mobile: student.mobile,
      whatsapp: student.whatsapp,
    }));
  };

  // Public signup ALWAYS enforces role: "student"
  const signupStudent = ({
    fullName,
    email,
    mobile,
    whatsapp,
    interestedStream,
  }: {
    fullName: string;
    email: string;
    mobile: string;
    whatsapp: string;
    interestedStream: StreamType;
  }) => {
    const newStudent: User = {
      id: `stu-${Date.now()}`,
      fullName,
      email,
      mobile,
      whatsapp,
      role: "student",
      interestedStream,
      isActive: true,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setStudents((prev) => [newStudent, ...prev]);
    setCurrentUser(newStudent);
    setStudentProfile((prev) => ({
      ...prev,
      userId: newStudent.id,
      fullName,
      email,
      mobile,
      whatsapp,
      stream:
        interestedStream === "Engineering"
          ? "Engineering (PCM)"
          : interestedStream === "Medical"
            ? "Medical & Allied (PCB)"
            : interestedStream === "Both"
              ? "Both (PCMB)"
              : "Undecided",
    }));
  };

  const loginAsDemoAdminPreview = () => {
    setCurrentUser({
      id: "admin-preview",
      fullName: "Admin Preview Workspace",
      email: "admin-preview@dualedgecareers.local",
      mobile: "8287114669",
      whatsapp: "8287114669",
      role: "admin",
      interestedStream: "Engineering",
      isActive: true,
      createdAt: "2026-01-01",
    });
  };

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
    if (mappedUser.role === "admin") {
      try {
        const backendList = await getEnquiriesApi();
        setInquiries(backendList.map(mapBackendEnquiryToFrontend));
      } catch {
        // Ignore if enquiries fail to load
      }
    }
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
      return mappedUser;
    };

  const logout = () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      void logoutApi(refreshToken).catch(() => {
        // Best-effort server token revocation
      });
    }
    clearAuthSession();
    setCurrentUser(null);
    setStudentProfile(EMPTY_STUDENT_PROFILE);
  };

  const updateStudentProfile = (updates: Partial<StudentProfile>) => {
    setStudentProfile((prev) => ({ ...prev, ...updates }));
  };

  const toggleStudentActive = (studentId: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, isActive: !s.isActive } : s))
    );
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
          if (mapped.role === "admin") {
            void refreshInquiries();
          }
        }
      } catch {
        // Session cleared by api-client if refresh failed; keep offline fallback if network down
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
  }, [applyAuthenticatedUser, refreshInquiries]);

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

  // Courses & Categories
  const addCourseSubCategory = (main: CourseMainCategory, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCourseSubCategories((prev) => ({
      ...prev,
      [main]: prev[main].includes(trimmed) ? prev[main] : [...prev[main], trimmed],
    }));
  };

  const upsertCourse = (course: Course) => {
    setCourses((prev) => {
      const exists = prev.some((c) => c.id === course.id);
      if (exists) {
        return prev.map((c) => (c.id === course.id ? course : c));
      }
      return [course, ...prev];
    });
  };

  const deleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  };

  const upsertPackage = (pkg: CoursePackage) => {
    setPackages((prev) => {
      const exists = prev.some((p) => p.id === pkg.id);
      if (exists) return prev.map((p) => (p.id === pkg.id ? pkg : p));
      return [pkg, ...prev];
    });
  };

  const deletePackage = (id: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== id));
  };

  const enrollDemoCourse = (courseId: string) => {
    setEnrolledCourseIds((prev) =>
      prev.includes(courseId) ? prev : [...prev, courseId]
    );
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

  const upsertTestPaper = (test: TestPaper) => {
    setTestPapers((prev) => {
      const exists = prev.some((t) => t.id === test.id);
      if (exists) return prev.map((t) => (t.id === test.id ? test : t));
      return [test, ...prev];
    });
  };

  const deleteTestPaper = (id: string) => {
    setTestPapers((prev) => prev.filter((t) => t.id !== id));
  };

  const upsertQuestion = (q: TestQuestion) => {
    setQuestions((prev) => {
      const exists = prev.some((item) => item.id === q.id);
      if (exists) return prev.map((item) => (item.id === q.id ? q : item));
      return [q, ...prev];
    });
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const bulkImportQuestions = (newQuestions: TestQuestion[]) => {
    setQuestions((prev) => [...newQuestions, ...prev]);
  };

  const upsertTestSeries = (bundle: TestSeriesBundle) => {
    setTestSeries((prev) => {
      const exists = prev.some((b) => b.id === bundle.id);
      if (exists) return prev.map((b) => (b.id === bundle.id ? bundle : b));
      return [bundle, ...prev];
    });
  };

  const submitTestAttempt: PlatformContextValue["submitTestAttempt"] = ({
    testPaperId,
    answers,
    timeTakenSeconds,
  }) => {
    const paper = testPapers.find((t) => t.id === testPaperId);
    if (!paper) return null;
    const paperQuestions = paper.questionIds
      .map((qid) => questions.find((q) => q.id === qid))
      .filter((q): q is TestQuestion => Boolean(q));

    const result = gradeTestSubmission({
      studentId: currentUser?.id ?? studentProfile.userId,
      testPaper: paper,
      questions: paperQuestions,
      answers,
      timeTakenSeconds,
    });
    setResults((prev) => [result, ...prev]);
    return result;
  };

  const isTestUnlocked = (testPaper: TestPaper): boolean => {
    if (testPaper.isFree) return true;
    const uid = currentUser?.id ?? studentProfile.userId;
    return orders.some(
      (ord) =>
        ord.studentId === uid &&
        ord.status === "Payment Successful" &&
        ord.payment.verifiedByBackend &&
        ord.items.some((it) => it.id === testPaper.id)
    );
  };

  // Cart & Orders
  const addToCart = (item: OrderItem) => {
    setCart((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item]));
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setCart([]);

  const upsertCoupon = (coupon: Coupon) => {
    setCoupons((prev) => {
      const exists = prev.some((c) => c.id === coupon.id);
      if (exists) return prev.map((c) => (c.id === coupon.id ? coupon : c));
      return [coupon, ...prev];
    });
  };

  const createDemoCheckoutOrder = (couponCode?: string): Order | null => {
    if (cart.length === 0) return null;
    const subtotal = cart.reduce((sum, it) => sum + it.price, 0);
    const matchedCoupon = couponCode
      ? coupons.find(
          (c) =>
            c.code.toUpperCase() === couponCode.trim().toUpperCase() &&
            c.isActive
        )
      : undefined;
    const discountAmount = matchedCoupon
      ? Math.round((subtotal * matchedCoupon.discountPercent) / 100)
      : 0;
    const totalAmount = Math.max(0, subtotal - discountAmount);
    const today = new Date().toISOString().split("T")[0];
    const orderId = `ORD-DEMO-${Math.floor(1000 + Math.random() * 8999)}`;

    // IMPORTANT: Never mark payment as successful without verified backend Razorpay confirmation.
    const newOrder: Order = {
      id: orderId,
      studentId: currentUser?.id ?? studentProfile.userId,
      studentName: currentUser?.fullName ?? studentProfile.fullName,
      items: [...cart],
      subtotal,
      discountAmount,
      totalAmount,
      couponCode: matchedCoupon?.code,
      status: "Pending",
      payment: {
        id: `pay-${Date.now()}`,
        orderId,
        gateway: "demo",
        amount: totalAmount,
        status: "Pending",
        verifiedByBackend: false,
        createdAt: today,
      },
      createdAt: today,
      isDemoOrder: true,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    return newOrder;
  };

  const recordVerifiedRazorpayOrder: PlatformContextValue["recordVerifiedRazorpayOrder"] =
    ({
      subtotal,
      discountAmount,
      totalAmount,
      couponCode,
      razorpayOrderId,
      razorpayPaymentId,
    }) => {
      const today = new Date().toISOString().split("T")[0];
      const orderId = `ORD-RZP-${Math.floor(1000 + Math.random() * 8999)}`;
      const verifiedOrder: Order = {
        id: orderId,
        studentId: currentUser?.id ?? studentProfile.userId,
        studentName: currentUser?.fullName ?? studentProfile.fullName,
        items: [...cart],
        subtotal,
        discountAmount,
        totalAmount,
        couponCode,
        status: "Payment Successful",
        payment: {
          id: razorpayPaymentId,
          orderId,
          gateway: "razorpay",
          razorpayOrderId,
          razorpayPaymentId,
          amount: totalAmount,
          status: "Payment Successful",
          verifiedByBackend: true,
          createdAt: today,
        },
        createdAt: today,
        isDemoOrder: false,
      };
      setOrders((prev) => [verifiedOrder, ...prev]);
      setCart([]);
      return verifiedOrder;
    };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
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
        loginAsDemoStudent,
        signupStudent,
        loginAsDemoAdminPreview,
        logout,
        studentProfile,
        updateStudentProfile,
        students,
        toggleStudentActive,
        applications,
        submitStudentApplication,
        updateApplicationAdmin,
        inquiries,
        addInquiry,
        submitEnquiryToBackend,
        refreshInquiries,
        updateInquiryAdmin,
        courses,
        courseSubCategories,
        addCourseSubCategory,
        upsertCourse,
        deleteCourse,
        packages,
        upsertPackage,
        deletePackage,
        enrolledCourseIds,
        enrollDemoCourse,
        testPapers,
        testCategories,
        addTestCategory,
        upsertTestPaper,
        deleteTestPaper,
        questions,
        upsertQuestion,
        deleteQuestion,
        bulkImportQuestions,
        testSeries,
        upsertTestSeries,
        results,
        submitTestAttempt,
        isTestUnlocked,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        orders,
        coupons,
        upsertCoupon,
        createDemoCheckoutOrder,
        recordVerifiedRazorpayOrder,
        notifications,
        markNotificationRead,
        addNotification,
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
