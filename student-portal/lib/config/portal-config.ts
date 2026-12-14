export const MAIN_SITE_URL = (
  process.env.NEXT_PUBLIC_MAIN_SITE_URL || "https://www.dualedgecareers.com"
).replace(/\/+$/, "");

export const STUDENT_PORTAL_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://students.dualedgecareers.com"
).replace(/\/+$/, "");

export function mainSiteHref(path = "/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${MAIN_SITE_URL}${cleanPath === "/" ? "" : cleanPath}`;
}
