import '../assets/index.scss'
import { pixelSize } from './canvas'
import { captureFrame } from './capture'
import { Interaction } from './interaction'
import { SelectRegion } from './select-region'
import { Tools } from './tools'

// 同一页可能存在多个等待授权的实例。最后一个关闭时恢复原有内联样式。
let locks = 0
let savedStyles
function lockPage() {
  const style = document.body.style
  if (locks++ === 0) {
    savedStyles = ['overflow-x', 'overflow-y', 'user-select'].map(name => [
      name, style.getPropertyValue(name), style.getPropertyPriority(name)
    ])
    style.overflow = 'hidden'
    style.userSelect = 'none'
  }
  return () => {
    if (--locks === 0) {
      for (const [name, value, priority] of savedStyles) {
        style.setProperty(name, value, priority)
      }
    }
  }
}

class RegionScreenshot extends Interaction {
  constructor(options = {}) {
    super()
    this.controller = new AbortController()
    this.closed = false
    this.region = new SelectRegion({ ...options, regionColor: options.regionColor ?? '#409eff' }, this)
    this.tools = new Tools(options, this)
    this.unlockPage = lockPage()
    this.on('regionDragStart', () => this.tools.toolbar.hide())
    this.on('regionDragEnd', () => this.tools.toolbar.show(this.region))
    this.on('toolsCanvasCreated', () => this.region.notAllowDragRegion())
    this.screenshot().then(canvas => {
      if (this.closed) return
      this.region.screenshot = canvas
      this.tools.screenshot = canvas
      this.region.init()
    }).catch(error => this.finish('errorCreated', error))
  }
  screenshot() {
    return captureFrame(() => ({
      width: pixelSize(innerWidth, this.dpr),
      height: pixelSize(innerHeight, this.dpr)
    }), this.controller.signal)
  }
  finish(name, value) {
    if (this.closed || this.finishing) return
    this.finishing = true
    try {
      this.emit(name, value)
    } finally {
      this.close()
    }
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.controller.abort()
    this.events.clear()
    if (this.region.canvas) {
      this.region.notAllowDragRegion()
      this.region.canvas.remove()
      this.region.canvas.width = 0
    }
    this.region.screenshot = null
    try {
      this.tools.close()
    } finally {
      this.unlockPage()
    }
  }
}
export default RegionScreenshot
