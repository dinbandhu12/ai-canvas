/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  // Allow server-side use of fluent-ffmpeg (prevents bundling, uses native require)
  // Note: in Next.js 14, this is under experimental
  experimental: {
    serverComponentsExternalPackages: [
      'fluent-ffmpeg',
      '@ffmpeg-installer/ffmpeg',
    ],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Exclude ffmpeg packages from bundling entirely
      const existing = config.externals || []
      config.externals = [
        ...(Array.isArray(existing) ? existing : [existing]),
        'fluent-ffmpeg',
        '@ffmpeg-installer/ffmpeg',
        ({ request }, callback) => {
          if (request && request.includes('@ffmpeg-installer')) {
            return callback(null, `commonjs ${request}`)
          }
          callback()
        },
      ]
    }
    return config
  },
}

export default nextConfig
