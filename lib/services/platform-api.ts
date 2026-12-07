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
