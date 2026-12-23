import RegionScreenshot, {
  type RegionScreenshotOptions, type RegionBounds, type CustomDrawing
} from 'region-screenshot-retina-js'

const custom: CustomDrawing = {
  className: 'mark',
  onOptionsCreated(menu) { menu?.querySelector('button') },
  onDrawingOpen(canvas, item, save) {
    canvas.getContext('2d')?.fillRect(0, 0, item.clientWidth, 2)
    save()
  },
  onDrawingClose(canvas) { canvas.onclick = null }
}

const options: RegionScreenshotOptions = {
  globalColorOptions: ['#ffff00'] as const,
  initialRegion: { left: 1, top: 0, width: 120, height: 80 },
  rectangleOptions: { size: [2, 4] },
  regionSizeIndicator: { show: false },
  exportMode: 'retina',
  copyToClipboard: true,
  historyLimit: 10,
  customDrawing: [custom]
}

const shot = new RegionScreenshot(options)
const moved = (region: RegionBounds) => region.endX - region.startX
shot.on('regionDragging', moved)
shot.off('regionDragging', moved)
shot.on('screenshotGenerated', png => png.toUpperCase())
shot.on('closed', () => {})
shot.on('clipboardSuccess', () => {})
shot.on('clipboardError', error => error instanceof Error && error.message)
shot.close()

// @ts-expect-error Unsupported event name.
shot.on('invalid', () => {})
// @ts-expect-error Region data is not a PNG URL.
shot.on('screenshotDownload', moved)
// @ts-expect-error Invalid line width.
new RegionScreenshot({ arrowOptions: { size: ['2px'] } })
// @ts-expect-error Unsupported PNG sizing mode.
new RegionScreenshot({ exportMode: 'double' })
// @ts-expect-error Clipboard opt-in is boolean.
new RegionScreenshot({ copyToClipboard: 'true' })
