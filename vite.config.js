import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Link previews need the image's full address. Vercel provides the domain during its build.
const site = process.env.VITE_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
const meta = (property, content) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })
const shareImage = {
  name: 'share-image',
  transformIndexHtml: () => (site ? [meta('og:url', site), meta('og:image', `${site}/share.png`)] : []),
}

export default defineConfig({ plugins: [react(), shareImage] })
