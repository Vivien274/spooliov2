export function formatAdminTitle(pageTitle: string): string {
  const clean = pageTitle.trim() || "Dashboard";
  if (/^ADMIN\b/i.test(clean)) {
    return clean;
  }
  return `ADMIN | ${clean}`;
}
