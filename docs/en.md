# region-screenshot-retina-js

[简体中文](../README.md) · English

Capture part of a browser tab and annotate it with rectangles, ellipses, freehand strokes, mosaic, text, arrows or custom tools. Move or resize the selection before drawing. Undo annotations, download the PNG or receive it as a data URL. The library bundles its styles and icons and needs no jQuery.

## 2.0.0 release notes

- The new `exportMode` option defaults to `'retina'`, preserving the high-resolution output of 1.1.1. Set `exportMode: 'selection'` to match the PNG dimensions to the selection in CSS pixels.
- Shapes, text, mosaic and custom tools now support **Retina annotations**. Use CSS coordinates in custom tools and remove any manual DPR scaling.
- Enable `copyToClipboard` to **copy the PNG to the clipboard** on Finish. The option defaults to off. Listen for `clipboardSuccess` or `clipboardError`. A failed copy still returns the screenshot.
- **Screen sharing stops after the first frame**, eliminating the fixed 500 ms delay. Fixes cover `off()`, lingering drag listeners, late permission responses after cancellation and page style restoration.
- Preview updates now share a single redraw per frame. Built-in tools save only the affected pixels for **undo**. The new `historyLimit` defaults to 30 steps, with a 64 MiB pixel budget for undo entries.
- The library now ships **TypeScript declarations** with typed events. Capture and annotation code live in separate modules and use native DOM APIs in place of jQuery. The repository uses pnpm, builds the demo separately and adds tests for display scaling, clipboard behavior and package installation.

## Quick start

```sh
npm install region-screenshot-retina-js
```

Use HTTPS or localhost in a browser with `getDisplayMedia()` support. Create an instance from a user gesture such as a button click. Select the current tab in the browser permission dialog. Sharing stops as soon as the first frame is captured. Editing happens locally. Capture covers the visible viewport only.

```html
<button id="capture">Capture</button>
<img id="preview" alt="Screenshot preview">
```

```js
import RegionScreenshot from 'region-screenshot-retina-js'

document.querySelector('#capture').addEventListener('click', () => {
  const shot = new RegionScreenshot({ downloadName: 'feedback' })
  const preview = document.querySelector('#preview')
  shot.on('regionDragEnd', ({ startX, startY, endX, endY }) => {
    preview.width = Math.round(endX - startX)
    preview.height = Math.round(endY - startY)
  })
  shot.on('screenshotGenerated', url => {
    preview.src = url
  })
  shot.on('errorCreated', error => console.error(error))
})
```

**Other environments**

- CommonJS bundlers can use `const RegionScreenshot = require('region-screenshot-retina-js')`.
- For a plain HTML page, copy `dist/region-screenshot.umd.js` to your static directory. Load `<script src="/region-screenshot.umd.js"></script>` to use the global `RegionScreenshot` constructor.
- In server-rendered applications, create instances only in a browser event handler.

## Copy to clipboard

Set `copyToClipboard: true` to copy the PNG image to the system clipboard on Finish. Paste it with ⌘V or Ctrl+V in an application that accepts images. Download and Close leave the clipboard unchanged. The SDK defaults to off and the demo defaults to on.

```js
document.querySelector('#capture').onclick = () => {
  const shot = new RegionScreenshot({ copyToClipboard: true })
  shot.on('clipboardSuccess', () => console.log('Image copied'))
  shot.on('clipboardError', error => console.warn('Copy failed', error))
  const preview = document.querySelector('#preview')
  shot.on('regionDragEnd', ({ startX, startY, endX, endY }) => {
    preview.width = Math.round(endX - startX)
    preview.height = Math.round(endY - startY)
  })
  shot.on('screenshotGenerated', url => {
    preview.src = url
  })
}
```

The clipboard image honors `exportMode` and includes the annotations. Copying requires a secure context and a browser with Clipboard API support for PNG writes. If permission is denied or the API is unavailable, `screenshotGenerated` still fires so the user can copy the preview manually.

## Export dimensions

The PNG uses device pixels by default. The Finish and Download callbacks, downloaded file and clipboard image all use the same `exportMode`. Coordinates, line widths and font sizes use CSS pixels.

| `exportMode` | PNG dimensions for a 400 × 200 selection at 2× |
| --- | --- |
| `'retina'` (default) | 800 × 400 |
| `'selection'` | 400 × 200 |

In `'retina'` mode, the library multiplies each dimension by `shot.dpr` and rounds to the nearest integer. At 1×, both modes produce a 400 × 200 PNG for this selection. Source detail depends on the browser's capture stream. Display the preview at the selection's CSS dimensions as shown in the quick start.

Custom tools can draw directly at `event.offsetX` and `event.offsetY`. The context is already scaled. Use `canvas.getBoundingClientRect()` for layout. The values of `canvas.width`, `canvas.height` and the coordinates passed to `getImageData()` use bitmap pixels.

## Options

All options are optional. This TypeScript example starts with a preset selection and custom brush sizes and colors.

