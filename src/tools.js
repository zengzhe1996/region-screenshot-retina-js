import { createDrawingCanvas, cropRegion, resizeToSelection } from './canvas'
import { exportWithClipboard } from './clipboard'
import { DrawingHistory } from './drawing-history'
import { Interaction } from './interaction'
import { activateStroke } from './stroke-tools'
import { activateText } from './text-tool'
import { Toolbar } from './toolbar'

export class Tools extends Interaction {
  constructor(options, session) {
    super(session)
    this.region = session.region
    this.downloadName = options.downloadName ?? 'screenshot'
    this.exportMode = options.exportMode ?? 'retina'
    this.copyToClipboard = options.copyToClipboard === true
    this.textInputs = new Set()
    this.pendingText = new Set()
    this.historyLimit = options.historyLimit
    this.toolbar = new Toolbar(options, {
      select: tool => this.selectTool(tool),
      revocation: () => this.revocation(),
      close: () => session.finish('closed'),
      finish: () => this.exportImage(false),
      download: () => this.exportImage(true)
    }, session.controller.signal)
    this.handle = this.toolbar.element
  }
  selectTool(tool) {
    this.closeCurrentDraw?.(true)
    this.closeCurrentDraw = null
    if (!tool || this.session.closed) return
    this.createCanvas()
    if (this.session.closed) return
    if (tool.custom) {
      this.closeCurrentDraw = this.drawCustom(tool)
    } else if (tool.name === 'text') {
      this.closeCurrentDraw = activateText(this, tool.settings)
    } else {
      this.closeCurrentDraw = activateStroke(this, tool.name, tool.settings)
    }
  }
  createCanvas() {
    if (this.canvas || this.session.closed) return
    const { startX, startY, endX, endY } = this.region
    this.width = Math.max(1, endX - startX)
    this.height = Math.max(1, endY - startY)
    this.canvas = createDrawingCanvas(this.width, this.height, this.dpr)
    this.history = new DrawingHistory(this.canvas, this.historyLimit)
    this.ctx = this.canvas.getContext('2d')
    Object.assign(this.canvas.style, {
      position: 'fixed', top: startY + 'px', left: startX + 'px', zIndex: '9999'
    })
    document.body.appendChild(this.canvas)
    this.emit('toolsCanvasCreated')
  }
  getOriginImg() {
    return cropRegion(this.screenshot, this.region, this.dpr)
  }
  updateUndoButton() {
    this.toolbar.setUndoEnabled(this.history.entries.length > 0)
  }
  revocation() {
    if (!this.history || this.stopDrag) return
    this.history.undo()
    this.updateUndoButton()
  }
  async exportImage(download) {
    if (this.exporting || this.session.closed) return
    this.exporting = true
    try {
      if (download) {
        this.session.finish('screenshotDownload', await this.screenshotDownload())
      } else if (this.copyToClipboard) {
        const result = await exportWithClipboard(this.renderOutput(), this.session.controller.signal)
        if (this.session.closed) return
        try {
          this.emit(result.event, result.error)
        } finally {
          this.session.finish('screenshotGenerated', result.url)
        }
      } else {
        this.session.finish('screenshotGenerated', await this.screenshotGenerate())
      }
    } catch (error) {
      this.session.finish('errorCreated', error)
    }
  }
  async renderOutput() {
    this.drawTextActivity?.()
    if (this.pendingText.size) await Promise.all(this.pendingText)
    if (this.session.closed) return
    const canvas = this.getOriginImg()
    if (this.canvas) canvas.getContext('2d').drawImage(this.canvas, 0, 0)
    return this.exportMode === 'retina' ? canvas : resizeToSelection(canvas, this.region)
  }
  async screenshotGenerate() {
    const output = await this.renderOutput()
    return output?.toDataURL('image/png')
  }
  async screenshotDownload() {
    let url = await this.screenshotGenerate()
    if (this.session.closed) return
    let a = document.createElement('a')
    a.href = url
    a.download = this.downloadName + '.png'
    a.click()
    return url
  }
  drawCustom({ item, custom }) {
    this.ctx.save()
    const save = () => this.saveHistory()
    custom.onDrawingOpen?.call(item, this.canvas, item, save)
    return () => {
      try {
        custom.onDrawingClose?.call(item, this.canvas, item)
      } finally {
        this.ctx.restore()
      }
    }
  }
  saveHistory(area) {
    if (this.session.closed) return
    this.history.save(area)
    this.updateUndoButton()
  }
  close() {
    try {
      this.closeCurrentDraw?.()
    } finally {
      this.closeCurrentDraw = null
      this.drawTextActivity = null
      this.textInputs.forEach(input => input.remove())
      this.textInputs.clear()
      this.pendingText.clear()
      this.history?.close()
      this.mosaicPattern = null
      if (this.canvas) {
        this.canvas.remove()
        this.canvas.width = 0
      }
      this.screenshot = null
      this.handle.remove()
    }
  }
}
