export const STUDENT_PORTAL_URL = (
  process.env.NEXT_PUBLIC_STUDENT_PORTAL_URL ||
  "https://students.dualedgecareers.com"
).replace(/\/+$/, "");

export const STUDENT_PORTAL_LOGIN_URL = `${STUDENT_PORTAL_URL}/login`;
export const STUDENT_PORTAL_SIGNUP_URL = `${STUDENT_PORTAL_URL}/signup`;

const EXACT_STUDENT_PORTAL_ROUTES = new Set([
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/checkout",
  "/courses",
  "/test-papers",
  "/student/dashboard",
  "/student/profile",
  "/student/applications",
  "/student/apply",
  "/student/inquiries",
  "/student/courses",
  "/student/test-papers",
  "/student/my-tests",
  "/student/results",
  "/student/orders",
  "/student/certificates",
  "/student/notifications",
  "/student/settings",
]);

const PREFIX_STUDENT_PORTAL_ROUTES = [
  "/courses/",
  "/test-papers/",
  "/student/test-papers/",
];

function isSafeRelativePath(path?: string): path is string {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//"));
}

function stripQueryAndHash(path: string): string {
  return path.split("#")[0]?.split("?")[0] || "/";
}

export function isKnownStudentPortalPath(path?: string): boolean {
  if (!isSafeRelativePath(path)) return false;
  const pathname = stripQueryAndHash(path);
  if (EXACT_STUDENT_PORTAL_ROUTES.has(pathname)) return true;
  return PREFIX_STUDENT_PORTAL_ROUTES.some(
    (prefix) => pathname.startsWith(prefix) && pathname.length > prefix.length
  );
}

function isAuthLoopPath(path: string): boolean {
  const pathname = stripQueryAndHash(path);
  return (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password"
  );
}

/**
 * Builds the canonical Student Portal login URL (`https://students.dualedgecareers.com/login`)
 * while safely preserving any intended relative destination and optional testId.
 */
export function buildStudentPortalLoginUrl(options?: {
  redirect?: string;
  testId?: string;
}): string {
  const target = new URL(STUDENT_PORTAL_LOGIN_URL);
  const rawRedirect = options?.redirect?.trim();
  if (isSafeRelativePath(rawRedirect) && !isAuthLoopPath(rawRedirect)) {
    target.searchParams.set("redirect", rawRedirect);
  }
  if (options?.testId?.trim()) {
    target.searchParams.set("testId", options.testId.trim());
  }
  return target.toString();
}

export function buildStudentPortalSignupUrl(options?: {
  redirect?: string;
  testId?: string;
}): string {
  const target = new URL(STUDENT_PORTAL_SIGNUP_URL);
  const rawRedirect = options?.redirect?.trim();
  if (isSafeRelativePath(rawRedirect) && !isAuthLoopPath(rawRedirect)) {
    target.searchParams.set("redirect", rawRedirect);
  }
  if (options?.testId?.trim()) {
    target.searchParams.set("testId", options.testId.trim());
  }
  return target.toString();
}

/**
 * Returns the external Student Portal URL for a known route on
 * `https://students.dualedgecareers.com`, falling back safely to `/login`
 * if the path does not match a verified Student Portal route.
 */
export function buildStudentPortalUrl(path: string): string {
  if (isKnownStudentPortalPath(path)) {
    return `${STUDENT_PORTAL_URL}${path}`;
  }
  return buildStudentPortalLoginUrl(
    isSafeRelativePath(path) ? { redirect: path } : undefined
  );
}

/**
 * Builds the external Student Portal redirect URL for legacy `/student` and
 * `/student/*` paths on the main site while preserving query parameters.
 */
export function buildStudentRouteRedirectUrl(
  slug?: string[],
  searchParams?: Record<string, string | string[] | undefined>
): string {
  const cleanSegments = (slug ?? [])
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment));
  const basePath =
    cleanSegments.length > 0
      ? `/student/${cleanSegments.join("/")}`
      : "/student/dashboard";

  const query = new URLSearchParams();
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (Array.isArray(value)) {
        for (const entry of value) {
          query.append(key, entry);
        }
      } else if (typeof value === "string") {
        query.set(key, value);
      }
    }
  }
  const qs = query.toString();
  return buildStudentPortalUrl(qs ? `${basePath}?${qs}` : basePath);
}

/**
 * Builds the canonical Student Portal login URL while preserving both the
 * selected test ID and intended enrollment destination (/test-papers/<slug>?enroll=1).
 */
export function buildStudentPortalTestLoginUrl(test: {
  id: string;
  slug: string;
}): string {
  const destination = `/test-papers/${encodeURIComponent(test.slug)}?enroll=1`;
  return buildStudentPortalLoginUrl({
    redirect: destination,
    testId: test.id,
  });
}

/**
 * Builds the canonical Student Portal Paid Test cart/checkout URL on
 * `https://students.dualedgecareers.com` preserving the selected test ID
 * so the Student Portal can validate the Paid test, add it to cart,
 * and require login during checkout if unauthenticated.
 */
export function buildStudentPortalTestPurchaseUrl(test: {
  id: string;
  slug: string;
}): string {
  const target = new URL(`${STUDENT_PORTAL_URL}/checkout`);
  target.searchParams.set("addTestId", test.id);
  return target.toString();
}
