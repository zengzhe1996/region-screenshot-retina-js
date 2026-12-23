export class Interaction {
  constructor(session) {
    this.session = session ?? this
    this.events = session?.events ?? new Map()
    this.dpr = session?.dpr ?? (window.devicePixelRatio || 1)
  }
  getMouseRelativeXy({ clientX, clientY }) {
    const { left, top } = this.canvas.getBoundingClientRect()
    return { x: clientX - left, y: clientY - top }
  }
  // 每个采样点都进入路径。预览每帧最多绘制一次，松开时同步提交最后一帧。
  trackDrag(sample, render, commit) {
    this.stopDrag?.()
    let frame = null
    let moved = false
    const paint = () => {
      frame = null
      render()
    }
    const move = e => {
      sample(e)
      moved = true
      if (frame === null) frame = requestAnimationFrame(paint)
    }
    const up = () => {
      const pending = frame !== null
      this.stopDrag()
      if (pending) paint()
      if (moved && !this.session.closed) commit()
    }
    this.stopDrag = () => {
      document.removeEventListener('mousemove', move)
      document.removeEventListener('mouseup', up)
      if (frame !== null) cancelAnimationFrame(frame)
      this.stopDrag = null
    }
    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', up)
  }
  emit(name, value) {
    const listeners = this.events.get(name)
    if (!listeners) return
    for (const callback of [...listeners]) {
      if (this.session.closed) break
      if (listeners.has(callback)) callback(value)
    }
  }
  on(name, callback) {
    if (this.session.closed) return
    if (!this.events.has(name)) this.events.set(name, new Set())
    this.events.get(name).add(callback)
  }
  off(name, callback) {
    this.events.get(name)?.delete(callback)
  }
}
