import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "drive.google.com" },
      { protocol: "https", hostname: "drive.usercontent.google.com" },
    ],
  },
  // Keep links to the old Wix site working
  async redirects() {
    const to = (category: string) => `/products?category=${category}`;
    return [
      { source: "/services-5", destination: to("pallet-trucks"), permanent: true },
      { source: "/stacker", destination: to("stackers"), permanent: true },
      { source: "/lift-tables-and-access-lift", destination: to("order-pickers"), permanent: true },
      { source: "/scissor-type-platform", destination: to("scissor-platforms"), permanent: true },
      // The product range used to live at /services (any ?category= is carried over)
      { source: "/services", destination: "/products", permanent: true },
      // The catalogue page was retired; send old links to the product range
      { source: "/catalogue", destination: "/products", permanent: true },
    ];
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
