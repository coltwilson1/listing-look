/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ship the private promo graphics with the route that serves them.
  outputFileTracingIncludes: {
    "/api/admin/promo/**": ["./promo-library/**/*.png"],
  },
};

export default nextConfig;
