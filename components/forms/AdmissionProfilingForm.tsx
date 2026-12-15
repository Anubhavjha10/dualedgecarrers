"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  Phone,
  RotateCcw,
} from "lucide-react";
import { BRAND } from "@/lib/site-data";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  createRazorpayOrderApi,
  getFormFeesApi,
  getRazorpayKeyApi,
  verifyRazorpayPaymentApi,
} from "@/lib/services/platform-api";
import { loadRazorpayCheckoutScript } from "@/lib/utils/razorpay";

export interface AdmissionProfileData {
  // Section 1: Candidate & Guardian Particulars
  studentName: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "";
  category: string;
  studentWhatsApp: string;
  parentPhone: string;
  parentName: string;
  domicileState: string;
  cityAndAddress: string;

  // Section 2: Academic Background
  academicStatus: string;
  board: string;
  tenthPercentage: string;
  twelfthPercentage: string;
  physicsMarks: string;
  chemistryMarks: string;
  mathematicsMarks: string;
  biologyMarks: string;
  schoolName: string;
  stream: string;

  // Section 3: Target Entrance Examinations
  engineeringExams: string[];
  medicalExams: string[];

  // Section 4: Services & Certification Enrollment
  admissionPackages: string[];
  technicalCertifications: string[];

  // Section 5: College Preferences & Financial Planning
  targetSegment: string;
  annualFeeBudget: string;

  // Section 6: Declaration
  declarationAccepted: boolean;
  studentSignature: string;
  parentSignature: string;

}

const INITIAL_FORM_DATA: AdmissionProfileData = {
  studentName: "",
  dateOfBirth: "",
  gender: "",
  category: "",
  studentWhatsApp: "",
  parentPhone: "",
  parentName: "",
  domicileState: "",
  cityAndAddress: "",

  academicStatus: "",
  board: "",
  tenthPercentage: "",
  twelfthPercentage: "",
  physicsMarks: "",
  chemistryMarks: "",
  mathematicsMarks: "",
  biologyMarks: "",
  schoolName: "",
  stream: "",

  engineeringExams: [],
  medicalExams: [],

  admissionPackages: [],
  technicalCertifications: [],

  targetSegment: "",
  annualFeeBudget: "",

  declarationAccepted: false,
  studentSignature: "",
  parentSignature: "",

};

const STEPS = [
  { id: 1, shortTitle: "Particulars", fullTitle: "Candidate & Guardian Particulars" },
  { id: 2, shortTitle: "Academics", fullTitle: "Academic Background" },
  { id: 3, shortTitle: "Exams", fullTitle: "Target Entrance Examinations" },
  { id: 4, shortTitle: "Services", fullTitle: "Services & Certification Enrollment" },
  { id: 5, shortTitle: "Preferences", fullTitle: "College Preferences & Financial Planning" },
  { id: 6, shortTitle: "Declaration", fullTitle: "Declaration & Authorization" },
  { id: 7, shortTitle: "Review", fullTitle: "Final Review & Submit" },
];

const CATEGORIES = ["General", "OBC-NCL", "EWS", "SC", "ST", "Other"];

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi (NCT)",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu & Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Other Union Territory",
];

const ACADEMIC_STATUSES = [
  "Class 12 Appearing",
  "Class 12 Passed",
  "1st Year Dropper",
  "2nd Year Dropper",
];

const BOARDS = ["CBSE", "ICSE", "State Board"];

const STREAMS = [
  "Engineering (PCM)",
  "Medical & Allied (PCB)",
  "Both (PCMB)",
  "Undecided",
];

