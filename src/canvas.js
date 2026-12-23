// 交互使用 CSS 像素，位图尺寸只在创建时取整，避免小数 DPR 下重复缩放。
export function pixelSize(size, dpr) {
  return Math.max(1, Math.round(size * dpr))
}

export function createBitmap(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export function createDrawingCanvas(width, height, dpr) {
  const canvas = createBitmap(pixelSize(width, dpr), pixelSize(height, dpr))
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  canvas.getContext('2d').scale(canvas.width / width, canvas.height / height)
  return canvas
}

export function cropRegion(screenshot, region, dpr) {
  const { startX, startY, endX, endY } = region
  const width = pixelSize(Math.max(1, endX - startX), dpr)
  const height = pixelSize(Math.max(1, endY - startY), dpr)
  // 在原图上按整数像素裁剪，右下边缘有取整误差时向内对齐。
  const maxX = screenshot.width - width
  const maxY = screenshot.height - height
  const x = endX === region.width ? maxX : Math.min(Math.round(startX * dpr), maxX)
  const y = endY === region.height ? maxY : Math.min(Math.round(startY * dpr), maxY)
  const canvas = createBitmap(width, height)
  canvas.getContext('2d').drawImage(screenshot, x, y, width, height, 0, 0, width, height)
  return canvas
}

// 最后统一缩放已合成的位图，避免标注和底图分别取整产生偏移。
export function resizeToSelection(canvas, { startX, startY, endX, endY }) {
  const width = pixelSize(endX - startX, 1)
  const height = pixelSize(endY - startY, 1)
  if (width === canvas.width && height === canvas.height) return canvas
  const output = createBitmap(width, height)
  const ctx = output.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, 0, 0, width, height)
  return output
}
