import type { NextConfig } from "next";

// The app is opened from these domains and from phones on the home network.
const DOMAINS = ["travel.khush.pro", "travel.idestinytechlab.com"];

// Basic hardening for every response (D-071). No Content-Security-Policy yet: maps, avatars and inline styles need a tested list first.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  allowedDevOrigins: [...DOMAINS, "192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  experimental: { serverActions: { allowedOrigins: DOMAINS } },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
