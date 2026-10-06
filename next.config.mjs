const backendOrigin = process.env.BACKEND_URL || 'http://localhost:5000';

const nextConfig = {
  output: 'standalone',
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  images: { unoptimized: true },
  trailingSlash: true,
  assetPrefix: '',
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts', 'date-fns']
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendOrigin.replace(/\/$/, '')}/api/:path*`
      },
      {
        source: '/uploads/:path*',
        destination: `${backendOrigin.replace(/\/$/, '')}/uploads/:path*`
      }
    ];
  }
};

export default nextConfig;
