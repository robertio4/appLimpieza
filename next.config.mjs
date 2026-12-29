/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      // PDFs attached to Gmail drafts (Vercel allows up to 4.5 MB)
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
