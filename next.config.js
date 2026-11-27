/** @type {import('next').NextConfig} */
const nextConfig = {
  // Builds a self-contained server (.next/standalone/server.js) with only the files it needs,
  // which keeps the Azure App Service deployment small and lets it start with `node server.js`.
  output: 'standalone',
  // Treat this folder as the project root, so server.js is always at the top of the standalone folder.
  outputFileTracingRoot: __dirname,
}

module.exports = nextConfig
