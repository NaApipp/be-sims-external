export const allowedOrigins = [
  "https://api-sims-v2.vercel.app/",
  "http://localhost:300",
];

export const isAllowedOrigin = (origin?: string) => {
  if (!origin) return true;

  if (allowedOrigins.includes(origin)) {
    return true;
  }

  return /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
};