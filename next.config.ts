import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "").origin;
  } catch {
    return null;
  }
})();

// Bucket(s) S3 de cursos (Fase 2): subida multipart desde el navegador,
// reproducción de video y portadas con URLs firmadas.
const s3Origin = "https://*.s3.us-east-2.amazonaws.com";

const connectSrc = Array.from(
  new Set(
    ["'self'", "https://api.muugo.co", apiOrigin, s3Origin].filter(
      (value): value is string => Boolean(value)
    )
  )
).join(" ");

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""};
  style-src 'self' 'unsafe-inline';
  img-src 'self' blob: data: ${s3Origin};
  media-src 'self' blob: ${s3Origin};
  font-src 'self';
  connect-src ${connectSrc};
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'self';
  ${isDev ? "" : "upgrade-insecure-requests;"}
`;

const nextConfig: NextConfig = {
  allowedDevOrigins: ["lvh.me"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeader.replace(/\s{2,}/g, " ").trim(),
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
