const mime = 'image/png'

function encodePng(canvas, signal) {
  return new Promise((resolve, reject) => {
    if (!canvas || signal.aborted) {
      reject(new DOMException('Capture cancelled', 'AbortError'))
      return
    }
    canvas.toBlob(blob => {
      if (signal.aborted) reject(new DOMException('Capture cancelled', 'AbortError'))
      else if (!blob) reject(new Error('Could not encode PNG'))
      else resolve(blob)
    }, mime)
  })
}

function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function writePng(png) {
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      throw new DOMException('Image clipboard is unavailable', 'NotSupportedError')
    }
    // 部分浏览器要求在点击事件内调用 write，不能等文字渲染或 PNG 编码完成。
    await navigator.clipboard.write([new ClipboardItem({ [mime]: png })])
    return { event: 'clipboardSuccess' }
  } catch (error) {
    // 权限或兼容性问题不应中断截图生成。
    return { event: 'clipboardError', error }
  }
}

export async function exportWithClipboard(output, signal) {
  const png = output.then(canvas => encodePng(canvas, signal))
  const copying = writePng(png)
  const url = await png.then(readDataUrl)
  return { url, ...await copying }
}
