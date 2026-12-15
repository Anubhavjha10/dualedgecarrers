import { redirect } from "next/navigation";
import { buildStudentPortalLoginUrl } from "@/lib/config/portal-links";

export default async function LoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; testId?: string }>;
}) {
  const params = await searchParams;
  redirect(
    buildStudentPortalLoginUrl({
      redirect: params.redirect,
      testId: params.testId,
    })
  );
}
