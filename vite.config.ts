import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }

// 组件库会往页面里插两段固定的样式（按钮的触摸方式、弹窗打开时背后不滚动），
// 只放行内容一字不差的这两段；组件库升级后内容变了，e2e 会报出来
const LIBRARY_STYLES = [
  '38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=',
  'gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg=',
]
  .map((hash) => `'sha256-${hash}'`)
  .join(' ')

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  `style-src 'self' ${LIBRARY_STYLES}`,
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/** 开发时的热更新要用内联脚本，所以只在打包时加 */
const csp = (): Plugin => ({
  name: 'moon-note-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
      injectTo: 'head-prepend',
    },
  ],
})

export default defineConfig({
  // GitHub Pages 的网址在子路径下，见 docs/11-deploy.md
  base: '/moon-note/',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    csp(),
    VitePWA({
      // 有新版本先提示，用户点了才更新
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/moon-note/',
        name: '月笺',
        short_name: '月笺',
        description: '只存在自己设备里的日记',
        lang: 'zh-CN',
        display: 'standalone',
        start_url: '/moon-note/',
        scope: '/moon-note/',
        background_color: '#fbeef1',
        theme_color: '#fbeef1',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{html,js,css,png,svg}'] },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
