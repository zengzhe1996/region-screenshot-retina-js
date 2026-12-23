export function pixelate(canvas, dpr) {
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas
  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data
  const pixels = new Uint32Array(data.buffer, data.byteOffset, data.length / 4)
  // 每个色块宽高为 10 CSS 像素，小数倍率下按边界取整，避免误差累积。
  const step = 10 * dpr
  for (let row = 0, top = 0; top < height; row++) {
    const bottom = Math.min(height, Math.round((row + 1) * step))
    for (let col = 0, left = 0; left < width; col++) {
      const right = Math.min(width, Math.round((col + 1) * step))
      let r = 0, g = 0, b = 0, a = 0
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const i = (y * width + x) * 4
          r += data[i]
          g += data[i + 1]
          b += data[i + 2]
          a += data[i + 3]
        }
      }
      const count = (right - left) * (bottom - top)
      // 通过同一块内存读取打包后的颜色，按行填充，避免每个像素重复求平均。
      const first = top * width + left
      data[first * 4] = r / count
      data[first * 4 + 1] = g / count
      data[first * 4 + 2] = b / count
      data[first * 4 + 3] = a / count
      const color = pixels[first]
      for (let y = top; y < bottom; y++) {
        pixels.fill(color, y * width + left, y * width + right)
      }
      left = right
    }
    top = bottom
  }
  ctx.putImageData(imageData, 0, 0)
  return canvas
}
