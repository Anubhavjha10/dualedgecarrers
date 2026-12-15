export function buildLocalTestLoginUrl(test: {
  id: string;
  slug: string;
}): string {
  const destination = `/test-papers/${encodeURIComponent(test.slug)}?enroll=1`;
  const params = new URLSearchParams({
    redirect: destination,
    testId: test.id,
  });
  return `/login?${params.toString()}`;
}
