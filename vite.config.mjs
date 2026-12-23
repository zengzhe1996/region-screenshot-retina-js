import { defineConfig } from 'vite'
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js'

export default defineConfig(({ command, mode }) => {
  const demo = command === 'serve' || mode === 'demo'
  return {
    root: demo ? 'examples' : '.',
    base: './',
    publicDir: demo ? false : 'types',
    css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
    server: { open: true, host: '0.0.0.0' },
    build: demo ? { outDir: 'build' } : {
      outDir: 'dist',
      lib: {
        entry: 'src/region-screenshot.js',
        name: 'RegionScreenshot',
        formats: ['es', 'umd'],
        fileName: 'region-screenshot'
      }
    },
    plugins: demo ? [] : [cssInjectedByJsPlugin({ topExecutionPriority: false })]
  }
})
