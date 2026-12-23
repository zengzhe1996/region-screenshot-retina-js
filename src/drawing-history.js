import { createBitmap } from './canvas'

// 只保留一份已提交的标注层。撤销栈保存每次修改前的局部像素，不包含截图背景。
const MAX_BYTES = 64 * 1024 * 1024

function copyArea(source, target, { x, y, width, height }) {
  const ctx = target.getContext('2d')
  ctx.save()
  ctx.resetTransform()
  ctx.clearRect(x, y, width, height)
  ctx.drawImage(source, x, y, width, height, x, y, width, height)
  ctx.restore()
}

export class DrawingHistory {
  constructor(canvas, limit) {
    this.canvas = canvas
    this.committed = createBitmap(canvas.width, canvas.height)
    this.limit = Number.isInteger(limit) && limit >= 0 ? limit : 30
    this.entries = []
    this.bytes = 0
  }

  restore(area) {
    copyArea(this.committed, this.canvas, area)
  }

  // 自定义工具可修改整张画布，未指定范围时保留全图。
  save({ x = 0, y = 0, width = this.canvas.width, height = this.canvas.height } = {}) {
    const right = Math.min(this.canvas.width, Math.ceil(x + width))
    const bottom = Math.min(this.canvas.height, Math.ceil(y + height))
    x = Math.max(0, Math.floor(x))
    y = Math.max(0, Math.floor(y))
    width = right - x
    height = bottom - y
    if (width <= 0 || height <= 0) return
    const area = { x, y, width, height }
    if (this.limit > 0) {
      const bytes = width * height * 4
      // 即使单次修改超过预算，也保留最近一次撤销。
      while (this.entries.length && (
        this.entries.length >= this.limit || this.bytes + bytes > MAX_BYTES
      )) {
        this.release(this.entries.shift())
      }
      const before = createBitmap(width, height)
      before.getContext('2d').drawImage(this.committed, x, y, width, height, 0, 0, width, height)
      this.entries.push({ area, before, bytes })
      this.bytes += bytes
    }
    copyArea(this.canvas, this.committed, area)
  }

  undo() {
    const entry = this.entries.pop()
    if (!entry) return
    const { area, before } = entry
    const ctx = this.committed.getContext('2d')
    ctx.clearRect(area.x, area.y, area.width, area.height)
    ctx.drawImage(before, area.x, area.y)
    this.restore(area)
    this.release(entry)
  }

  release(entry) {
    this.bytes -= entry.bytes
    entry.before.width = 0
  }

  close() {
    this.entries.forEach(entry => this.release(entry))
    this.entries.length = 0
    this.committed.width = 0
  }
}
