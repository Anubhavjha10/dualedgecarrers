import { redirect } from "next/navigation";

export default async function SignupRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; testId?: string }>;
}) {
  const params = await searchParams;
  const target = new URL("https://students.dualedgecareers.com/signup");

  if (params.redirect) {
    target.searchParams.set("redirect", params.redirect);
  }
  if (params.testId) {
    target.searchParams.set("testId", params.testId);
  }

  redirect(target.toString());
}
