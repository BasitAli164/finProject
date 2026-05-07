/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  // output: 'export',
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL}/:path*`, // Update port if needed
      },
    ]
  },
  assetPrefix: './',
}

module.exports = nextConfig
