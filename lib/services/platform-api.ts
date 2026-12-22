import {
  ApiClientError,
  apiRequest,
  apiV1Request,
  type ApiResponse,
} from "@/lib/services/api-client";
import {
  getAccessToken,
  updateStoredTokens,
} from "@/lib/services/auth-storage";
import type { ApplicationStatus, Inquiry, StreamType, User } from "@/lib/types/platform";

export type BackendEnquiryType =
  | "EXAM_FORM_FILLING"
  | "MANAGEMENT_QUOTA_ADMISSION"
  | "DIRECT_ADMISSION"
  | "STUDY_MATERIAL"
  | "GENERAL";

export type BackendEnquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "FOLLOW_UP_SCHEDULED"
  | "CONVERTED"
  | "LOST"
  | "CLOSED";

export interface CreateEnquiryPayload {
  studentName: string;
  phone: string;
  email?: string;
  enquiryType: BackendEnquiryType;
  targetExam?: string;
  targetCollege?: string;
  targetCourse?: string;
  source?: string;
  notes?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export interface BackendEnquiryResponse {
  id: string;
  studentName: string;
  phone: string;
  email: string | null;
  enquiryType: BackendEnquiryType;
  targetExam: string | null;
  targetCollege: string | null;
  targetCourse: string | null;
  constituencyId: string | null;
  constituencyName: string | null;
  schoolId: string | null;
  schoolName: string | null;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  status: BackendEnquiryStatus;
  source: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateEnquiryStatusPayload {
  status: BackendEnquiryStatus;
  assignedStaffId?: string;
  notes?: string;
}

export interface RazorpayConfigResponse {
  key_id: string;
}

export interface RazorpayCreateOrderPayload {
  amount?: number; // in paise (minimum 100)
  currency?: string;
  receipt?: string;
  orderId?: string;
  formType?: "ADMISSION_FORM" | "APPLICATION_FORM" | "PROFILING_FORM";
}

export interface RazorpayCreateOrderResponse {
  order_id: string;
  amount: number;
  currency: string;
  receipt: string;
  key_id: string;
}

export interface RazorpayVerifyPaymentPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  paymentMethod?: string;
  orderId?: string;
}

export interface RazorpayVerifyPaymentResponse {
  verified: boolean;
  status: string;
  message: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
}

const ENQUIRY_STATUS_TO_APP_STATUS: Record<BackendEnquiryStatus, ApplicationStatus> = {
  NEW: "Submitted",
  CONTACTED: "Under Review",
  FOLLOW_UP_SCHEDULED: "Counseling In Progress",
  CONVERTED: "Admission Guidance Completed",
  LOST: "Closed",
  CLOSED: "Closed",
};

const APP_STATUS_TO_ENQUIRY_STATUS: Record<ApplicationStatus, BackendEnquiryStatus> = {
  Submitted: "NEW",
  "Under Review": "CONTACTED",
  "Counselor Assigned": "CONTACTED",
  "Documents Required": "FOLLOW_UP_SCHEDULED",
  "Counseling In Progress": "FOLLOW_UP_SCHEDULED",
  "Admission Guidance Completed": "CONVERTED",
  Closed: "CLOSED",
};

export function mapFrontendApplicationTypeToEnquiryType(
  appType: "Engineering" | "Medical" | "Technical" | "General"
): BackendEnquiryType {
  switch (appType) {
    case "Engineering":
    case "Medical":
      return "DIRECT_ADMISSION";
    case "Technical":
      return "STUDY_MATERIAL";
    default:
      return "GENERAL";
  }
}

function mapEnquiryTypeToVertical(
  enquiryType: BackendEnquiryType,
  targetCourse: string | null,
  notes: string | null
): Inquiry["applicationType"] {
  const combined = `${targetCourse ?? ""} ${notes ?? ""}`.toLowerCase();
  if (combined.includes("neet") || combined.includes("medical") || combined.includes("mbbs")) {
    return "Medical";
  }
  if (
    combined.includes("python") ||
    combined.includes("java") ||
    combined.includes("matlab") ||
    combined.includes("certification") ||
    enquiryType === "STUDY_MATERIAL"
  ) {
    return "Technical";
  }
  if (
    combined.includes("jee") ||
    combined.includes("engineering") ||
    combined.includes("bitsat") ||
    enquiryType === "DIRECT_ADMISSION" ||
    enquiryType === "MANAGEMENT_QUOTA_ADMISSION"
  ) {
    return "Engineering";
  }
  return "General";
}

export function mapBackendEnquiryToFrontend(e: BackendEnquiryResponse): Inquiry {
  return {
    id: e.id,
    studentId: e.id,
    studentName: e.studentName,
    studentPhone: e.phone,
    applicationType: mapEnquiryTypeToVertical(e.enquiryType, e.targetCourse, e.notes),
    selectedCourse: e.targetCourse || e.targetExam || e.enquiryType.replace(/_/g, " "),
    message: e.notes || "Admission inquiry submitted.",
    submissionDate: e.createdAt ? e.createdAt.split("T")[0] : new Date().toISOString().split("T")[0],
    currentStatus: ENQUIRY_STATUS_TO_APP_STATUS[e.status] ?? "Submitted",
    assignedCounselor: e.assignedStaffName || "Unassigned",
    lastUpdated: e.updatedAt ? e.updatedAt.split("T")[0] : new Date().toISOString().split("T")[0],
    internalNotes: e.notes ?? undefined,
  };
}

export function mapAppStatusToBackendEnquiryStatus(
  status: ApplicationStatus
): BackendEnquiryStatus {
  return APP_STATUS_TO_ENQUIRY_STATUS[status] ?? "NEW";
}

export async function createEnquiryApi(
  payload: CreateEnquiryPayload
): Promise<BackendEnquiryResponse> {
  return apiV1Request<BackendEnquiryResponse>("/api/v1/enquiries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getEnquiriesApi(): Promise<BackendEnquiryResponse[]> {
  return apiV1Request<BackendEnquiryResponse[]>("/api/v1/enquiries", {
    method: "GET",
  });
}

export async function updateEnquiryStatusApi(
  id: string,
  payload: UpdateEnquiryStatusPayload
): Promise<BackendEnquiryResponse> {
  return apiV1Request<BackendEnquiryResponse>(`/api/v1/enquiries/${id}/status`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getRazorpayKeyApi(): Promise<RazorpayConfigResponse> {
  return apiRequest<RazorpayConfigResponse>("/api/razorpay-key", {
    method: "GET",
  });
}

export async function createRazorpayOrderApi(
  payload: RazorpayCreateOrderPayload
): Promise<RazorpayCreateOrderResponse> {
  return apiRequest<RazorpayCreateOrderResponse>("/api/create-order", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface FormFeeConfig {
  admissionFormFee: number;
  profilingFormFee: number;
}

export async function getFormFeesApi(): Promise<FormFeeConfig> {
  return apiV1Request<FormFeeConfig>("/api/v1/form-fees", {
    method: "GET",
    skipAuth: true,
  });
}

export async function updateFormFeesApi(
  payload: FormFeeConfig
): Promise<FormFeeConfig> {
  return apiV1Request<FormFeeConfig>("/api/v1/admin/form-fees", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function verifyRazorpayPaymentApi(
  payload: RazorpayVerifyPaymentPayload
): Promise<RazorpayVerifyPaymentResponse> {
  return apiRequest<RazorpayVerifyPaymentResponse>("/api/verify-payment", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type BackendUserRole = "ADMIN" | "STAFF" | "STUDENT";
export type BackendUserStatus = "ACTIVE" | "INACTIVE";

export interface BackendUserResponse {
  id: string;
  fullName: string;
  email: string;
  role: BackendUserRole;
  status: BackendUserStatus;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendAuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: BackendUserResponse;
}

export interface RegisterStudentPayload {
  fullName: string;
  email: string;
  password: string;
  phone: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export function mapBackendUserToFrontend(
  user: BackendUserResponse,
  interestedStream: StreamType = "Engineering"
): User {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    mobile: user.phone,
    whatsapp: user.phone,
    role: user.role === "STUDENT" ? "student" : "admin",
    interestedStream,
    isActive: user.status === "ACTIVE",
    createdAt: user.createdAt
      ? user.createdAt.split("T")[0]
      : new Date().toISOString().split("T")[0],
  };
}

export async function registerStudentApi(
  payload: RegisterStudentPayload
): Promise<BackendAuthResponse> {
  return apiV1Request<BackendAuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
    skipRefresh: true,
  });
}

export async function loginApi(
  payload: LoginPayload
): Promise<BackendAuthResponse> {
  return apiV1Request<BackendAuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
    skipRefresh: true,
  });
}

export async function logoutApi(refreshToken: string | null): Promise<void> {
  await apiV1Request<null>("/api/v1/auth/logout", {
    method: "POST",
    body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    skipAuth: true,
    skipRefresh: true,
  });
}

export async function getCurrentUserApi(): Promise<BackendUserResponse> {
  return apiV1Request<BackendUserResponse>("/api/v1/auth/me", {
    method: "GET",
  });
}

import type {
  AdmissionApplication,
  Order,
  OrderStatus,
  PlatformNotification,
  StudentProfile,
} from "@/lib/types/platform";

export type BackendGender = "MALE" | "FEMALE";

export interface BackendStudentProfileResponse {
  id: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  constituencyId: string | null;
  constituencyName: string | null;
  schoolId: string | null;
  schoolName: string | null;
  targetExam: string | null;
  dateOfBirth: string | null;
  gender: BackendGender | null;
  category: string | null;
  fatherName: string | null;
  fatherPhone: string | null;
  fatherOccupation: string | null;
  motherName: string | null;
  motherPhone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertStudentProfilePayload {
  constituencyId?: string | null;
  schoolId?: string | null;
  targetExam?: string | null;
  dateOfBirth?: string | null;
  gender?: BackendGender | null;
  category?: string | null;
  fatherName?: string | null;
  fatherPhone?: string | null;
  fatherOccupation?: string | null;
  motherName?: string | null;
  motherPhone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: number | null;
}

export interface BackendAcademicRecordResponse {
  id: string;
  studentId: string;
  academicLevel: string;
  schoolName: string | null;
  boardName: string | null;
  passingYear: number | null;
  totalMarks: number | null;
  obtainedMarks: number | null;
  percentage: number | null;
  createdAt: string;
}

export interface AddAcademicRecordPayload {
  academicLevel: string;
  schoolName?: string;
  boardName?: string;
  passingYear?: number;
  totalMarks?: number;
  obtainedMarks?: number;
  percentage?: number;
}

export type BackendNotificationType =
  | "APPLICATION"
  | "ADMISSION"
  | "ENQUIRY"
  | "PAYMENT"
  | "SYSTEM";

export interface BackendNotificationResponse {
  id: string;
  userId: string;
  title: string;
  message: string;
  notificationType: BackendNotificationType;
  referenceType: string | null;
  referenceId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface SendNotificationPayload {
  userId: string;
  title: string;
  message: string;
  notificationType: BackendNotificationType;
  referenceType?: string;
  referenceId?: string;
}

export type BackendApplicationStatus =
  | "DRAFT"
  | "PENDING_PAYMENT"
  | "SUBMITTED"
  | "IN_REVIEW"
  | "DOCUMENTS_REQUIRED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export interface BackendApplicationServiceResponse {
  id: string;
  name: string;
  serviceCode: string;
  description: string | null;
  examId: string | null;
  baseFee: number;
  gstPercentage: number;
  isActive: boolean;
}

export interface BackendStudentApplicationResponse {
  id: string;
  studentId: string;
  applicationServiceId: string;
  orderId: string | null;
  applicationNumber: string | null;
  examSession: string | null;
  status: BackendApplicationStatus;
  serviceFee: number;
  gstAmount: number;
  totalAmount: number;
  assignedStaffId: string | null;
  remarks: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type BackendOrderStatus =
  | "CREATED"
  | "PENDING_PAYMENT"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export interface BackendOrderItemDto {
  id?: string;
  itemType: string;
  itemId?: string;
  referenceId?: string;
  productId?: string;
  targetId?: string;
  title?: string | null;
  itemTitle?: string | null;
  itemName?: string | null;
  name?: string | null;
  price?: number | null;
  unitPrice?: number | null;
  totalPrice?: number | null;
  amount?: number | null;
  itemPrice?: number | null;
  lineTotal?: number | null;
  quantity?: number | null;
}

export interface BackendOrderResponse {
  id: string;
  orderNumber: string;
  userId: string;
  subtotalAmount: number;
  discountAmount: number;
  gstAmount: number;
  totalAmount: number;
  orderStatus: BackendOrderStatus;
  couponCode?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  items?: BackendOrderItemDto[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  userId: string;
  couponCode?: string;
  discountAmount: number;
  items: Array<{
    itemType: "course" | "test_paper" | "test_series" | "package";
    itemId: string;
    title: string;
    price: number;
  }>;
}

export function mapBackendProfileToFrontend(
  p: BackendStudentProfileResponse,
  prev: StudentProfile
): StudentProfile {
  return {
    ...prev,
    userId: p.userId,
    fullName: p.fullName || prev.fullName,
    email: p.email || prev.email,
    dateOfBirth: p.dateOfBirth || "",
    gender: p.gender === "MALE" ? "Male" : p.gender === "FEMALE" ? "Female" : "",
    category: p.category || "General",
    parentName: p.fatherName || p.motherName || "",
    parentPhone: p.fatherPhone || p.motherPhone || "",
    domicileState: p.state || "",
    cityAndAddress: [p.address, p.city, p.pincode ? String(p.pincode) : ""]
      .filter(Boolean)
      .join(", "),
    schoolName: p.schoolName || prev.schoolName,
    preferredExams: p.targetExam
      ? p.targetExam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : prev.preferredExams,
  };
}

const NOTIF_TYPE_TO_CATEGORY: Record<
  BackendNotificationType,
  PlatformNotification["category"]
> = {
  APPLICATION: "Counseling",
  ADMISSION: "Counseling",
  ENQUIRY: "Counseling",
  PAYMENT: "System",
  SYSTEM: "Exam Alert",
};

export function mapCategoryToBackendNotificationType(
  category: PlatformNotification["category"]
): BackendNotificationType {
  switch (category) {
    case "Counseling":
      return "ADMISSION";
    case "Test Series":
      return "APPLICATION";
    case "Exam Alert":
    case "System":
    default:
      return "SYSTEM";
  }
}

export function mapBackendNotificationToFrontend(
  n: BackendNotificationResponse
): PlatformNotification {
  return {
    id: n.id,
    title: n.title,
    message: n.message,
    category: NOTIF_TYPE_TO_CATEGORY[n.notificationType] ?? "System",
    date: n.createdAt ? n.createdAt.split("T")[0] : new Date().toISOString().split("T")[0],
    isRead: Boolean(n.isRead),
  };
}

const BACKEND_APP_STATUS_MAP: Record<BackendApplicationStatus, ApplicationStatus> = {
  DRAFT: "Submitted",
  PENDING_PAYMENT: "Submitted",
  SUBMITTED: "Submitted",
  IN_REVIEW: "Under Review",
  DOCUMENTS_REQUIRED: "Documents Required",
  IN_PROGRESS: "Counseling In Progress",
  COMPLETED: "Admission Guidance Completed",
  REJECTED: "Closed",
  CANCELLED: "Closed",
};

export function mapBackendApplicationToFrontend(
  a: BackendStudentApplicationResponse,
  studentName: string,
  serviceName?: string
): AdmissionApplication {
  const created = a.createdAt ? a.createdAt.split("T")[0] : new Date().toISOString().split("T")[0];
  const updated = a.updatedAt ? a.updatedAt.split("T")[0] : created;
  const mappedStatus = BACKEND_APP_STATUS_MAP[a.status] ?? "Submitted";
  return {
    id: a.id,
    referenceNumber: a.applicationNumber || a.id.slice(0, 8).toUpperCase(),
    studentId: a.studentId,
    studentName,
    stream: serviceName || "Admission Guidance",
    targetExams: a.examSession ? [a.examSession] : [],
    packages: serviceName ? [serviceName] : [],
    certifications: [],
    targetSegment: "All Eligible Institutes",
    annualFeeBudget: `₹${Number(a.totalAmount ?? 0).toLocaleString("en-IN")}`,
    status: mappedStatus,
    assignedCounselor: a.assignedStaffId ? "Assigned Counselor" : "Pending Assignment",
    priority: "Warm",
    internalNotes: a.remarks ?? undefined,
    submittedAt: created,
    lastUpdated: updated,
    timeline: [
      {
        status: mappedStatus,
        date: updated,
        note: a.remarks || `Application status: ${mappedStatus}`,
      },
    ],
  };
}

const BACKEND_ORDER_STATUS_MAP: Record<BackendOrderStatus, OrderStatus> = {
  CREATED: "Pending",
  PENDING_PAYMENT: "Pending",
  PAID: "Payment Successful",
  FAILED: "Failed",
  CANCELLED: "Failed",
  REFUNDED: "Refunded",
};

function mapBackendOrderItemType(
  raw: string
): "course" | "test_paper" | "test_series" | "package" {
  const lower = raw.toLowerCase();
  if (lower.includes("test_paper") || lower === "testpaper") return "test_paper";
  if (lower.includes("test_series") || lower === "testseries") return "test_series";
  if (lower.includes("course")) return "course";
  return "package";
}

export function mapBackendOrderToFrontend(
  o: BackendOrderResponse,
  studentName: string
): Order {
  const mappedStatus = BACKEND_ORDER_STATUS_MAP[o.orderStatus] ?? "Pending";
  const date = o.createdAt ? o.createdAt.split("T")[0] : new Date().toISOString().split("T")[0];
  const mappedItems =
    o.items && o.items.length > 0
      ? o.items.map((it) => {
          const resolvedTitle =
            it.title ||
            it.itemTitle ||
            it.itemName ||
            it.name ||
            `Order #${o.orderNumber}`;
          const rawPrice =
            it.price ??
            it.unitPrice ??
            it.totalPrice ??
            it.amount ??
            it.itemPrice ??
            it.lineTotal ??
            (o.items && o.items.length === 1 ? o.subtotalAmount : 0);
          return {
            id:
              it.itemId ||
              it.referenceId ||
              it.productId ||
              it.targetId ||
              it.id ||
              o.id,
            itemType: mapBackendOrderItemType(it.itemType),
            title: resolvedTitle,
            price: Number(rawPrice ?? 0),
          };
        })
      : [
          {
            id: o.id,
            itemType: "package" as const,
            title: `Order #${o.orderNumber}`,
            price: Number(o.totalAmount ?? 0),
          },
        ];
  return {
    id: o.orderNumber || o.id,
    studentId: o.userId,
    studentName,
    items: mappedItems,
    subtotal: Number(o.subtotalAmount ?? 0),
    discountAmount: Number(o.discountAmount ?? 0),
    totalAmount: Number(o.totalAmount ?? 0),
    couponCode: o.couponCode ?? undefined,
    status: mappedStatus,
    payment: {
      id: o.razorpayPaymentId || o.id,
      orderId: o.orderNumber || o.id,
      gateway: "razorpay",
      razorpayOrderId: o.razorpayOrderId ?? undefined,
      razorpayPaymentId: o.razorpayPaymentId ?? undefined,
      amount: Number(o.totalAmount ?? 0),
      status: mappedStatus,
      verifiedByBackend: mappedStatus === "Payment Successful",
      createdAt: date,
    },
    createdAt: date,
    isDemoOrder: false,
  };
}

export interface CreateStudentProfilePayload {
  userId: string;
  fullName?: string;
  email?: string;
  phone?: string;
}

export async function createStudentProfileApi(
  payload: CreateStudentProfilePayload
): Promise<BackendStudentProfileResponse> {
  return apiV1Request<BackendStudentProfileResponse>("/api/v1/students", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getStudentProfileByUserIdApi(
  userId: string
): Promise<BackendStudentProfileResponse> {
  return apiV1Request<BackendStudentProfileResponse>(
    `/api/v1/students/by-user/${userId}`,
    { method: "GET" }
  );
}

export async function upsertStudentProfileByUserIdApi(
  userId: string,
  payload: UpsertStudentProfilePayload
): Promise<BackendStudentProfileResponse> {
  return apiV1Request<BackendStudentProfileResponse>(
    `/api/v1/students/by-user/${userId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export async function getAcademicRecordsApi(
  studentId: string
): Promise<BackendAcademicRecordResponse[]> {
  return apiV1Request<BackendAcademicRecordResponse[]>(
    `/api/v1/students/${studentId}/academic-records`,
    { method: "GET" }
  );
}

export async function addAcademicRecordApi(
  studentId: string,
  payload: AddAcademicRecordPayload
): Promise<BackendAcademicRecordResponse> {
  return apiV1Request<BackendAcademicRecordResponse>(
    `/api/v1/students/${studentId}/academic-records`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteAcademicRecordApi(
  studentId: string,
  recordId: string
): Promise<void> {
  await apiV1Request<null>(
    `/api/v1/students/${studentId}/academic-records/${recordId}`,
    { method: "DELETE" }
  );
}

export async function getUserNotificationsApi(
  userId: string
): Promise<BackendNotificationResponse[]> {
  return apiV1Request<BackendNotificationResponse[]>(
    `/api/v1/notifications/user/${userId}`,
    { method: "GET" }
  );
}

export async function markNotificationReadApi(
  notificationId: string,
  userId: string
): Promise<BackendNotificationResponse> {
  return apiV1Request<BackendNotificationResponse>(
    `/api/v1/notifications/${notificationId}/read?userId=${encodeURIComponent(userId)}`,
    { method: "PATCH" }
  );
}

export async function markAllNotificationsReadApi(userId: string): Promise<void> {
  await apiV1Request<null>(`/api/v1/notifications/user/${userId}/read-all`, {
    method: "PATCH",
  });
}

export async function sendNotificationApi(
  payload: SendNotificationPayload
): Promise<BackendNotificationResponse> {
  return apiV1Request<BackendNotificationResponse>("/api/v1/notifications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getApplicationServicesApi(): Promise<
  BackendApplicationServiceResponse[]
> {
  return apiV1Request<BackendApplicationServiceResponse[]>(
    "/api/v1/application-services",
    { method: "GET", skipAuth: true }
  );
}

export async function createStudentApplicationApi(payload: {
  studentId: string;
  applicationServiceId: string;
  examSession?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}): Promise<BackendStudentApplicationResponse> {
  return apiV1Request<BackendStudentApplicationResponse>("/api/v1/applications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getApplicationsByStudentApi(
  studentId: string
): Promise<BackendStudentApplicationResponse[]> {
  return apiV1Request<BackendStudentApplicationResponse[]>(
    `/api/v1/applications/student/${studentId}`,
    { method: "GET" }
  );
}

export async function getAllOrdersApi(): Promise<BackendOrderResponse[]> {
  return apiV1Request<BackendOrderResponse[]>("/api/v1/orders", {
    method: "GET",
  });
}

export async function getUserOrdersApi(
  userId: string
): Promise<BackendOrderResponse[]> {
  return apiV1Request<BackendOrderResponse[]>(`/api/v1/orders/user/${userId}`, {
    method: "GET",
  });
}

function toBackendOrderItemType(
  itemType: "course" | "test_paper" | "test_series" | "package"
): "COURSE" | "TEST_PAPER" | "TEST_SERIES" | "PACKAGE" {
  switch (itemType) {
    case "test_paper":
      return "TEST_PAPER";
    case "test_series":
      return "TEST_SERIES";
    case "course":
      return "COURSE";
    case "package":
    default:
      return "PACKAGE";
  }
}

export async function createOrderApi(
  payload: CreateOrderPayload
): Promise<BackendOrderResponse> {
  return apiV1Request<BackendOrderResponse>("/api/v1/orders", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      items: payload.items.map((item) => ({
        ...item,
        itemType: toBackendOrderItemType(item.itemType),
      })),
    }),
  });
}

export async function getUsersByRoleApi(
  role: BackendUserRole
): Promise<BackendUserResponse[]> {
  return apiV1Request<BackendUserResponse[]>(`/api/v1/users/role/${role}`, {
    method: "GET",
  });
}

export async function updateUserStatusApi(
  userId: string,
  status: BackendUserStatus
): Promise<BackendUserResponse> {
  return apiV1Request<BackendUserResponse>(`/api/v1/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

import type {
  Coupon,
  PublicTestQuestion,
  TestDifficulty,
  TestPaper,
  TestQuestion,
  TestResult,
  TestSeriesBundle,
} from "@/lib/types/platform";

export interface ForgotPasswordResponse {
  message: string;
  resetToken: string | null;
  expiresInSeconds: number;
}

export async function forgotPasswordApi(
  identifier: string
): Promise<ForgotPasswordResponse> {
  return apiV1Request<ForgotPasswordResponse>("/api/v1/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ identifier }),
    skipAuth: true,
    skipRefresh: true,
  });
}

export async function resetPasswordApi(payload: {
  token: string;
  newPassword: string;
}): Promise<void> {
  await apiV1Request<null>("/api/v1/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true,
    skipRefresh: true,
  });
}

export async function changePasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<BackendAuthResponse> {
  const res = await apiV1Request<BackendAuthResponse>("/api/v1/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  updateStoredTokens({
    accessToken: res.accessToken,
    refreshToken: res.refreshToken,
    user: mapBackendUserToFrontend(res.user),
  });
  return res;
}

export interface BackendCouponResponse {
  id: string;
  code: string;
  discountPercent: number;
  description: string | null;
  active: boolean;
  expiryDate: string;
}

export interface BackendCouponValidationResponse {
  valid: boolean;
  code: string;
  discountPercent: number;
  discountAmount: number;
  finalTotal: number;
  message: string;
}

export function mapBackendCouponToFrontend(c: BackendCouponResponse): Coupon {
  return {
    id: c.id,
    code: c.code,
    discountPercent: c.discountPercent,
    description: c.description || `${c.discountPercent}% discount code`,
    isActive: c.active,
    expiryDate: c.expiryDate,
  };
}

export async function getCouponsApi(): Promise<BackendCouponResponse[]> {
  return apiV1Request<BackendCouponResponse[]>("/api/v1/coupons", {
    method: "GET",
  });
}

export async function upsertCouponApi(payload: {
  code: string;
  discountPercent: number;
  description?: string;
  active?: boolean;
  expiryDate: string;
}): Promise<BackendCouponResponse> {
  return apiV1Request<BackendCouponResponse>("/api/v1/coupons", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateCouponStatusApi(
  id: string,
  isActive: boolean
): Promise<BackendCouponResponse> {
  return apiV1Request<BackendCouponResponse>(`/api/v1/coupons/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function deleteCouponApi(id: string): Promise<void> {
  await apiV1Request<null>(`/api/v1/coupons/${id}`, {
    method: "DELETE",
  });
}

export async function validateCouponApi(payload: {
  code: string;
  subtotal: number;
}): Promise<BackendCouponValidationResponse> {
  return apiV1Request<BackendCouponValidationResponse>(
    "/api/v1/coupons/validate",
    {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    }
  );
}

export type BackendTestDifficulty = "EASY" | "MODERATE" | "HARD";
export type BackendTestMainCategory = "ENGINEERING" | "MEDICAL" | "OTHER";

export interface BackendTestQuestionResponse {
  id: string;
  subject: string;
  topic: string;
  difficulty: BackendTestDifficulty;
  questionText: string;
  questionImage?: string | null;
  options: [string, string, string, string];
  correctOptionIndex: number;
  explanation: string | null;
  marks: number;
  negativeMarks: number;
}

export interface BackendPublicTestQuestionResponse {
  id: string;
  subject: string;
  topic: string;
  difficulty: BackendTestDifficulty;
  questionText: string;
  questionImage?: string | null;
  options: [string, string, string, string];
  marks: number;
  negativeMarks: number;
}

export interface BackendTestPaperResponse {
  id: string;
  slug: string;
  title: string;
  mainCategory: BackendTestMainCategory;
  examCategory: string;
  examYear: string;
  subject: string;
  totalQuestions: number;
  maxMarks: number;
  durationMinutes: number;
  difficulty: BackendTestDifficulty;
  price: number;
  isFree: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  isArchived: boolean;
  instructions: string[];
  questionIds: string[];
}

export interface BackendTestPaperDetailResponse {
  paper: BackendTestPaperResponse;
  questions: BackendPublicTestQuestionResponse[];
}

export interface BackendTestResultResponse {
  id: string;
  attemptId: string;
  studentId: string | null;
  studentName?: string | null;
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
  status?: string | null;
  submissionStatus?: string | null;
  cheatingAttempts?: number | null;
  finalViolationReason?: string | null;
  autoSubmitted?: boolean | null;
  violations?: TestResult["violations"];
  evaluations: Array<{
    questionId: string;
    questionText: string;
    subject: string;
    options: [string, string, string, string];
    selectedIndex: number | null;
    correctIndex: number;
    isCorrect: boolean;
    isUnanswered: boolean;
    marksAwarded: number;
    explanation: string | null;
  }>;
}

export interface BackendTestSeriesResponse {
  id: string;
  title: string;
  category: BackendTestMainCategory;
  description: string | null;
  testPaperIds: string[];
  originalPrice: number;
  discountedPrice: number;
  isPublished: boolean;
}

function mapDifficultyFromBackend(d: BackendTestDifficulty): TestDifficulty {
  switch (d) {
    case "EASY":
      return "Easy";
    case "HARD":
      return "Hard";
    default:
      return "Moderate";
  }
}

function mapDifficultyToBackend(d: TestDifficulty): BackendTestDifficulty {
  switch (d) {
    case "Easy":
      return "EASY";
    case "Hard":
      return "HARD";
    default:
      return "MODERATE";
  }
}

export function mapMainCatFromBackend(
  c: BackendTestMainCategory
): TestPaper["mainCategory"] {
  switch (c) {
    case "ENGINEERING":
      return "Engineering";
    case "MEDICAL":
      return "Medical";
    default:
      return "Other";
  }
}

function mapMainCatToBackend(
  c: TestPaper["mainCategory"]
): BackendTestMainCategory {
  switch (c) {
    case "Engineering":
      return "ENGINEERING";
    case "Medical":
      return "MEDICAL";
    default:
      return "OTHER";
  }
}

export function mapBackendQuestionToFrontend(
  q: BackendTestQuestionResponse
): TestQuestion {
  return {
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    difficulty: mapDifficultyFromBackend(q.difficulty),
    questionText: q.questionText,
    questionImage: q.questionImage ?? undefined,
    options: q.options,
    correctOptionIndex: q.correctOptionIndex,
    explanation: q.explanation ?? "",
    marks: q.marks,
    negativeMarks: q.negativeMarks,
  };
}

export function mapBackendPublicQuestionToFrontend(
  q: BackendPublicTestQuestionResponse
): PublicTestQuestion {
  return {
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    difficulty: mapDifficultyFromBackend(q.difficulty),
    questionText: q.questionText,
    questionImage: q.questionImage ?? undefined,
    options: q.options,
    marks: q.marks,
    negativeMarks: q.negativeMarks,
  };
}

function resolveBooleanField(
  obj: Record<string, unknown>,
  keys: string[]
): boolean | undefined {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val !== 0;
    if (typeof val === "string") {
      const normalized = val.trim().toLowerCase();
      if (normalized === "true" || normalized === "1") return true;
      if (normalized === "false" || normalized === "0") return false;
    }
  }
  return undefined;
}

function normalizeIdArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const ids: string[] = [];
  for (const entry of val) {
    if (typeof entry === "string" && entry.trim()) {
      ids.push(entry.trim());
    } else if (
      entry &&
      typeof entry === "object" &&
      "id" in entry &&
      typeof (entry as { id?: unknown }).id === "string"
    ) {
      const id = (entry as { id: string }).id.trim();
      if (id) ids.push(id);
    }
  }
  return Array.from(new Set(ids));
}

function unwrapArrayPayload<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  if ("data" in obj && obj.data !== undefined && obj.data !== payload) {
    return unwrapArrayPayload<T>(obj.data);
  }
  for (const key of [
    "content",
    "items",
    "results",
    "records",
    "testSeries",
    "packages",
    "tests",
  ]) {
    if (Array.isArray(obj[key])) {
      return obj[key] as T[];
    }
  }
  return [];
}

async function fetchPublicOrAdminList<T extends object>(
  path: string,
  includeAll: boolean
): Promise<T[]> {
  let raw: unknown;
  try {
    raw = await apiRequest<unknown>(path, {
      method: "GET",
      skipAuth: !includeAll,
      cache: "no-store",
    });
  } catch (err) {
    if (
      !includeAll &&
      err instanceof ApiClientError &&
      (err.status === 401 || err.status === 403) &&
      getAccessToken()
    ) {
      raw = await apiRequest<unknown>(path, {
        method: "GET",
        skipAuth: false,
        cache: "no-store",
      });
    } else {
      throw err;
    }
  }

  const list = unwrapArrayPayload<T>(raw);
  if (includeAll) return list;

  return list.map((item) => {
    const rec = item as Record<string, unknown>;
    const explicitPublished = resolveBooleanField(rec, [
      "isPublished",
      "published",
      "isActive",
      "active",
    ]);
    const explicitArchived =
      resolveBooleanField(rec, ["isArchived", "archived"]) ?? false;
    if (explicitPublished === undefined && !explicitArchived) {
      return { ...item, isPublished: true };
    }
    return item;
  });
}

export function mapBackendTestPaperToFrontend(
  p: BackendTestPaperResponse
): TestPaper {
  const raw = p as unknown as Record<string, unknown>;
  const numericPrice = Math.max(0, Number(p.price ?? raw.price ?? 0));
  const explicitFree = resolveBooleanField(raw, ["isFree", "free"]);
  const resolvedIsFree =
    numericPrice > 0 ? false : Boolean(explicitFree ?? p.isFree);
  const resolvedPublished =
    resolveBooleanField(raw, [
      "isPublished",
      "published",
      "isActive",
      "active",
    ]) ?? false;
  const resolvedFeatured =
    resolveBooleanField(raw, ["isFeatured", "featured"]) ?? false;
  const resolvedArchived =
    resolveBooleanField(raw, ["isArchived", "archived"]) ?? false;
  const rawQIds =
    raw.questionIds ?? raw.questions ?? p.questionIds ?? [];
  return {
    id: String(p.id ?? raw.id ?? ""),
    slug: String(p.slug ?? raw.slug ?? p.id ?? ""),
    title: String(p.title ?? raw.name ?? ""),
    mainCategory: mapMainCatFromBackend(p.mainCategory),
    examCategory: p.examCategory ?? "",
    examYear: p.examYear ?? "",
    subject: p.subject ?? "",
    totalQuestions: Number(p.totalQuestions ?? 0) || 0,
    maxMarks: Number(p.maxMarks ?? 0) || 0,
    durationMinutes: Number(p.durationMinutes ?? 0) || 0,
    difficulty: mapDifficultyFromBackend(p.difficulty),
    price: resolvedIsFree ? 0 : numericPrice,
    isFree: resolvedIsFree,
    isPublished: resolvedPublished,
    isFeatured: resolvedFeatured,
    isArchived: resolvedArchived,
    instructions: Array.isArray(p.instructions) ? p.instructions : [],
    questionIds: normalizeIdArray(rawQIds),
  };
}

export function mapBackendTestResultToFrontend(
  r: BackendTestResultResponse
): TestResult {
  const rawStatus = (r.status || r.submissionStatus || "").toLowerCase();
  const isCheating =
    rawStatus.includes("cheat") || Number(r.cheatingAttempts ?? 0) >= 3;
  return {
    id: r.id,
    attemptId: r.attemptId,
    studentId: r.studentId ?? "guest",
    studentName: r.studentName ?? undefined,
    testPaperId: r.testPaperId,
    testTitle: r.testTitle,
    examCategory: r.examCategory,
    score: r.score,
    maxMarks: r.maxMarks,
    correctCount: r.correctCount,
    incorrectCount: r.incorrectCount,
    unansweredCount: r.unansweredCount,
    accuracyPercentage: r.accuracyPercentage,
    timeTakenSeconds: r.timeTakenSeconds,
    submittedAt: r.submittedAt
      ? r.submittedAt.split("T")[0]
      : new Date().toISOString().split("T")[0],
    status: isCheating ? "Cheating Detected" : "Completed",
    cheatingAttempts:
      typeof r.cheatingAttempts === "number" ? r.cheatingAttempts : 0,
    finalViolationReason: r.finalViolationReason ?? undefined,
    autoSubmitted: Boolean(r.autoSubmitted),
    violations: Array.isArray(r.violations) ? r.violations : undefined,
    evaluations: (r.evaluations ?? []).map((e) => ({
      questionId: e.questionId,
      questionText: e.questionText,
      subject: e.subject,
      options: e.options,
      selectedIndex: e.selectedIndex,
      correctIndex: e.correctIndex,
      isCorrect: e.isCorrect,
      isUnanswered: e.isUnanswered,
      marksAwarded: e.marksAwarded,
      explanation: e.explanation ?? "",
    })),
  };
}

export function mapBackendTestSeriesToFrontend(
  b: BackendTestSeriesResponse
): TestSeriesBundle {
  const raw = b as unknown as Record<string, unknown>;
  const rawCat = String(raw.category ?? b.category ?? "ENGINEERING")
    .trim()
    .toUpperCase();
  const resolvedPublished =
    resolveBooleanField(raw, [
      "isPublished",
      "published",
      "isActive",
      "active",
    ]) ?? false;
  const resolvedArchived =
    resolveBooleanField(raw, ["isArchived", "archived"]) ?? false;
  const rawPaperIds =
    raw.testPaperIds ??
    raw.paperIds ??
    raw.includedTestIds ??
    raw.testIds ??
    raw.testPapers ??
    b.testPaperIds;
  const rawOriginal = Number(
    raw.originalPrice ?? raw.mrp ?? raw.actualPrice ?? raw.price ?? 0
  );
  const rawDiscounted = Number(
    raw.discountedPrice ?? raw.price ?? raw.salePrice ?? rawOriginal
  );
  return {
    id: String(raw.id ?? raw.seriesId ?? b.id ?? ""),
    title: String(raw.title ?? raw.name ?? b.title ?? ""),
    category: rawCat === "MEDICAL" ? "Medical" : "Engineering",
    description: String(raw.description ?? b.description ?? ""),
    testPaperIds: normalizeIdArray(rawPaperIds),
    originalPrice: Number.isFinite(rawOriginal) ? Math.max(0, rawOriginal) : 0,
    discountedPrice: Number.isFinite(rawDiscounted)
      ? Math.max(0, rawDiscounted)
      : 0,
    isPublished: resolvedArchived ? false : resolvedPublished,
  };
}

export function toBackendQuestionPayload(q: TestQuestion) {
  return {
    subject: q.subject,
    topic: q.topic,
    difficulty: mapDifficultyToBackend(q.difficulty),
    questionText: q.questionText,
    questionImage: q.questionImage || null,
    options: q.options,
    correctOptionIndex: q.correctOptionIndex,
    explanation: q.explanation,
    marks: q.marks,
    negativeMarks: q.negativeMarks,
  };
}

export function toBackendTestPaperPayload(t: TestPaper) {
  const numericPrice = Math.max(0, Number(t.price ?? 0));
  const resolvedIsFree = numericPrice > 0 ? false : Boolean(t.isFree);
  return {
    slug: t.slug,
    title: t.title,
    mainCategory: mapMainCatToBackend(t.mainCategory),
    examCategory: t.examCategory,
    examYear: t.examYear,
    subject: t.subject,
    durationMinutes: t.durationMinutes,
    difficulty: mapDifficultyToBackend(t.difficulty),
    price: resolvedIsFree ? 0 : numericPrice,
    isFree: resolvedIsFree,
    isPublished: t.isPublished,
    isFeatured: Boolean(t.isFeatured),
    isArchived: Boolean(t.isArchived),
    instructions: t.instructions,
    questionIds: t.questionIds,
  };
}

export async function getQuestionsApi(): Promise<BackendTestQuestionResponse[]> {
  return apiV1Request<BackendTestQuestionResponse[]>("/api/v1/questions", {
    method: "GET",
  });
}

export async function createQuestionApi(
  q: TestQuestion
): Promise<BackendTestQuestionResponse> {
  return apiV1Request<BackendTestQuestionResponse>("/api/v1/questions", {
    method: "POST",
    body: JSON.stringify(toBackendQuestionPayload(q)),
  });
}

export async function updateQuestionApi(
  id: string,
  q: TestQuestion
): Promise<BackendTestQuestionResponse> {
  return apiV1Request<BackendTestQuestionResponse>(`/api/v1/questions/${id}`, {
    method: "PUT",
    body: JSON.stringify(toBackendQuestionPayload(q)),
  });
}

export interface BackendBulkImportQuestionsResponse {
  totalRows: number;
  addedCount: number;
  skippedCount: number;
  reusedCount?: number;
  inserted: BackendTestQuestionResponse[];
  existingQuestionIds?: string[];
  matchedQuestions?: BackendTestQuestionResponse[];
  skippedQuestions?: Array<{ subject: string; questionText: string }>;
}

export async function bulkImportQuestionsWithSummaryApi(
  items: TestQuestion[]
): Promise<BackendBulkImportQuestionsResponse> {
  const res = await apiV1Request<
    BackendBulkImportQuestionsResponse | BackendTestQuestionResponse[]
  >("/api/v1/questions/bulk", {
    method: "POST",
    body: JSON.stringify(items.map(toBackendQuestionPayload)),
  });

  if (Array.isArray(res)) {
    return {
      totalRows: items.length,
      addedCount: res.length,
      skippedCount: Math.max(0, items.length - res.length),
      reusedCount: 0,
      inserted: res,
      existingQuestionIds: [],
      matchedQuestions: [],
      skippedQuestions: [],
    };
  }

  return {
    totalRows: res.totalRows ?? items.length,
    addedCount: res.addedCount ?? res.inserted.length,
    skippedCount:
      res.skippedCount ?? Math.max(0, items.length - res.inserted.length),
    reusedCount: res.reusedCount ?? res.existingQuestionIds?.length ?? 0,
    inserted: res.inserted ?? [],
    existingQuestionIds: res.existingQuestionIds ?? [],
    matchedQuestions: res.matchedQuestions ?? [],
    skippedQuestions: res.skippedQuestions ?? [],
  };
}

export async function bulkImportQuestionsApi(
  items: TestQuestion[]
): Promise<BackendTestQuestionResponse[]> {
  const summary = await bulkImportQuestionsWithSummaryApi(items);
  return summary.inserted;
}

export async function deleteQuestionApi(id: string): Promise<void> {
  await apiV1Request<null>(`/api/v1/questions/${id}`, { method: "DELETE" });
}

export async function getTestPapersApi(
  includeAll = false
): Promise<BackendTestPaperResponse[]> {
  return fetchPublicOrAdminList<BackendTestPaperResponse>(
    `/api/v1/tests${includeAll ? "?includeAll=true" : ""}`,
    includeAll
  );
}

export async function getTestPaperDetailApi(
  slugOrId: string
): Promise<BackendTestPaperDetailResponse> {
  return apiV1Request<BackendTestPaperDetailResponse>(
    `/api/v1/tests/${encodeURIComponent(slugOrId)}`,
    { method: "GET" }
  );
}

export async function createTestPaperApi(
  t: TestPaper
): Promise<BackendTestPaperResponse> {
  return apiV1Request<BackendTestPaperResponse>("/api/v1/tests", {
    method: "POST",
    body: JSON.stringify(toBackendTestPaperPayload(t)),
  });
}

export async function updateTestPaperApi(
  id: string,
  t: TestPaper
): Promise<BackendTestPaperResponse> {
  return apiV1Request<BackendTestPaperResponse>(`/api/v1/tests/${id}`, {
    method: "PUT",
    body: JSON.stringify(toBackendTestPaperPayload(t)),
  });
}

export async function deleteTestPaperApi(id: string): Promise<string> {
  const res = await apiRequest<ApiResponse<null>>(
    `/api/v1/tests/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return res?.message || "Test paper deleted";
}

export async function submitTestAttemptApi(
  testPaperId: string,
  payload: {
    answers: Record<string, number | null>;
    timeTakenSeconds: number;
    security?: {
      attemptSessionId?: string;
      status: TestResult["status"];
      cheatingAttempts: number;
      finalViolationReason?: string;
      autoSubmitted: boolean;
      violations: NonNullable<TestResult["violations"]>;
    };
  }
): Promise<BackendTestResultResponse> {
  const sanitizedAnswers: Record<string, number> = {};
  for (const [qid, val] of Object.entries(payload.answers)) {
    if (val !== null && val !== undefined) {
      sanitizedAnswers[qid] = val;
    }
  }
  return apiV1Request<BackendTestResultResponse>(
    `/api/v1/tests/${testPaperId}/submit`,
    {
      method: "POST",
      body: JSON.stringify({
        answers: sanitizedAnswers,
        timeTakenSeconds: payload.timeTakenSeconds,
        ...(payload.security ? { security: payload.security } : {}),
      }),
    }
  );
}

export async function getMyTestResultsApi(): Promise<
  BackendTestResultResponse[]
> {
  return apiV1Request<BackendTestResultResponse[]>("/api/v1/tests/results/me", {
    method: "GET",
  });
}

export async function getTestSeriesApi(
  includeAll = false
): Promise<BackendTestSeriesResponse[]> {
  return fetchPublicOrAdminList<BackendTestSeriesResponse>(
    `/api/v1/test-series${includeAll ? "?includeAll=true" : ""}`,
    includeAll
  );
}

export async function createTestSeriesApi(
  b: TestSeriesBundle
): Promise<BackendTestSeriesResponse> {
  return apiV1Request<BackendTestSeriesResponse>("/api/v1/test-series", {
    method: "POST",
    body: JSON.stringify({
      title: b.title,
      category: b.category === "Medical" ? "MEDICAL" : "ENGINEERING",
      description: b.description,
      originalPrice: b.originalPrice,
      discountedPrice: b.discountedPrice,
      isPublished: b.isPublished,
      testPaperIds: b.testPaperIds,
    }),
  });
}

export async function updateTestSeriesApi(
  id: string,
  b: TestSeriesBundle
): Promise<BackendTestSeriesResponse> {
  return apiV1Request<BackendTestSeriesResponse>(`/api/v1/test-series/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      title: b.title,
      category: b.category === "Medical" ? "MEDICAL" : "ENGINEERING",
      description: b.description,
      originalPrice: b.originalPrice,
      discountedPrice: b.discountedPrice,
      isPublished: b.isPublished,
      testPaperIds: b.testPaperIds,
    }),
  });
}

import type { CourseMainCategory, CoursePackage } from "@/lib/types/platform";

export type BackendCourseMainCategory = "ENGINEERING" | "MEDICAL" | "OTHER";
export type BackendPackageCategory =
  | "ENGINEERING"
  | "MEDICAL"
  | "OTHER"
  | "ALL";

export interface BackendExamCategoryResponse {
  id: string;
  mainCategory: BackendTestMainCategory;
  name: string;
}

export interface BackendCoursePackageResponse {
  id: string;
  title: string;
  category: BackendPackageCategory;
  examCategory?: string | null;
  description: string | null;
  includedTestIds: string[];
  includedTestSeriesIds?: string[] | null;
  features?: string[] | null;
  duration: string | null;
  expiryDate?: string | null;
  thumbnailUrl?: string | null;
  originalPrice: number;
  discountedPrice: number;
  isFeatured: boolean;
  isPublished: boolean;
}

export function mapCourseMainCategoryFromBackend(
  cat: BackendCourseMainCategory
): CourseMainCategory {
  switch (cat) {
    case "MEDICAL":
      return "Medical";
    case "OTHER":
      return "Other";
    default:
      return "Engineering";
  }
}

export function mapCourseMainCategoryToBackend(
  cat: CourseMainCategory
): BackendCourseMainCategory {
  switch (cat) {
    case "Medical":
      return "MEDICAL";
    case "Other":
      return "OTHER";
    default:
      return "ENGINEERING";
  }
}

export function mapBackendExamCategoriesToRecord(
  items: BackendExamCategoryResponse[]
): { Engineering: string[]; Medical: string[]; Other: string[] } {
  const result: { Engineering: string[]; Medical: string[]; Other: string[] } = {
    Engineering: [],
    Medical: [],
    Other: [],
  };
  for (const item of items) {
    const key = mapMainCatFromBackend(item.mainCategory);
    if (!result[key].includes(item.name)) {
      result[key].push(item.name);
    }
  }
  return result;
}

export function mapBackendCoursePackageToFrontend(
  p: BackendCoursePackageResponse
): CoursePackage {
  const raw = p as unknown as Record<string, unknown>;
  const rawCat = String(raw.category ?? p.category ?? "ENGINEERING")
    .trim()
    .toUpperCase();
  const cat: CoursePackage["category"] =
    rawCat === "ALL"
      ? "All"
      : rawCat === "MEDICAL"
        ? "Medical"
        : rawCat === "OTHER"
          ? "Other"
          : "Engineering";
  const resolvedPublished =
    resolveBooleanField(raw, [
      "isPublished",
      "published",
      "isActive",
      "active",
    ]) ?? false;
  const resolvedFeatured =
    resolveBooleanField(raw, ["isFeatured", "featured"]) ?? false;
  const resolvedArchived =
    resolveBooleanField(raw, ["isArchived", "archived"]) ?? false;
  return {
    id: String(raw.id ?? p.id ?? ""),
    title: String(raw.title ?? raw.name ?? p.title ?? ""),
    category: cat,
    examCategory: String(raw.examCategory ?? p.examCategory ?? ""),
    description: String(raw.description ?? p.description ?? ""),
    includedTestIds: normalizeIdArray(
      raw.includedTestIds ?? raw.testPaperIds ?? p.includedTestIds
    ),
    includedTestSeriesIds: normalizeIdArray(
      raw.includedTestSeriesIds ?? p.includedTestSeriesIds
    ),
    features: Array.isArray(p.features) ? p.features : [],
    duration: String(raw.duration ?? p.duration ?? ""),
    expiryDate: String(raw.expiryDate ?? p.expiryDate ?? ""),
    thumbnailUrl: String(raw.thumbnailUrl ?? p.thumbnailUrl ?? ""),
    originalPrice: Number(p.originalPrice ?? 0) || 0,
    discountedPrice: Number(p.discountedPrice ?? p.originalPrice ?? 0) || 0,
    isFeatured: resolvedFeatured,
    isPublished: resolvedArchived ? false : resolvedPublished,
  };
}

function toBackendPackagePayload(p: CoursePackage) {
  const category: BackendPackageCategory =
    p.category === "All"
      ? "ALL"
      : mapCourseMainCategoryToBackend(p.category);
  return {
    title: p.title,
    category,
    examCategory: p.examCategory?.trim() || null,
    description: p.description,
    includedTestIds: p.includedTestIds,
    includedTestSeriesIds: p.includedTestSeriesIds ?? [],
    features: (p.features ?? []).map((f) => f.trim()).filter(Boolean),
    duration: p.duration,
    expiryDate: p.expiryDate?.trim() || null,
    thumbnailUrl: p.thumbnailUrl?.trim() || null,
    originalPrice: p.originalPrice,
    discountedPrice: p.discountedPrice,
    isFeatured: p.isFeatured,
    isPublished: p.isPublished,
  };
}

export async function getExamCategoriesApi(): Promise<
  BackendExamCategoryResponse[]
> {
  return apiV1Request<BackendExamCategoryResponse[]>(
    "/api/v1/test-categories",
    { method: "GET", skipAuth: true }
  );
}

export async function createExamCategoryApi(
  main: "Engineering" | "Medical" | "Other",
  name: string
): Promise<BackendExamCategoryResponse> {
  return apiV1Request<BackendExamCategoryResponse>(
    "/api/v1/test-categories",
    {
      method: "POST",
      body: JSON.stringify({
        mainCategory: mapMainCatToBackend(main),
        name,
      }),
    }
  );
}

export async function deleteExamCategoryApi(id: string): Promise<void> {
  await apiV1Request<null>(`/api/v1/test-categories/${id}`, {
    method: "DELETE",
  });
}

export async function getCoursePackagesApi(
  includeAll = false
): Promise<BackendCoursePackageResponse[]> {
  return fetchPublicOrAdminList<BackendCoursePackageResponse>(
    `/api/v1/course-packages${includeAll ? "?includeAll=true" : ""}`,
    includeAll
  );
}

export async function createCoursePackageApi(
  p: CoursePackage
): Promise<BackendCoursePackageResponse> {
  return apiV1Request<BackendCoursePackageResponse>(
    "/api/v1/course-packages",
    {
      method: "POST",
      body: JSON.stringify(toBackendPackagePayload(p)),
    }
  );
}

export async function updateCoursePackageApi(
  id: string,
  p: CoursePackage
): Promise<BackendCoursePackageResponse> {
  return apiV1Request<BackendCoursePackageResponse>(
    `/api/v1/course-packages/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(toBackendPackagePayload(p)),
    }
  );
}

export async function deleteCoursePackageApi(id: string): Promise<void> {
  await apiV1Request<null>(`/api/v1/course-packages/${id}`, {
    method: "DELETE",
  });
}
