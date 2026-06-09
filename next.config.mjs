import withPWA from '@ducanh2912/next-pwa';
import bundleAnalyzer from '@next/bundle-analyzer';
const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});
const withPWAConfig = withPWA({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  runtimeCaching: [],
  navigateFallback: null,
  exclude: [/\/api\//],
});
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  webpack: (config, { isServer, dev }) => {
    if (!isServer && !dev && config.optimization.splitChunks && typeof config.optimization.splitChunks === 'object') {
      config.optimization.splitChunks.cacheGroups = {
        ...config.optimization.splitChunks.cacheGroups,
        recharts: {
          test: /[\/\\]node_modules[\/\\]recharts[\/\\]/,
          name: 'recharts',
          chunks: 'async',
          priority: 30,
          enforce: true,
        },
      };
    }
    return config;
  },
  env: {
    NEXT_PUBLIC_RECAPTCHA_SITE_KEY: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LcnzdMsAAAAAFMiVZYDL751VuEilwhqHvg2H2W4',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'eu2.contabostorage.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};
export default withBundleAnalyzer(withPWAConfig(nextConfig));
