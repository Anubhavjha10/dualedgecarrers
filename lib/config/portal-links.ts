export const STUDENT_PORTAL_URL = (
  process.env.NEXT_PUBLIC_STUDENT_PORTAL_URL ||
  "https://students.dualedgecareers.com"
).replace(/\/+$/, "");

/**
 * Builds the canonical Student Portal login URL while preserving both the
 * selected test ID and intended enrollment destination (/test-papers/<slug>?enroll=1).
 */
export function buildStudentPortalTestLoginUrl(test: {
  id: string;
  slug: string;
}): string {
  const destination = `/test-papers/${encodeURIComponent(test.slug)}?enroll=1`;
  const params = new URLSearchParams({
    redirect: destination,
    testId: test.id,
  });
  return `${STUDENT_PORTAL_URL}/login?${params.toString()}`;
}
