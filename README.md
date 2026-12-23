# region-screenshot-retina-js

简体中文 · [English](https://github.com/zengzhe1996/region-screenshot-retina-js/blob/master/docs/en.md)

浏览器选区截图插件。支持移动和缩放选区、矩形、椭圆、画笔、马赛克、文字、箭头、自定义绘制和撤销。完成后可获取 PNG 数据 URL，或直接下载图片。样式和图标已打包，无需额外引入 CSS 或 jQuery。

## 2.0.0 更新日志

- 新增 `exportMode` 选项，默认使用 `'retina'`，沿用 1.1.1 的高清导出方式。需要 PNG 尺寸与选区的 CSS 尺寸一致时，可设置 `exportMode: 'selection'`。
- 图形、文字、马赛克和自定义工具均支持**高清标注**。自定义工具可直接使用 CSS 坐标，请移除手动添加的 DPR 缩放。
- 新增 `copyToClipboard` 选项，默认关闭。启用后点击「完成」会**将 PNG 复制到剪贴板**，并触发 `clipboardSuccess` 或 `clipboardError`。复制失败仍会返回截图。
- 插件在**获取首帧后立即停止共享**，省去固定的 500 毫秒等待。修复 `off()` 解绑失效、拖动中关闭后监听器残留、授权取消后继续初始化和页面样式未恢复等问题。
- 合并同一帧内的预览重绘，内置工具的**撤销记录**只保存修改区域。新增 `historyLimit`，默认保留最多 30 步，撤销记录按 64 MiB 像素预算淘汰旧记录。
- 移除 jQuery，拆分截图与标注模块，提供 **TypeScript 声明**和事件参数推断。仓库统一使用 pnpm，示例可独立构建，并新增多倍率截图、剪贴板和安装兼容性测试。

## 快速开始

```sh
npm install region-screenshot-retina-js
```

在 HTTPS 或 localhost 下使用支持 `getDisplayMedia()` 的浏览器。请从点击等用户操作中创建实例，并在共享弹窗中选择当前标签页。插件获取首帧后立即停止共享，后续标注在本地完成。截图范围是当前视口，不包含需要滚动才能看到的内容。

```html
<button id="capture">截图</button>
<img id="preview" alt="截图预览">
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

**其他引入方式**

- CommonJS 构建工具可使用 `const RegionScreenshot = require('region-screenshot-retina-js')`。
- 普通网页可将包内的 `dist/region-screenshot.umd.js` 复制到静态目录，再用 `<script src="/region-screenshot.umd.js"></script>` 加载全局变量 `RegionScreenshot`。
- 在服务端渲染框架中，只在浏览器端的用户事件中创建实例。

## 自动复制到剪贴板

设置 `copyToClipboard: true` 后，点击工具栏的「完成」会把 PNG 图片写入系统剪贴板，可在支持粘贴图片的应用中使用 ⌘V 或 Ctrl+V。「下载」和「关闭」不会复制。SDK 默认关闭自动复制，示例页面默认勾选。

```js
document.querySelector('#capture').onclick = () => {
  const shot = new RegionScreenshot({ copyToClipboard: true })
  shot.on('clipboardSuccess', () => console.log('图片已复制'))
  shot.on('clipboardError', error => console.warn('自动复制失败', error))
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

复制的图片遵循 `exportMode`，包含已提交的标注。需要在安全上下文中使用支持 PNG 写入的 Clipboard API。若浏览器拒绝权限或缺少支持，仍会触发 `screenshotGenerated`，用户可从预览图手动复制。

## 导出尺寸

默认按设备像素导出。完成回调、下载文件、下载回调和剪贴板图片共用 `exportMode` 设置。选区、线宽和字号始终使用 CSS 像素。

| `exportMode` | 2 倍屏上框选 400 × 200 时的 PNG 尺寸 |
| --- | --- |
| `'retina'`（默认） | 800 × 400 |
| `'selection'` | 400 × 200 |

`'retina'` 模式将选区宽高分别乘以 `shot.dpr` 后四舍五入。像素比为 1 时，两种模式都导出 400 × 200 的 PNG。实际细节取决于浏览器提供的视频流分辨率。按选区的 CSS 尺寸显示预览即可，参见快速开始。

自定义绘制直接使用 `event.offsetX` 和 `event.offsetY`，无需再次缩放上下文。布局尺寸可通过 `canvas.getBoundingClientRect()` 读取。`canvas.width`、`canvas.height` 和 `getImageData()` 使用位图像素。

## 配置

所有配置均可选。下例指定一个初始选区并自定义画笔。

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

| 配置 | 默认值 | 用途 |
| --- | --- | --- |
| `initialRegion` | 手动框选 | 视口内的 `{ left, top, width, height }` |
| `copyToClipboard` | `false` | 点击「完成」时自动复制 PNG 图片 |
| `exportMode` | `'retina'` | 按设备像素导出，设为 `'selection'` 可按选区的 CSS 尺寸导出 |
| `downloadName` | `screenshot` | 文件名，自动追加 `.png` |
| `regionColor` | `#409eff` | 选区边框和工具栏选中颜色 |
| `maskColor` | `rgba(0,0,0,0.5)` | 选区外遮罩颜色 |
| `regionSizeIndicator` | `{ show: true, color: '#ffffff', fontSize: 14 }` | 选区尺寸标签，可局部覆盖 |
| `globalColorOptions` | 红、黄、蓝、绿、深灰、浅灰 | 颜色数组，工具自己的 `color` 优先 |
| `rectangleOptions`、`circleOptions`、`paintOptions`、`arrowOptions` | `size: [4, 6, 8]` | 可选线宽数组 `size` 和颜色数组 `color` |
| `textOptions` | `size: [16, 18, 20]` | 字号数组 `size` 和颜色数组 `color` |
| `mosaicOptions` | `size: [6, 8, 10]` | 马赛克笔宽数组 `size` |
| `historyLimit` | `30` | 最大撤销步数，设为 0 可禁用 |
| `customDrawing` | `[]` | 自定义绘制工具数组 |

内置工具仅保存被修改区域的像素。撤销记录按 64 MiB 的像素预算淘汰旧记录，单步超出预算时仍保留最近一步。自定义工具可修改整个画布，因此每次保存都会记录完整标注层。

## 事件和关闭

通过 `shot.on(name, callback)` 订阅事件。调用 `shot.off(name, callback)` 时需传入同一函数引用。包内包含 TypeScript 声明，支持按事件名称推断回调参数。

| 事件 | 回调参数和触发时机 |
| --- | --- |
| `successCreated` | 截图画布初始化完成，无参数 |
| `errorCreated` | 共享授权、取帧、文字渲染或导出失败，接收错误对象 |
| `regionDragStart`、`regionDragging`、`regionDragEnd` | 选区变化前、变化中和结束时，接收 `{ startX, startY, endX, endY }` |
| `toolsCanvasCreated` | 首次创建标注层，此后选区锁定，无参数 |
| `clipboardSuccess` | 自动复制成功，无参数 |
| `clipboardError` | 自动复制失败，接收错误对象，截图仍正常返回 |
| `screenshotGenerated` | 点击完成，接收 PNG 数据 URL |
| `screenshotDownload` | 触发下载，接收同一格式的 PNG 数据 URL |
| `closed` | 点击工具栏关闭按钮，无参数 |

完成、下载或出错后实例自动释放资源。主动调用 `shot.close()` 可取消当前操作，允许重复调用，不触发 `closed`。网页无法关闭浏览器授权弹窗，若先取消实例再授权，返回的媒体流会立即停止。授权后 10 秒仍未收到画面时会触发 `errorCreated`。

## 自定义绘制

`className` 为工具项类名。可选的 `optionsHtml` 只应包含可信 HTML。`onOptionsCreated(menu)` 接收菜单元素，未提供菜单时为 `undefined`。打开和关闭回调的第二个参数是包含菜单的工具项 `<li>`。绘制完成后调用 `save()`，关闭时清理自定义事件。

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

## 本地开发

使用 Node.js 22 和 pnpm 10。运行浏览器测试需要 Chrome，可通过 `CHROME_BIN` 指定可执行文件。测试使用合成画面，无需共享真实屏幕。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
```

- `pnpm build` 生成 ESM、UMD 和类型声明到 `dist/`。
- `pnpm build:demo` 单独构建[示例](https://github.com/zengzhe1996/region-screenshot-retina-js/blob/master/examples/main.js)到 `examples/build/`，可部署到 HTTPS 静态站点。
- `pnpm test` 包含库构建、严格类型检查、独立安装测试、Chrome 回归测试和示例页面交互测试。浏览器测试覆盖 1、1.25、1.5、2 和 3 倍屏。

采用 MIT 许可证。文字绘制使用 [dom-to-image](https://github.com/tsayen/dom-to-image)。
