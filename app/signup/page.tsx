import { redirect } from "next/navigation";
import { buildStudentPortalSignupUrl } from "@/lib/config/portal-links";

export default async function SignupRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; testId?: string }>;
}) {
  const params = await searchParams;
  redirect(
    buildStudentPortalSignupUrl({
      redirect: params.redirect,
      testId: params.testId,
    })
  );
}
