import { Interaction } from './interaction'
import { createDrawingCanvas } from './canvas'

export class SelectRegion extends Interaction {
  constructor(options, session) {
    super(session)
    this.canvas = null
    this.ctx = null
    this.startX = 0
    this.startY = 0
    this.endX = 0
    this.endY = 0
    this.regionColor = options.regionColor
    this.screenshot = options.screenshot
    this.initialRegion = options.initialRegion
    this.regionSizeIndicator = {
      show: options.regionSizeIndicator?.show ?? true,
      color: options.regionSizeIndicator?.color ?? '#ffffff',
      fontSize: options.regionSizeIndicator?.fontSize ?? 14
    }
    this.maskColor = options.maskColor ?? 'rgba(0, 0, 0, 0.5)'
  }
  init() {
    this.width = innerWidth
    this.height = innerHeight
    this.canvas = createDrawingCanvas(this.width, this.height, this.dpr)
    Object.assign(this.canvas.style, {
      cursor: 'crosshair', position: 'fixed', top: '0', left: '0', zIndex: '9999'
    })
    document.body.appendChild(this.canvas)
    this.ctx = this.canvas.getContext('2d')
    this.ctx.drawImage(this.screenshot, 0, 0, this.width, this.height)
    this.ctx.fillStyle = this.maskColor
    this.ctx.fillRect(0, 0, this.width, this.height)
    this.emit('successCreated')
    if (this.session.closed) return
    if (this.initialRegion) {
      let { left, top, width, height } = this.initialRegion
      let startX = Math.min(Math.max(left, 0), this.width - 1)
      let startY = Math.min(Math.max(top, 0), this.height - 1)
      let endX = Math.max(startX + 1, Math.min(width + left, this.width))
      let endY = Math.max(startY + 1, Math.min(height + top, this.height))
      let params = {
        startX,
        startY,
        endX,
        endY
      }
      this.emit('regionDragStart', params)
      this.setRegionSize(startX, startY, endX, endY)
      this.allowDragRegion()
      this.emit('regionDragEnd', params)
    } else {
      this.canvas.onmousedown = e => this.beginDrag(e, 'select')
    }
  }
  hitTest({ x, y }) {
    const tolerance = 2
    const { startX, startY, endX, endY } = this
    if (x < startX - tolerance || x > endX + tolerance ||
        y < startY - tolerance || y > endY + tolerance) return ''
    const horizontal = Math.abs(x - startX) <= tolerance ? 'w' :
      Math.abs(x - endX) <= tolerance ? 'e' : ''
    const vertical = Math.abs(y - startY) <= tolerance ? 'n' :
      Math.abs(y - endY) <= tolerance ? 's' : ''
    return vertical + horizontal || 'move'
  }
  allowDragRegion() {
    if (this.session.closed) return
    this.canvas.style.cursor = 'default'
    this.canvas.onmousemove = e => {
      if (this.stopDrag) return
      const mode = this.hitTest(this.getMouseRelativeXy(e))
      this.canvas.style.cursor = !mode ? 'default' : mode === 'move' ? mode : mode + '-resize'
    }
    this.canvas.onmousedown = e => {
      const mode = this.hitTest(this.getMouseRelativeXy(e))
      if (mode) this.beginDrag(e, mode)
    }
  }
  beginDrag(e, mode) {
    const origin = this.getMouseRelativeXy(e)
    const { startX, startY, endX, endY } = this
    let started = false
    let x, y
    const sample = event => {
      const point = this.getMouseRelativeXy(event)
      x = Math.max(0, Math.min(point.x, this.width))
      y = Math.max(0, Math.min(point.y, this.height))
    }
    const render = () => {
      if (!started) {
        started = true
        this.emit('regionDragStart', mode === 'select'
          ? { startX: origin.x, startY: origin.y, endX: x, endY: y }
          : { startX, startY, endX, endY })
      }
      if (mode === 'select') {
        this.setRegionSize(origin.x, origin.y, x, y)
      } else if (mode === 'move') {
        const dx = Math.max(-startX, Math.min(this.width - endX, x - origin.x))
        const dy = Math.max(-startY, Math.min(this.height - endY, y - origin.y))
        this.setRegionSize(startX + dx, startY + dy, endX + dx, endY + dy)
      } else {
        this.setRegionSize(
          mode.includes('w') ? x : startX, mode.includes('n') ? y : startY,
          mode.includes('e') ? x : endX, mode.includes('s') ? y : endY
        )
      }
    }
    this.trackDrag(sample, render, () => {
      if (mode === 'select') this.allowDragRegion()
      this.emit('regionDragEnd', {
        startX: this.startX, startY: this.startY, endX: this.endX, endY: this.endY
      })
    })
  }
  notAllowDragRegion() {
    this.stopDrag?.()
    this.canvas.onmousedown = null
    this.canvas.onmousemove = null
  }
  setRegionSize(startX, startY, endX, endY) {
    if (this.session.closed) return
    const lineWidth = 2 //区域线宽
    const indicatorSize = 6 //区域八个指示器大小
    const marginToText = 5 //文字与区域间距
    const textSize = this.regionSizeIndicator.fontSize //文字大小
    this.ctx.clearRect(0, 0, this.width, this.height)
    this.ctx.drawImage(this.screenshot, 0, 0, this.width, this.height)
    this.startX = Math.min(startX, endX)
    this.endX = Math.max(startX, endX)
    this.startY = Math.min(startY, endY)
    this.endY = Math.max(startY, endY)

    const width = this.endX - this.startX
    const height = this.endY - this.startY
    this.ctx.beginPath()
    this.ctx.rect(0, 0, this.width, this.height)
    this.ctx.rect(this.startX, this.startY, width, height)
    this.ctx.fillStyle = this.maskColor
    this.ctx.fill('evenodd')
    this.ctx.lineWidth = lineWidth
    this.ctx.strokeStyle = this.regionColor
    this.ctx.strokeRect(this.startX, this.startY, width, height)
    this.ctx.font = textSize + 'px Arial'
    this.ctx.textBaseline = 'bottom'
    this.ctx.textAlign = 'left'
    let text = `${Math.max(
      1,
      Math.round(this.endX - this.startX)
    )} x ${Math.max(1, Math.round(this.endY - this.startY))}`
    const labelHeight = this.ctx.measureText(text).fontBoundingBoxAscent ?? textSize
    const labelY = this.startY - lineWidth - marginToText
    if (this.regionSizeIndicator.show) {
      const above = labelY >= labelHeight
      this.ctx.fillStyle = this.regionSizeIndicator.color
      this.ctx.fillText(text, this.startX + (above ? 2 : marginToText),
        above ? labelY : this.startY + lineWidth + textSize + marginToText)
    }

    const half = indicatorSize / 2
    this.ctx.fillStyle = this.regionColor
    for (let row = 0; row <= 2; row++) {
      for (let col = 0; col <= 2; col++) {
        if (row === 1 && col === 1) continue
        this.ctx.fillRect(
          this.startX + col * width / 2 - half,
          this.startY + row * height / 2 - half,
          indicatorSize, indicatorSize
        )
      }
    }

    this.emit('regionDragging', {
      startX: this.startX,
      startY: this.startY,
      endX: this.endX,
      endY: this.endY
    })
  }
}
