import { apiRequest, apiV1Request } from "@/lib/services/api-client";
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
  amount: number; // in paise (minimum 100)
  currency?: string;
  receipt?: string;
  orderId?: string;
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

export interface BackendOrderResponse {
  id: string;
  orderNumber: string;
  userId: string;
  subtotalAmount: number;
  discountAmount: number;
  gstAmount: number;
  totalAmount: number;
  orderStatus: BackendOrderStatus;
  createdAt: string;
  updatedAt: string;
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

export function mapBackendOrderToFrontend(
  o: BackendOrderResponse,
  studentName: string
): Order {
  const mappedStatus = BACKEND_ORDER_STATUS_MAP[o.orderStatus] ?? "Pending";
  const date = o.createdAt ? o.createdAt.split("T")[0] : new Date().toISOString().split("T")[0];
  return {
    id: o.orderNumber || o.id,
    studentId: o.userId,
    studentName,
    items: [
      {
        id: o.id,
        itemType: "package",
        title: `Order #${o.orderNumber}`,
        price: Number(o.totalAmount ?? 0),
      },
    ],
    subtotal: Number(o.subtotalAmount ?? 0),
    discountAmount: Number(o.discountAmount ?? 0),
    totalAmount: Number(o.totalAmount ?? 0),
    status: mappedStatus,
    payment: {
      id: o.id,
      orderId: o.orderNumber || o.id,
      gateway: "razorpay",
      amount: Number(o.totalAmount ?? 0),
      status: mappedStatus,
      verifiedByBackend: mappedStatus === "Payment Successful",
      createdAt: date,
    },
    createdAt: date,
    isDemoOrder: false,
  };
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

export async function getUserOrdersApi(
  userId: string
): Promise<BackendOrderResponse[]> {
  return apiV1Request<BackendOrderResponse[]>(`/api/v1/orders/user/${userId}`, {
    method: "GET",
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