const ENGINEERING_EXAM_OPTIONS = [
  "JEE Main Session 1",
  "JEE Main Session 2",
  "Both / Undecided",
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

const MEDICAL_EXAM_OPTIONS = [
  "NEET-UG",
  "MBBS",
  "BDS",
  "BAMS",
  "BHMS",
  "BUMS",
  "BSMS",
  "B.Sc Nursing / Allied Healthcare",
];

const ADMISSION_PACKAGES = [
  "Form Filling Service",
  "Direct Admission Guidance",
  "Counseling Strategy",
  "Course & Branch Mapping",
];

const CERTIFICATION_OPTIONS = [
  "Python for AI & ML",
  "Core & Advanced Java",
  "MATLAB Computation",
  "Superlog / Hardware",
  "Applied AI & GenAI",
  "All 5 Fast-Track Pack",
];

const TARGET_SEGMENTS = [
  "Top Government Only",
  "Top Private / Deemed",
  "Both Government & Private",
  "Direct / Institutional Quota",
];

const FEE_BUDGETS = [
  "Under ₹3 Lakh / Year",
  "₹3 Lakh – ₹7 Lakh / Year",
  "₹7 Lakh – ₹15 Lakh / Year",
];

const inputBaseClass =
  "w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15 transition-all";

export interface AdmissionProfilingFormProps {
  prefillData?: Partial<AdmissionProfileData>;
  onSubmitSuccess?: (
    data: AdmissionProfileData
  ) => Promise<string | void> | string | void;
}

export default function AdmissionProfilingForm({
  prefillData,
  onSubmitSuccess,
}: AdmissionProfilingFormProps = {}) {
  const { currentUser, submitEnquiryToBackend, refreshStudentOrders } =
    usePlatform();
  const [formData, setFormData] = useState<AdmissionProfileData>(() => ({
    ...INITIAL_FORM_DATA,
    ...prefillData,
  }));
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [profilingFee, setProfilingFee] = useState<number>(0);

  useEffect(() => {
    if (onSubmitSuccess) return;
    let active = true;
    getFormFeesApi()
      .then((fees) => {
        if (active && typeof fees?.profilingFormFee === "number") {
          setProfilingFee(Math.max(0, fees.profilingFormFee));
        }
      })
      .catch(() => {
        // Fallback to ₹0 if form-fees endpoint is unavailable
      });
    return () => {
      active = false;
    };
  }, [onSubmitSuccess]);

  const updateField = <K extends keyof AdmissionProfileData>(
    field: K,
    value: AdmissionProfileData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const toggleArrayOption = (
    field:
      | "engineeringExams"
      | "medicalExams"
      | "admissionPackages"
      | "technicalCertifications",
    option: string
  ) => {
    setFormData((prev) => {
      const current = prev[field];
      const updated = current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option];
      return { ...prev, [field]: updated };
    });
    if (errors[field] || errors.exams) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        delete next.exams;
        return next;
      });
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    const phoneDigits = (val: string) => val.replace(/\D/g, "");

    if (step === 1) {
      if (!formData.studentName.trim()) {
        newErrors.studentName = "Please enter the student's full name.";
      }
      if (!formData.dateOfBirth) {
        newErrors.dateOfBirth = "Please select date of birth.";
      }
      if (!formData.gender) {
        newErrors.gender = "Please select gender.";
      }
      if (!formData.category) {
        newErrors.category = "Please select category.";
      }
      if (phoneDigits(formData.studentWhatsApp).length < 10) {
        newErrors.studentWhatsApp = "Enter a valid 10-digit WhatsApp number.";
      }
      if (phoneDigits(formData.parentPhone).length < 10) {
        newErrors.parentPhone = "Enter a valid 10-digit parent/guardian number.";
      }
      if (!formData.parentName.trim()) {
        newErrors.parentName = "Please enter parent or guardian name.";
      }
      if (!formData.domicileState) {
        newErrors.domicileState = "Please select permanent domicile state.";
      }
      if (!formData.cityAndAddress.trim()) {
        newErrors.cityAndAddress = "Please enter current city and address.";
      }
    }

    if (step === 2) {
      if (!formData.academicStatus) {
        newErrors.academicStatus = "Please select current academic status.";
      }
      if (!formData.board) {
        newErrors.board = "Please select examination board.";
      }
      if (!formData.tenthPercentage.trim()) {
        newErrors.tenthPercentage = "Please enter Class 10 percentage.";
      }
      if (
        formData.academicStatus !== "Class 12 Appearing" &&
        !formData.twelfthPercentage.trim()
      ) {
        newErrors.twelfthPercentage =
          "Please enter Class 12 percentage (or select Class 12 Appearing).";
      }
      if (!formData.schoolName.trim()) {
        newErrors.schoolName = "Please enter school name.";
      }
      if (!formData.stream) {
        newErrors.stream = "Please select preferred academic stream.";
      }
    }

    if (step === 3) {
      if (
        formData.engineeringExams.length === 0 &&
        formData.medicalExams.length === 0
      ) {
        newErrors.exams =
          "Select at least one target Engineering or Medical entrance examination/program.";
      }
    }

    if (step === 4) {
      if (
        formData.admissionPackages.length === 0 &&
        formData.technicalCertifications.length === 0
      ) {
        newErrors.admissionPackages =
          "Select at least one Admission Package or Technical Certification track.";
      }
    }

    if (step === 5) {
      if (!formData.targetSegment) {
        newErrors.targetSegment = "Please select a target college segment.";
      }
      if (!formData.annualFeeBudget) {
        newErrors.annualFeeBudget = "Please select an annual fee budget range.";
      }
    }

    if (step === 6) {
      if (!formData.declarationAccepted) {
        newErrors.declarationAccepted =
          "You must confirm the declaration and contact authorization to proceed.";
      }
      if (!formData.studentSignature.trim()) {
        newErrors.studentSignature = "Please type student's full name as signature.";
      }
      if (!formData.parentSignature.trim()) {
        newErrors.parentSignature =
          "Please type parent/guardian's full name as signature.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 7));
      window.scrollTo({ top: 220, behavior: "smooth" });
    }
  };

  const handlePrevious = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 220, behavior: "smooth" });
  };

  const processProfilingPayment = async (
    feeInRupees: number
  ): Promise<{
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }> => {
    const scriptLoaded = await loadRazorpayCheckoutScript();
    const RazorpayCtor = window.Razorpay;
    if (!scriptLoaded || !RazorpayCtor) {
      throw new Error(
        "Unable to load Razorpay Checkout SDK. Please check your internet connection."
      );
    }

    const orderRes = await createRazorpayOrderApi({
      formType: "PROFILING_FORM",
      amount: Math.round(feeInRupees * 100),
      currency: "INR",
      receipt: `prof_${Date.now()}`,
    });
    const keyId = orderRes.key_id || (await getRazorpayKeyApi()).key_id;

    return new Promise((resolve, reject) => {
      let settled = false;
      const rzp = new RazorpayCtor({
        key: keyId,
        amount: orderRes.amount,
        currency: orderRes.currency,
        name: "Dual Edge Careers",
        description: "Student Admission Profiling Fee",
        order_id: orderRes.order_id,
        prefill: {
          name: formData.studentName || currentUser?.fullName || undefined,
          email: currentUser?.email || undefined,
          contact: formData.studentWhatsApp || currentUser?.mobile || undefined,
        },
        theme: { color: "#0D5EF4" },
        modal: {
          ondismiss: () => {
            if (!settled) {
              settled = true;
              reject(
                new Error(
                  "Payment was cancelled. Your form details are preserved — you can retry."
                )
              );
            }
          },
        },
        handler: async (paymentResponse) => {
          try {
            const verifyRes = await verifyRazorpayPaymentApi({
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
            });
            if (!verifyRes.verified) {
              throw new Error(
                verifyRes.message || "Payment signature verification failed."
              );
            }
            settled = true;
            resolve({
              razorpayOrderId: paymentResponse.razorpay_order_id,
              razorpayPaymentId: paymentResponse.razorpay_payment_id,
              razorpaySignature: paymentResponse.razorpay_signature,
            });
          } catch (err) {
            settled = true;
            reject(
              err instanceof Error
                ? err
                : new Error("Payment verification failed. Please try again.")
            );
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        if (!settled) {
          settled = true;
          reject(
            new Error(
              resp.error?.description ||
                resp.error?.reason ||
                "Payment failed in Razorpay checkout."
            )
          );
        }
      });

      rzp.open();
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(6)) {
      setCurrentStep(6);
      return;
    }
    setSubmitError("");
    setSubmitting(true);
    try {
      if (onSubmitSuccess) {
        const ref = await onSubmitSuccess(formData);
        if (typeof ref === "string") {
          setReferenceNumber(ref);
        }
      } else {
        let paymentDetails:
          | {
              razorpayOrderId: string;
              razorpayPaymentId: string;
              razorpaySignature: string;
            }
          | undefined;
        if (profilingFee > 0) {
          paymentDetails = await processProfilingPayment(profilingFee);
        }

        const vertical: "Engineering" | "Medical" | "Technical" | "General" =
          formData.stream.toLowerCase().includes("medical")
            ? "Medical"
            : formData.stream.toLowerCase().includes("engineering")
              ? "Engineering"
              : formData.technicalCertifications.length > 0
                ? "Technical"
                : "General";
        const exams = [
          ...formData.engineeringExams,
          ...formData.medicalExams,
        ].join(", ");
        const created = await submitEnquiryToBackend({
          studentName: formData.studentName.trim(),
          studentPhone: formData.studentWhatsApp.trim(),
          applicationType: vertical,
          selectedCourse:
            [
              ...formData.admissionPackages,
              ...formData.technicalCertifications,
            ].join(", ") || formData.stream,
          message: [
            `Stream: ${formData.stream}`,
            exams ? `Target Exams: ${exams}` : "",
            `State: ${formData.domicileState}`,
            `Address: ${formData.cityAndAddress}`,
            `10th: ${formData.tenthPercentage.trim().replace(/%+$/, "")}%`,
            formData.twelfthPercentage
              ? `12th: ${formData.twelfthPercentage.trim().replace(/%+$/, "")}%`
              : "",
            `Target Segment: ${formData.targetSegment}`,
            `Annual Budget: ${formData.annualFeeBudget}`,
          ]
            .filter(Boolean)
            .join(" | "),
          source: "PUBLIC_ADMISSION_PROFILING",
          ...paymentDetails,
        });
        if (paymentDetails && currentUser?.id) {
          await refreshStudentOrders().catch(() => {});
        }
        setReferenceNumber(created.id);
      }
      setSubmitted(true);
      window.scrollTo({ top: 180, behavior: "smooth" });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to submit admission profile. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({ ...INITIAL_FORM_DATA, ...prefillData });
    setErrors({});
    setCurrentStep(1);
    setSubmitted(false);
    setReferenceNumber("");
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_18px_48px_rgba(11,28,57,0.08)] p-8 sm:p-12 text-center max-w-3xl mx-auto">
        <div className="mx-auto w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6">
          <CheckCircle2 className="w-11 h-11" />
        </div>
        <span className="inline-block text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
          {referenceNumber
            ? `Application Ref: ${referenceNumber}`
            : "Profile Submitted"}
        </span>
        <h2 className="mt-4 text-2xl sm:text-3xl font-bold text-[#0B1C39]">
          Student Admission Profile Prepared Successfully!
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#5C6B7F] leading-relaxed max-w-xl mx-auto">
          Thank you,{" "}
          <strong className="text-[#0B1C39]">{formData.studentName}</strong>.
          Your multi-section admission profile for{" "}
          <strong className="text-[#0B1C39]">{formData.stream}</strong> has been
          submitted to our counseling team for review.
        </p>

        <div className="mt-8 rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5 text-left grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs text-[#5C6B7F] block">Stream Selected</span>
            <span className="font-bold text-[#0B1C39]">{formData.stream}</span>
          </div>
          <div>
            <span className="text-xs text-[#5C6B7F] block">Target Segment</span>
            <span className="font-bold text-[#0B1C39]">
              {formData.targetSegment}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#5C6B7F] block">
              Selected Entrances
            </span>
            <span className="font-semibold text-[#0B1C39]">
              {[...formData.engineeringExams, ...formData.medicalExams].join(", ")}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#5C6B7F] block">
              Services &amp; Certifications
            </span>
            <span className="font-semibold text-[#0B1C39]">
              {[
                ...formData.admissionPackages,
                ...formData.technicalCertifications,
              ].join(", ")}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {BRAND.helplines.map((line) => (
            <a
              key={line.display}
              href={line.tel}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>Call {line.display}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0B1C39] text-sm font-bold px-6 py-3 rounded-full transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Start New Profile</span>
          </button>
        </div>

        <div className="mt-6">
          <Link
            href="/"
            className="text-sm font-semibold text-[#0D5EF4] hover:underline"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Progress Indicator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between text-xs font-semibold text-[#5C6B7F] mb-3">
          <span>
            Step {currentStep} of {STEPS.length}:{" "}
            <strong className="text-[#0B1C39]">
              {STEPS[currentStep - 1].fullTitle}
            </strong>
          </span>
          <span className="text-[#0D5EF4] font-bold">
            {Math.round((currentStep / STEPS.length) * 100)}% Complete
          </span>
        </div>

        <div className="w-full h-2 bg-[#EFF4FA] rounded-full overflow-hidden mb-5">
          <div
            className="h-full bg-[#0D5EF4] rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {STEPS.map((step) => {
            const isCompleted = step.id < currentStep;
            const isActive = step.id === currentStep;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  if (step.id < currentStep) {
                    setErrors({});
                    setCurrentStep(step.id);
                  }
                }}
                disabled={step.id > currentStep}
                className={`flex flex-col items-center p-2 rounded-xl text-center transition-colors ${
                  isActive
                    ? "bg-[#EFF7FF] text-[#0D5EF4]"
                    : isCompleted
                      ? "hover:bg-slate-50 text-[#0B1C39] cursor-pointer"
                      : "text-slate-400 cursor-not-allowed"
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center mb-1 ${
                    isActive
                      ? "bg-[#0D5EF4] text-white"
                      : isCompleted
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : step.id}
                </span>
                <span className="hidden md:block text-[11px] font-semibold truncate w-full">
                  {step.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Form Card */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white rounded-3xl border border-slate-200 shadow-[0_16px_44px_rgba(11,28,57,0.06)] p-6 sm:p-10"
      >
        {/* Validation Alert Banner */}
        {Object.keys(errors).length > 0 && (
          <div
            role="alert"
            className="mb-6 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-3 text-sm text-rose-800"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Please complete the required fields below:</p>
              <p className="text-xs mt-0.5 text-rose-700">
                Highlighted inputs need your attention before advancing.
              </p>
            </div>
          </div>
        )}

        {/* SECTION 1 — CANDIDATE & GUARDIAN PARTICULARS */}
        {currentStep === 1 && (
          <section className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                Section 1 of 6
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                Candidate &amp; Guardian Particulars
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Provide accurate candidate and parent contact details for deadline alerts and eligibility mapping.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Student Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.studentName}
                  onChange={(e) => updateField("studentName", e.target.value)}
                  placeholder="Enter candidate full name"
                  className={inputBaseClass}
                />
                {errors.studentName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.studentName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Date of Birth <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  className={inputBaseClass}
                />
                {errors.dateOfBirth && (
                  <p className="mt-1 text-xs text-rose-600">{errors.dateOfBirth}</p>
                )}
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Gender <span className="text-rose-500">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {(["Male", "Female"] as const).map((g) => (
                    <label
                      key={g}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all ${
                        formData.gender === g
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        value={g}
                        checked={formData.gender === g}
                        onChange={() => updateField("gender", g)}
                        className="accent-[#0D5EF4]"
                      />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
                {errors.gender && (
                  <p className="mt-1 text-xs text-rose-600">{errors.gender}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => updateField("category", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="">Select Category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mt-1 text-xs text-rose-600">{errors.category}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Student WhatsApp Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.studentWhatsApp}
                  onChange={(e) => updateField("studentWhatsApp", e.target.value)}
                  placeholder="10-digit WhatsApp number"
                  className={inputBaseClass}
                />
                {errors.studentWhatsApp && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.studentWhatsApp}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Parent WhatsApp / Phone <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.parentPhone}
                  onChange={(e) => updateField("parentPhone", e.target.value)}
                  placeholder="10-digit parent contact number"
                  className={inputBaseClass}
                />
                {errors.parentPhone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.parentPhone}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Parent / Guardian Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.parentName}
                  onChange={(e) => updateField("parentName", e.target.value)}
                  placeholder="Enter parent or guardian full name"
                  className={inputBaseClass}
                />
                {errors.parentName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.parentName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Permanent Domicile State <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.domicileState}
                  onChange={(e) => updateField("domicileState", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="">Select Domicile State</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {errors.domicileState && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.domicileState}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Current City &amp; Address <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={formData.cityAndAddress}
                  onChange={(e) => updateField("cityAndAddress", e.target.value)}
                  placeholder="Enter current residential city and address"
                  className={inputBaseClass}
                />
                {errors.cityAndAddress && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.cityAndAddress}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 2 — ACADEMIC BACKGROUND */}
        {currentStep === 2 && (
          <section className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                Section 2 of 6
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                Academic Background
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Share your board, Class 10/12 scores, subject marks, and academic stream.
              </p>
            </div>

            <div className="space-y-5">
              {/* Status */}
              <div>
                <span className="block text-sm font-semibold text-[#0B1C39] mb-2">
                  Current Status <span className="text-rose-500">*</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {ACADEMIC_STATUSES.map((st) => (
                    <label
                      key={st}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all ${
                        formData.academicStatus === st
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="academicStatus"
                        value={st}
                        checked={formData.academicStatus === st}
                        onChange={() => updateField("academicStatus", st)}
                        className="accent-[#0D5EF4]"
                      />
                      <span>{st}</span>
                    </label>
                  ))}
                </div>
                {errors.academicStatus && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.academicStatus}
                  </p>
                )}
              </div>

              {/* Board & Stream */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <span className="block text-sm font-semibold text-[#0B1C39] mb-2">
                    Education Board <span className="text-rose-500">*</span>
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {BOARDS.map((b) => (
                      <label
                        key={b}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold cursor-pointer transition-all ${
                          formData.board === b
                            ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                            : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="board"
                          value={b}
                          checked={formData.board === b}
                          onChange={() => updateField("board", b)}
                          className="accent-[#0D5EF4]"
                        />
                        <span>{b}</span>
                      </label>
                    ))}
                  </div>
                  {errors.board && (
                    <p className="mt-1 text-xs text-rose-600">{errors.board}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-2">
                    School Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.schoolName}
                    onChange={(e) => updateField("schoolName", e.target.value)}
                    placeholder="Enter Class 12 school name"
                    className={inputBaseClass}
                  />
                  {errors.schoolName && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.schoolName}
                    </p>
                  )}
                </div>
              </div>

              {/* Percentages & Subject Marks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    10th Percentage <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.tenthPercentage}
                    onChange={(e) =>
                      updateField("tenthPercentage", e.target.value)
                    }
                    placeholder="e.g., 91.4%"
                    className={inputBaseClass}
                  />
                  {errors.tenthPercentage && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.tenthPercentage}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    12th Percentage{" "}
                    {formData.academicStatus === "Class 12 Appearing" ? (
                      <span className="text-xs font-normal text-[#5C6B7F]">
                        (Optional if Appearing)
                      </span>
                    ) : (
                      <span className="text-rose-500">*</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={formData.twelfthPercentage}
                    onChange={(e) =>
                      updateField("twelfthPercentage", e.target.value)
                    }
                    placeholder="e.g., 88.2% or Awaited"
                    className={inputBaseClass}
                  />
                  {errors.twelfthPercentage && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.twelfthPercentage}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Physics Marks
                  </label>
                  <input
                    type="text"
                    value={formData.physicsMarks}
                    onChange={(e) => updateField("physicsMarks", e.target.value)}
                    placeholder="Out of 100 / Expected"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Chemistry Marks
                  </label>
                  <input
                    type="text"
                    value={formData.chemistryMarks}
                    onChange={(e) =>
                      updateField("chemistryMarks", e.target.value)
                    }
                    placeholder="Out of 100 / Expected"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Mathematics Marks
                  </label>
                  <input
                    type="text"
                    value={formData.mathematicsMarks}
                    onChange={(e) =>
                      updateField("mathematicsMarks", e.target.value)
                    }
                    placeholder="Out of 100 / N/A"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Biology Marks
                  </label>
                  <input
                    type="text"
                    value={formData.biologyMarks}
                    onChange={(e) => updateField("biologyMarks", e.target.value)}
                    placeholder="Out of 100 / N/A"
                    className={inputBaseClass}
                  />
                </div>
              </div>

              {/* Stream */}
              <div>
                <span className="block text-sm font-semibold text-[#0B1C39] mb-2">
                  Target Stream <span className="text-rose-500">*</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {STREAMS.map((st) => (
                    <label
                      key={st}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all ${
                        formData.stream === st
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="stream"
                        value={st}
                        checked={formData.stream === st}
                        onChange={() => updateField("stream", st)}
                        className="accent-[#0D5EF4]"
                      />
                      <span>{st}</span>
                    </label>
                  ))}
                </div>
                {errors.stream && (
                  <p className="mt-1 text-xs text-rose-600">{errors.stream}</p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3 — TARGET ENTRANCE EXAMINATIONS */}
        {currentStep === 3 && (
          <section className="space-y-7">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                Section 3 of 6
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                Target Entrance Examinations
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Select all Engineering and/or Medical examinations and degree tracks you plan to target.
              </p>
            </div>

            {errors.exams && (
              <p className="text-sm font-semibold text-rose-600">
                {errors.exams}
              </p>
            )}

            <div>
              <h3 className="text-base font-bold text-[#0B1C39] mb-3">
                Engineering Entrance Examinations
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {ENGINEERING_EXAM_OPTIONS.map((exam) => {
                  const checked = formData.engineeringExams.includes(exam);
                  return (
                    <label
                      key={exam}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all ${
                        checked
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleArrayOption("engineeringExams", exam)
                        }
                        className="w-4 h-4 accent-[#0D5EF4] rounded"
                      />
                      <span>{exam}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-base font-bold text-[#0B1C39] mb-3">
                Medical Entrance &amp; Degree Pathways
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {MEDICAL_EXAM_OPTIONS.map((exam) => {
                  const checked = formData.medicalExams.includes(exam);
                  return (
                    <label
                      key={exam}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all ${
                        checked
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleArrayOption("medicalExams", exam)}
                        className="w-4 h-4 accent-[#0D5EF4] rounded"
                      />
                      <span>{exam}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4 — SERVICES & CERTIFICATION ENROLLMENT */}
        {currentStep === 4 && (
          <section className="space-y-7">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                Section 4 of 6
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                Services &amp; Certification Enrollment
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Choose the admission support packages and pre-college technical certifications you wish to enroll in.
              </p>
            </div>

            {errors.admissionPackages && (
              <p className="text-sm font-semibold text-rose-600">
                {errors.admissionPackages}
              </p>
            )}

            <div>
              <h3 className="text-base font-bold text-[#0B1C39] mb-3">
                Admission Support Packages
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {ADMISSION_PACKAGES.map((pkg) => {
                  const checked = formData.admissionPackages.includes(pkg);
                  return (
                    <label
                      key={pkg}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-semibold cursor-pointer transition-all ${
                        checked
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleArrayOption("admissionPackages", pkg)
                        }
                        className="w-4 h-4 accent-[#0D5EF4]"
                      />
                      <span>{pkg}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-base font-bold text-[#0B1C39] mb-3">
                Pre-College Technical Certifications
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {CERTIFICATION_OPTIONS.map((cert) => {
                  const checked = formData.technicalCertifications.includes(cert);
                  return (
                    <label
                      key={cert}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-semibold cursor-pointer transition-all ${
                        checked
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleArrayOption("technicalCertifications", cert)
                        }
                        className="w-4 h-4 accent-[#0D5EF4]"
                      />
                      <span>{cert}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 5 — COLLEGE PREFERENCES & FINANCIAL PLANNING */}
        {currentStep === 5 && (
          <section className="space-y-7">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                Section 5 of 6
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                College Preferences &amp; Financial Planning
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Define your preferred college segment and annual tuition planning range.
              </p>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#0B1C39] mb-2.5">
                Target College Segment <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {TARGET_SEGMENTS.map((seg) => (
                  <label
                    key={seg}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-semibold cursor-pointer transition-all ${
                      formData.targetSegment === seg
                        ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                        : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="targetSegment"
                      value={seg}
                      checked={formData.targetSegment === seg}
                      onChange={() => updateField("targetSegment", seg)}
                      className="accent-[#0D5EF4]"
                    />
                    <span>{seg}</span>
                  </label>
                ))}
              </div>
              {errors.targetSegment && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.targetSegment}
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#0B1C39] mb-2.5">
                Annual Fee Budget <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {FEE_BUDGETS.map((budget) => (
                  <label
                    key={budget}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-semibold cursor-pointer transition-all ${
                      formData.annualFeeBudget === budget
                        ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                        : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="annualFeeBudget"
                      value={budget}
                      checked={formData.annualFeeBudget === budget}
                      onChange={() => updateField("annualFeeBudget", budget)}
                      className="accent-[#0D5EF4]"
                    />
                    <span>{budget}</span>
                  </label>
                ))}
              </div>
              {errors.annualFeeBudget && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.annualFeeBudget}
                </p>
              )}
            </div>
          </section>
        )}

        {/* SECTION 6 — DECLARATION */}
        {currentStep === 6 && (
          <section className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                Section 6 of 6
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                Declaration &amp; Authorization
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Confirm your particulars and provide student and parent signatures before final review.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5">
              <label className="flex items-start gap-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.declarationAccepted}
                  onChange={(e) =>
                    updateField("declarationAccepted", e.target.checked)
                  }
                  className="w-5 h-5 mt-0.5 accent-[#0D5EF4] shrink-0"
                />
                <span className="text-sm leading-relaxed text-[#0B1C39] font-medium">
                  I confirm that the details provided are correct. I authorize
                  DualEdge Careers to contact me with admission alerts,
                  counseling schedules and technical certification updates via
                  Phone &amp; WhatsApp.
                </span>
              </label>
              {errors.declarationAccepted && (
                <p className="mt-2 text-xs text-rose-600">
                  {errors.declarationAccepted}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Student Signature (Full Name){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.studentSignature}
                  onChange={(e) =>
                    updateField("studentSignature", e.target.value)
                  }
                  placeholder="Type student full name"
                  className={inputBaseClass}
                />
                {errors.studentSignature && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.studentSignature}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Parent Signature (Full Name){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.parentSignature}
                  onChange={(e) =>
                    updateField("parentSignature", e.target.value)
                  }
                  placeholder="Type parent/guardian full name"
                  className={inputBaseClass}
                />
                {errors.parentSignature && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.parentSignature}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* STEP 7 — FINAL REVIEW SCREEN */}
        {currentStep === 7 && (
          <section className="space-y-6">
            <div className="border-b border-slate-100 pb-4 flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                  Final Step
                </span>
                <h2 className="mt-1 text-2xl font-bold text-[#0B1C39]">
                  Review Your Admission Profile
                </h2>
                <p className="mt-1 text-sm text-[#5C6B7F]">
                  Verify all entered information across Sections 1 to 6 before confirming submission.
                </p>
              </div>
              <FileText className="w-8 h-8 text-[#0D5EF4] shrink-0 hidden sm:block" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Summary Card 1 */}
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5 space-y-2 text-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                  <h3 className="font-bold text-[#0B1C39]">
                    1. Candidate Particulars
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
                <p>
                  <strong className="text-[#5C6B7F]">Student:</strong>{" "}
                  {formData.studentName} ({formData.gender}, {formData.category})
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">DOB:</strong>{" "}
                  {formData.dateOfBirth}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Student WhatsApp:</strong>{" "}
                  {formData.studentWhatsApp}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Parent:</strong>{" "}
                  {formData.parentName} ({formData.parentPhone})
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Domicile &amp; City:</strong>{" "}
                  {formData.domicileState} — {formData.cityAndAddress}
                </p>
              </div>

              {/* Summary Card 2 */}
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5 space-y-2 text-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                  <h3 className="font-bold text-[#0B1C39]">
                    2. Academic Background
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
                <p>
                  <strong className="text-[#5C6B7F]">Status &amp; Board:</strong>{" "}
                  {formData.academicStatus} ({formData.board})
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">School:</strong>{" "}
                  {formData.schoolName}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Stream:</strong>{" "}
                  {formData.stream}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">10th / 12th %:</strong>{" "}
                  {formData.tenthPercentage} /{" "}
                  {formData.twelfthPercentage || "Awaited"}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Subject Marks:</strong>{" "}
                  P: {formData.physicsMarks || "—"}, C:{" "}
                  {formData.chemistryMarks || "—"}, M:{" "}
                  {formData.mathematicsMarks || "—"}, B:{" "}
                  {formData.biologyMarks || "—"}
                </p>
              </div>

              {/* Summary Card 3 */}
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5 space-y-2 text-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                  <h3 className="font-bold text-[#0B1C39]">
                    3. Target Examinations
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
                <p>
                  <strong className="text-[#5C6B7F]">Engineering:</strong>{" "}
                  {formData.engineeringExams.length > 0
                    ? formData.engineeringExams.join(", ")
                    : "None selected"}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Medical:</strong>{" "}
                  {formData.medicalExams.length > 0
                    ? formData.medicalExams.join(", ")
                    : "None selected"}
                </p>
              </div>

              {/* Summary Card 4 & 5 */}
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5 space-y-2 text-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                  <h3 className="font-bold text-[#0B1C39]">
                    4–5. Packages, Certifications &amp; Budget
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
                <p>
                  <strong className="text-[#5C6B7F]">Packages:</strong>{" "}
                  {formData.admissionPackages.length > 0
                    ? formData.admissionPackages.join(", ")
                    : "None selected"}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Certifications:</strong>{" "}
                  {formData.technicalCertifications.length > 0
                    ? formData.technicalCertifications.join(", ")
                    : "None selected"}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Target Segment:</strong>{" "}
                  {formData.targetSegment}
                </p>
                <p>
                  <strong className="text-[#5C6B7F]">Annual Budget:</strong>{" "}
                  {formData.annualFeeBudget}
                </p>
              </div>
            </div>

            {/* Summary Card 6: Signatures */}
            <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
              <div>
                <div className="font-bold text-[#0B1C39] flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#0D5EF4]" />
                  <span>Declaration Authorized</span>
                </div>
                <p className="text-xs text-[#5C6B7F] mt-1">
                  Student Signature:{" "}
                  <strong className="text-[#0B1C39]">
                    {formData.studentSignature}
                  </strong>{" "}
                  | Parent Signature:{" "}
                  <strong className="text-[#0B1C39]">
                    {formData.parentSignature}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(6)}
                className="text-xs font-bold text-[#0D5EF4] hover:underline shrink-0"
              >
                Edit Declaration
              </button>
            </div>
          </section>
        )}

        {/* Navigation Footer */}
        <div className="mt-9 pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-4">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrevious}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-[#0B1C39] text-sm font-bold px-6 py-3.5 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous Section</span>
            </button>
          ) : (
            <div className="text-xs text-[#5C6B7F]">
              All fields marked <span className="text-rose-500">*</span> are required.
            </div>
          )}

          {currentStep < 7 ? (
            <button
              type="button"
              onClick={handleNext}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-8 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
            >
              <span>{currentStep === 6 ? "Review Profile" : "Save & Next"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-full sm:w-auto flex flex-col items-end gap-2">
              {submitError && (
                <p className="text-xs font-semibold text-rose-600">
                  {submitError}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold px-9 py-3.5 rounded-full shadow-lg shadow-[#0D5EF4]/25 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? "Submitting Profile..."
                    : !onSubmitSuccess && profilingFee > 0
                      ? `Pay ₹${profilingFee.toLocaleString("en-IN")} & Submit Admission Profile`
                      : "Submit Admission Profile"}
                </span>
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
