import { redirect } from "next/navigation";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";

export default function ForgotPasswordRedirectPage() {
  redirect(buildStudentPortalUrl("/forgot-password"));
}
