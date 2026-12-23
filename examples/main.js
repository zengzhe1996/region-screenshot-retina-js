import RegionScreenshot from '../src/region-screenshot.js'

const images = import.meta.glob('./assets/emoji-[1-4].png', {
  eager: true, query: '?url', import: 'default'
})

const emoji = {
  className: 'emoji',
  optionsHtml: Object.values(images).map((src, index) =>
    `<img src="${src}" class="${index === 0 ? 'active' : ''}" alt="表情 ${index + 1}">`
  ).join(''),
  onOptionsCreated(menu) {
    menu.addEventListener('click', event => {
      if (!event.target.matches('img')) return
      menu.querySelector('.active')?.classList.remove('active')
      event.target.classList.add('active')
    })
  },
  onDrawingOpen(canvas, item, save) {
    const ctx = canvas.getContext('2d')
    canvas.style.cursor = 'crosshair'
    canvas.onclick = ({ offsetX, offsetY }) => {
      const image = item.querySelector('img.active')
      if (!image.naturalWidth) return
      ctx.drawImage(image, offsetX - image.naturalWidth / 2, offsetY - image.naturalHeight / 2)
      save()
    }
  },
  onDrawingClose(canvas) {
    canvas.onclick = null
    canvas.style.cursor = 'default'
  }
}

const preview = document.querySelector('.screenshot-img')
const image = preview.querySelector('img')
const message = document.querySelector('#status')
const buttons = document.querySelectorAll('.screenshot-btns button')

const mode = document.querySelector('#export-mode')
const copy = document.querySelector('#copy-to-clipboard')
const copyStatus = document.querySelector('#copy-status')
const requestedMode = new URL(location.href).searchParams.get('exportMode')
if (requestedMode === 'selection' || requestedMode === 'retina') {
  mode.value = requestedMode
}

function showSizeExample() {
  const scale = mode.value === 'retina' ? window.devicePixelRatio : 1
  document.querySelector('#size-example').textContent =
    `框选 400 × 200，文件 ${Math.round(400 * scale)} × ${Math.round(200 * scale)} 像素`
}

mode.addEventListener('change', showSizeExample)
window.addEventListener('resize', showSizeExample)
showSizeExample()

function setBusy(busy) {
  mode.disabled = busy
  copy.disabled = busy
  buttons.forEach(button => { button.disabled = busy })
}

function start(options) {
  message.textContent = ''
  setBusy(true)
  copyStatus.textContent = ''
  const shot = new RegionScreenshot({
    ...options, exportMode: mode.value, copyToClipboard: copy.checked
  })
  shot.on('clipboardSuccess', () => {
    copyStatus.textContent = '截图已复制到剪贴板'
  })
  shot.on('clipboardError', () => {
    copyStatus.textContent = '未能自动复制，可右键点击预览图复制图片'
  })
  // 预览始终按选区的 CSS 尺寸显示，Retina 文件保留全部设备像素。
  shot.on('regionDragEnd', ({ startX, startY, endX, endY }) => {
    image.width = Math.max(1, Math.round(endX - startX))
    image.height = Math.max(1, Math.round(endY - startY))
  })
  shot.on('screenshotGenerated', url => {
    setBusy(false)
    image.onload = () => {
      preview.hidden = false
    }
    image.src = url
  })
  shot.on('screenshotDownload', () => setBusy(false))
  shot.on('closed', () => setBusy(false))
  shot.on('errorCreated', error => {
    setBusy(false)
    message.textContent = error?.name === 'NotAllowedError'
      ? '未获得共享权限。重新截图时请选择当前标签页。'
      : '截图失败，请使用支持屏幕共享的浏览器，在 HTTPS 或 localhost 下重试。'
  })
}

document.querySelector('.screenshot').onclick = () => start()
document.querySelector('.screenshot-custom').onclick = () => start({ customDrawing: [emoji] })
document.querySelector('.screenshot-initialRegion').onclick = () => {
  const width = Math.min(600, innerWidth)
  const height = Math.min(450, innerHeight)
  start({
    initialRegion: {
      left: Math.floor((innerWidth - width) / 2),
      top: Math.floor((innerHeight - height) / 2),
      width, height
    }
  })
}
document.querySelector('.screenshot-close').onclick = () => {
  preview.hidden = true
  image.removeAttribute('src')
  image.onload = null
}
