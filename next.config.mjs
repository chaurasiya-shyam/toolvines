/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  async redirects() {
    return [
      {
        source: '/image-to-:target(\\d+kb)',
        destination: '/image-to/:target',
        permanent: true,
      },
      {
        source: '/compress-image-to-:target(\\d+kb)',
        destination: '/image-to/:target',
        permanent: true,
      },
    ];
  },
}

export default nextConfig
