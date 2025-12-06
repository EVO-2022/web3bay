/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost', 'ipfs.io', 'gateway.pinata.cloud'],
  },
};

module.exports = nextConfig;

