/** Keep development and production build artifacts separate. */
const nextConfig = {
  images: { unoptimized: true },
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
};
export default nextConfig;