```ts
import RegionScreenshot, { type RegionScreenshotOptions } from 'region-screenshot-retina-js'

const options: RegionScreenshotOptions = {
  initialRegion: { left: 50, top: 80, width: 600, height: 400 },
  paintOptions: { size: [2, 4, 8], color: ['#dd3344', '#1166ee'] },
  regionSizeIndicator: { fontSize: 16 },
  historyLimit: 15
}

document.querySelector('#capture')?.addEventListener('click', () => {
  const shot = new RegionScreenshot(options)
  shot.on('regionDragEnd', ({ startX, endX }) => console.log(endX - startX))
})
```

| Option | Default | Purpose |
| --- | --- | --- |
| `initialRegion` | Manual selection | Viewport coordinates as `{ left, top, width, height }` |
| `copyToClipboard` | `false` | Copy a PNG image on Finish |
| `exportMode` | `'retina'` | Export at device resolution, or set `'selection'` to match the selection in CSS pixels |
| `downloadName` | `screenshot` | File name without the automatic `.png` extension |
| `regionColor` | `#409eff` | Selection border and active toolbar color |
| `maskColor` | `rgba(0,0,0,0.5)` | Overlay outside the selection |
| `regionSizeIndicator` | `{ show: true, color: '#ffffff', fontSize: 14 }` | Selection size label. Set any subset of fields. |
| `globalColorOptions` | Red, yellow, blue, green, dark gray, light gray | Color array. A tool's own `color` array takes precedence. |
| `rectangleOptions`, `circleOptions`, `paintOptions`, `arrowOptions` | `size: [4, 6, 8]` | Stroke width array `size` and palette `color` |
| `textOptions` | `size: [16, 18, 20]` | Font size array `size` and palette `color` |
| `mosaicOptions` | `size: [6, 8, 10]` | Mosaic brush width array `size` |
| `historyLimit` | `30` | Maximum undo steps. Set to 0 to disable undo. |
| `customDrawing` | `[]` | Array of custom drawing tools |

Built-in tools save pixels in the affected area. The undo stack drops older entries when its pixel data exceeds 64 MiB. It retains the latest step even if that step alone exceeds the budget. Custom tools may change any pixel, so each custom save covers the entire annotation layer.

## Events and cancellation

Subscribe with `shot.on(name, callback)`. To unsubscribe, pass the same function reference to `shot.off(name, callback)`. Bundled TypeScript declarations infer callback parameters from the event name.

| Event | When it fires and what the callback receives |
| --- | --- |
| `successCreated` | The capture canvas is ready. No arguments. |
| `errorCreated` | An error during permission handling, frame capture, text rendering or export. Receives the error. |
| `regionDragStart`, `regionDragging`, `regionDragEnd` | Before, during and after selection changes. Each receives `{ startX, startY, endX, endY }`. |
| `toolsCanvasCreated` | The first annotation layer is ready and the selection is locked. No arguments. |
| `clipboardSuccess` | The browser copied the PNG. No arguments. |
| `clipboardError` | Copying failed. Receives the error. The PNG callback still runs. |
| `screenshotGenerated` | The user selects Finish. Receives a PNG data URL. |
| `screenshotDownload` | A download starts. Receives a PNG data URL. |
| `closed` | The user selects Close on the toolbar. No arguments. |

Finish, download and error paths release resources automatically. Calling `shot.close()` cancels the operation without emitting `closed`. Calling it repeatedly is safe. The browser controls the permission dialog. If you close the instance before granting permission, any stream returned later stops immediately. If no frame arrives within 10 seconds of permission being granted, the instance emits `errorCreated`.

## Custom drawing

Set `className` for the toolbar item. Only supply trusted markup in the optional `optionsHtml` field. The `onOptionsCreated(menu)` callback receives the menu element or `undefined` if omitted. The second argument of both drawing callbacks is the containing `<li>` element. Call `save()` after each completed edit and remove custom handlers on close.

```css
.stamp .region-screenshot_tools_btn::before { content: '★'; }
```

```js
const stamp = {
  className: 'stamp',
  optionsHtml: '<input type="color" value="#ff3344">',
  onDrawingOpen(canvas, item, save) {
    const ctx = canvas.getContext('2d')
    canvas.onclick = ({ offsetX, offsetY }) => {
      ctx.fillStyle = item.querySelector('input').value
      ctx.font = '24px sans-serif'
      ctx.fillText('★', offsetX, offsetY)
      save()
    }
  },
  onDrawingClose(canvas) {
    canvas.onclick = null
  }
}

document.querySelector('#capture').onclick = () => {
  new RegionScreenshot({ customDrawing: [stamp] })
}
```

## Development

Use Node.js 22 and pnpm 10. Browser tests require Chrome. Set `CHROME_BIN` to override its executable path. Tests generate synthetic frames without sharing your screen.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
```

- `pnpm build` writes the ESM and UMD bundles and TypeScript declarations to `dist/`.
- `pnpm build:demo` builds the [example](https://github.com/zengzhe1996/region-screenshot-retina-js/blob/master/examples/main.js) separately into `examples/build/` for static hosting over HTTPS.
- `pnpm test` builds the library, checks strict types, installs the packed library into a temporary project, runs Chrome regression tests at 1×, 1.25×, 1.5×, 2× and 3×, and tests all three demo modes.

MIT license. Text rendering uses [dom-to-image](https://github.com/tsayen/dom-to-image).
