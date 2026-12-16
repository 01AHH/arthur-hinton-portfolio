/** @type {import('next').NextConfig} */
const nextConfig = {
  // the heatmap data lives outside public/ and is read by its API route
  experimental: {
    outputFileTracingIncludes: { "/api/heatmap/[file]": ["./private/heatmap/**"] },
  },
  async redirects() {
    return [
      { source: "/open-source", destination: "/projects", permanent: false },
      { source: "/looking-for", destination: "/", permanent: false },
      { source: "/wrapped", destination: "/#wrapped", permanent: false },
    ];
  },
};

export default nextConfig;
