// Builds the practice copy into one file, practice-dist/index.html
process.env.VITE_REG_MOCK = '1'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
await build({ configFile: false, plugins: [react()], logLevel: 'error', build: { outDir: 'practice-dist', emptyOutDir: true, cssCodeSplit: false, assetsInlineLimit: 400000, rollupOptions: { input: 'practice.html', output: { inlineDynamicImports: true } } } })
const dir = 'practice-dist/assets/', files = fs.readdirSync(dir), read = x => files.filter(f => f.endsWith(x)).map(f => fs.readFileSync(dir + f, 'utf8')).join('\n')
let page = fs.readFileSync('practice-dist/practice.html', 'utf8').replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="(stylesheet|modulepreload)" crossorigin[^>]*>/g, '')
page = page.replace('</head>', () => `<style>${read('.css')}</style></head>`).replace('</body>', () => `<script type="module">${read('.js').replaceAll('</script', '<\\/script')}</script></body>`)
fs.rmSync('practice-dist', { recursive: true }); fs.mkdirSync('practice-dist'); fs.writeFileSync('practice-dist/index.html', page)
console.log('practice-dist/index.html', Math.round(page.length / 1024) + ' KB')
