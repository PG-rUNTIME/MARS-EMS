/**
 * Generates a unique claim number in the format CLM-YYYY-XXXXX
 * where YYYY is the current year and XXXXX is a random alphanumeric string.
 */
export function generateClaimNumber(): string {
  const year = new Date().getFullYear();
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `CLM-${year}-${randomPart}`;
}
