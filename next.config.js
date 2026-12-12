/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Match the actual precomputed WebP widths used by NewsImage's loader.
    deviceSizes: [640, 1200],
    imageSizes: [240],
    domains: ['images.unsplash.com', 'logo.clearbit.com'],
  },
  async redirects() {
    return [
      { source: '/news/openai-launches-gpt63-astra-model', destination: '/news/openai-launches-gpt-63-astra-with-audiovideo-perception', permanent: true },
      { source: '/tools/support-pawcinema-com', destination: '/tools/pawcinema', permanent: true },
      // The separate done-for-you service is paused; keep shared links useful.
      { source: '/marketing', destination: '/spotlight', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: '/news-images/:image',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/track/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
