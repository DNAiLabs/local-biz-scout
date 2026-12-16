/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bundle committed JSON (content/sites, content/leads) with every server function on Vercel.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
};
export default nextConfig;
