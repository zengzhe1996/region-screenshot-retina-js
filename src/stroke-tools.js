import { pixelate } from './mosaic'

const shapes = {
  rectangle(ctx, x, y, endX, endY) {
    ctx.strokeRect(x, y, endX - x, endY - y)
  },
  circle(ctx, x, y, endX, endY) {
    ctx.beginPath()
    ctx.ellipse(
      (x + endX) / 2, (y + endY) / 2,
      Math.abs(endX - x) / 2, Math.abs(endY - y) / 2,
      0, 0, Math.PI * 2
    )
    ctx.stroke()
  },
  arrow(ctx, x, y, endX, endY) {
    const angle = Math.atan2(endY - y, endX - x)
    const distance = Math.hypot(endX - x, endY - y)
    const innerAngle = Math.PI / 18
    const outerAngle = Math.PI / 9
    const inner = Math.min(ctx.lineWidth, distance / 3) / 2 / Math.sin(innerAngle)
    const outer = inner * 1.2
    const wing = (length, offset) => {
      ctx.lineTo(
        endX - length * Math.cos(angle + offset),
        endY - length * Math.sin(angle + offset)
      )
    }
    ctx.beginPath()
    ctx.moveTo(x, y)
    wing(inner, -innerAngle)
    wing(outer, -outerAngle)
    ctx.lineTo(endX, endY)
    wing(outer, outerAngle)
    wing(inner, innerAngle)
    ctx.closePath()
    ctx.fill()
  }
}

// 所有笔画都用 CSS 坐标。仅把指针限制在选区内，物理像素由上下文变换处理。
export function activateStroke(tools, name, settings) {
  const draw = shapes[name]
  const freehand = name === 'paint' || name === 'mosaic'
  if (name === 'mosaic' && !tools.mosaicPattern) {
    const image = pixelate(tools.getOriginImg(), tools.dpr)
    tools.mosaicPattern = tools.ctx.createPattern(image, 'no-repeat')
    tools.mosaicPattern.setTransform(tools.ctx.getTransform().inverse())
  }
  tools.canvas.style.cursor = 'crosshair'
  tools.canvas.onmousedown = e => {
    const start = tools.getMouseRelativeXy(e)
    const path = freehand ? new Path2D() : null
    path?.moveTo(start.x, start.y)
    const { a: scaleX, d: scaleY } = tools.ctx.getTransform()
    const lineWidth = settings.size
    // 覆盖箭头的翼尖、折线斜接和抗锯齿边缘。
    const padding = 5 * lineWidth + 2
    let left = start.x, right = start.x, top = start.y, bottom = start.y
    let endX, endY, area
    const sample = event => {
      const { x, y } = tools.getMouseRelativeXy(event)
      endX = Math.max(0, Math.min(x, tools.width))
      endY = Math.max(0, Math.min(y, tools.height))
      path?.lineTo(endX, endY)
      left = Math.min(left, endX)
      right = Math.max(right, endX)
      top = Math.min(top, endY)
      bottom = Math.max(bottom, endY)
    }
    const render = () => {
      if (area) tools.history.restore(area)
      const x = Math.max(0, Math.floor((left - padding) * scaleX))
      const y = Math.max(0, Math.floor((top - padding) * scaleY))
      area = {
        x, y,
        width: Math.min(tools.canvas.width, Math.ceil((right + padding) * scaleX)) - x,
        height: Math.min(tools.canvas.height, Math.ceil((bottom + padding) * scaleY)) - y
      }
      tools.ctx.save()
      tools.ctx.lineWidth = lineWidth
      tools.ctx.strokeStyle = name === 'mosaic' ? tools.mosaicPattern : settings.color
      if (freehand) {
        tools.ctx.stroke(path)
      } else {
        tools.ctx.fillStyle = settings.color
        draw(tools.ctx, start.x, start.y, endX, endY)
      }
      tools.ctx.restore()
    }
    tools.trackDrag(sample, render, () => tools.saveHistory(area))
  }
  return () => {
    tools.stopDrag?.()
    tools.canvas.onmousedown = null
    tools.canvas.style.cursor = 'default'
  }
}
