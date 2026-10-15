/** @type {import('next').NextConfig} */

// The browser only talks to the web origin. `/api/v1/*` is proxied to the API,
// so auth cookies set by the API are first-party (SameSite=Lax works, and
// third-party cookie blocking does not apply). Paths must stay identical
// (`/api/v1`) so the API's cookie `Path` matches what the browser sees.
const API_URL = process.env.API_URL ?? "http://localhost:5000";

// On a deploy the proxy target is fixed at build time; falling back to
// localhost there would quietly break every request.
if (process.env.VERCEL && !process.env.API_URL) {
  throw new Error(
    "Set API_URL to the Voyager API's address (e.g. https://voyager-api.onrender.com).",
  );
}

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },

  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_URL}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
