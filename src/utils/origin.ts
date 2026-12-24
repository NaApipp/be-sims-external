export const allowedOrigins = [
  "https://api-sims-v2.vercel.app",
  "http://localhost:3000",
  "https://lp-sims-one.vercel.app",
  "https://dashboard-admin-sistem-mauve.vercel.app",
  "https://dashboard-sistem-sekolah-lfzg.vercel.app",
];

export const isAllowedOrigin = (origin?: string) => {
  if (!origin) return true;

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  return /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
};
