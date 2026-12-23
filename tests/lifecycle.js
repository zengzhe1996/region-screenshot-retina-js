// 在独立 Chrome 页面内运行，所有共享流均来自测试画布。
const tick = () => new Promise(resolve => setTimeout(resolve, 0))
const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
function mouse(canvas, type, x, y) {
  const bounds = canvas.getBoundingClientRect()
  canvas.dispatchEvent(new MouseEvent(type, {
    bubbles: true, clientX: bounds.left + x, clientY: bounds.top + y
  }))
}
function tool(shot, name) {
  shot.tools.handle.querySelector('.region-screenshot_' + name + ' .region-screenshot_tools_btn').click()
}
async function openShot(options = {}) {
  const shot = new RegionScreenshot({
    initialRegion: { left: 10, top: 15, width: 300, height: 200 },
    ...options
  })
  await new Promise((resolve, reject) => {
    shot.on('successCreated', resolve)
    shot.on('errorCreated', reject)
  })
  return shot
}

async function testLifecycle() {
  stage = 'listener cleanup'
  const handlers = new Set()
  const add = document.addEventListener
  const remove = document.removeEventListener
  document.addEventListener = function (type, callback, ...args) {
    if (['mousemove', 'mouseup', 'click'].includes(type)) handlers.add(callback)
    add.call(this, type, callback, ...args)
  }
  document.removeEventListener = function (type, callback, ...args) {
    handlers.delete(callback)
    remove.call(this, type, callback, ...args)
  }
  try {
    for (const mode of ['select', 'move', 'resize', 'paint', 'text']) {
      const shot = await openShot(mode === 'select' ? { initialRegion: null } : {})
      if (mode === 'paint' || mode === 'text') tool(shot, mode)
      const canvas = shot.tools.canvas || shot.region.canvas
      if (mode === 'text') {
        mouse(canvas, 'click', 20, 20)
        document.querySelector('[contenteditable]').innerText = 'cancel'
        tool(shot, 'finish')
      } else {
        mouse(canvas, 'mousedown', mode === 'resize' ? 10 : 40, 40)
        mouse(canvas, 'mousemove', 90, 90)
      }
      check(handlers.size > 0, mode + ' handler missing')
      let late = 0
      for (const name of ['screenshotGenerated', 'regionDragging', 'errorCreated']) {
        shot.on(name, () => late++)
      }
      shot.close()
      shot.close()
      await frame()
      check(!late && !handlers.size, mode + ' handlers after close')
      check(!document.querySelector('[contenteditable], canvas, .region-screenshot_tools'), mode + ' DOM')
    }
  } finally {
    document.addEventListener = add
    document.removeEventListener = remove
  }

  stage = 'events'
  const shot = await openShot()
  let offCalls = 0, moved = 0, closed = 0
  const off = () => offCalls++
  for (const event of ['regionDragging', 'toolsCanvasCreated', 'closed']) {
    shot.on(event, off)
    shot.off(event, off)
  }
  shot.on('regionDragging', () => moved++)
  shot.on('closed', () => closed++)
  const canvas = shot.region.canvas
  mouse(canvas, 'mousedown', 40, 40)
  for (let i = 1; i <= 20; i++) mouse(canvas, 'mousemove', 40 + i, 40 + i)
  mouse(canvas, 'mouseup', 60, 60)
  check(moved === 1 && shot.region.startX === 30 && shot.region.startY === 35, 'coalesced move')
  mouse(canvas, 'mousedown', 30, 35)
  mouse(canvas, 'mousemove', 25, 20)
  mouse(canvas, 'mouseup', 25, 20)
  check(shot.region.startX === 25 && shot.region.endX === 330, 'resize')
  tool(shot, 'rectangle')
  tool(shot, 'close')
  check(offCalls === 0 && closed === 1 && shot.closed, 'off or close')

  stage = 'toolbar'
  let customItem, customCanvas, opened = 0, disposed = 0
  const controls = await openShot({
    globalColorOptions: ['#0000ff'],
    rectangleOptions: { size: [2, 8], color: ['#ff0000', '#00ff00'] },
    customDrawing: [{
      className: 'stamp',
      optionsHtml: '<button type="button">Stamp</button>',
      onOptionsCreated(menu) {
        check(menu instanceof HTMLDivElement, 'custom submenu')
        menu.querySelector('button').dataset.ready = 'yes'
      },
      onDrawingOpen(canvas, item, save) {
        opened++
        customItem = item
        customCanvas = canvas
        check(this === item && item.querySelector('[data-ready]'), 'custom item')
        canvas.onclick = () => {
          canvas.getContext('2d').fillRect(0, 0, 4, 4)
          save()
        }
      },
      onDrawingClose(canvas, item) {
        check(canvas === customCanvas && item === customItem, 'custom close arguments')
        canvas.onclick = null
        disposed++
      }
    }]
  })
  const root = controls.tools.handle
  tool(controls, 'rectangle')
  const rectangle = root.querySelector('.region-screenshot_rectangle')
  check(getComputedStyle(rectangle.querySelector('button')).backgroundImage.includes('data:image/'),
    'injected icon')
  rectangle.querySelector('[line-width="8"]').click()
  rectangle.querySelector('[line-color="#00ff00"]').click()
  tool(controls, 'circle')
  check(root.querySelector('.region-screenshot_circle [line-color="#0000ff"]'), 'global palette')
  tool(controls, 'rectangle')
  const target = controls.tools.canvas
  mouse(target, 'mousedown', 25, 25)
  mouse(target, 'mousemove', 150, 125)
  mouse(target, 'mouseup', 150, 125)
  check(pixel(target, px(147), px(75)) === '0,255,0,255', 'remember tool size and color')
  tool(controls, 'custom_tools')
  mouse(target, 'click', 10, 10)
  check(controls.tools.history.entries.length === 2, 'custom save')
  controls.close()
  check(opened === 1 && disposed === 1 && target.onclick === null, 'custom disposal')

  stage = 'history'
  const drawing = await openShot({ historyLimit: 2 })
  tool(drawing, 'rectangle')
  const tools = drawing.tools
  function stroke(x) {
    mouse(tools.canvas, 'mousedown', x, 20)
    mouse(tools.canvas, 'mousemove', x + 15, 40)
    mouse(tools.canvas, 'mouseup', x + 15, 40)
  }
  stroke(25)
  const first = await tools.screenshotGenerate()
  check(tools.history.bytes < tools.canvas.width * tools.canvas.height, 'small patch footprint')
  stroke(100)
  stroke(175)
  check(tools.history.entries.length === 2, 'undo limit')
  tools.revocation()
  tools.revocation()
  tools.revocation()
  check(await tools.screenshotGenerate() === first, 'oldest retained state')
  check(!tools.history.bytes, 'undo bytes')
  tool(drawing, 'paint')
  mouse(tools.canvas, 'mousedown', 45, 70)
  mouse(tools.canvas, 'mousemove', 100, 130)
  mouse(tools.canvas, 'mousemove', 155, 70)
  await frame()
  mouse(tools.canvas, 'mousemove', 210, 130)
  mouse(tools.canvas, 'mouseup', 210, 130)
  check(tools.ctx.getImageData(px(100), px(129), 1, 1).data[3] > 0, 'coalesced path')
  tools.revocation()
  check(await tools.screenshotGenerate() === first, 'multiple preview frames undo')
  stroke(45)
  drawing.close()
  check(!tools.history.bytes && !tools.history.committed.width, 'release undo bitmaps')

  stage = 'undo memory budget'
  const full = await openShot({ initialRegion: { left: 0, top: 0, width: 600, height: 360 } })
  tool(full, 'rectangle')
  const bytes = full.tools.canvas.width * full.tools.canvas.height * 4
  const budget = 64 * 1024 * 1024
  const retained = Math.floor(budget / bytes)
  for (let i = 0; i < retained + 2; i++) full.tools.saveHistory()
  const history = full.tools.history
  check(history.limit === 30 && history.entries.length === retained && history.bytes <= budget,
    'evict full-size patches')
  full.close()

  stage = 'single export'
  const once = await openShot({ historyLimit: 0 })
  tool(once, 'rectangle')
  once.tools.saveHistory()
  check(!once.tools.history.entries.length, 'disable undo')
  let generated = 0
  once.on('screenshotGenerated', () => generated++)
  tool(once, 'finish')
  tool(once, 'finish')
  await tick()
  check(once.closed && generated === 1, 'duplicate finish')

  stage = 'overlap'
  const a = await openShot()
  const b = await openShot()
  tool(a, 'circle')
  check(a.tools.canvas && !b.tools.canvas, 'toolbar isolation')
  a.close()
  a.close()
  check(document.body.style.overflow === 'hidden', 'nested lock')
  b.close()
  check(!document.body.style.overflow && !document.body.style.userSelect, 'restore empty styles')
}

async function testCaptureCleanup() {
  stage = 'capture cancellation'
  RegionScreenshot.prototype.screenshot = capture
  const devices = navigator.mediaDevices
  const style = document.body.style
  style.setProperty('overflow', 'auto', 'important')
  style.userSelect = 'text'
  const verify = () => {
    check(style.overflow === 'auto' && style.userSelect === 'text', 'body restoration')
    check(style.getPropertyPriority('overflow-x') === 'important', 'style priority')
    check(!document.querySelector('canvas, .region-screenshot_tools, [style*="cursor: none"]'), 'capture DOM')
  }
  let late = 0
  let grant
  devices.getDisplayMedia = () => new Promise(resolve => { grant = resolve })
  const cancelled = new RegionScreenshot()
  cancelled.on('successCreated', () => late++)
  cancelled.on('errorCreated', () => late++)
  cancelled.close()
  const stream = document.createElement('canvas').captureStream()
  grant(stream)
  await tick()
  check(stream.getTracks()[0].readyState === 'ended' && !late, 'late permission')
  verify()

  for (const mode of ['unsupported', 'denied', 'closed', 'ended', 'play error']) {
    stage = mode
    const source = document.createElement('canvas')
    const stream = source.captureStream(0)
    const track = stream.getTracks()[0]
    const play = HTMLVideoElement.prototype.play
    if (mode === 'play error') HTMLVideoElement.prototype.play = () => Promise.reject(Error('play'))
    devices.getDisplayMedia = mode === 'unsupported' ? undefined : async () => {
      if (mode === 'denied') throw new DOMException('Denied', 'NotAllowedError')
      return stream
    }
    const shot = new RegionScreenshot()
    let errors = 0
    shot.on('errorCreated', () => errors++)
    await Promise.resolve()
    if (mode === 'ended') track.dispatchEvent(new Event('ended'))
    if (mode === 'closed') shot.close()
    await tick()
    HTMLVideoElement.prototype.play = play
    check(shot.closed && errors === (mode === 'closed' ? 0 : 1), mode + ' single error')
    if (mode !== 'unsupported' && mode !== 'denied') {
      check(track.readyState === 'ended', mode + ' track stop')
    }
    track.stop()
    verify()
  }
  style.removeProperty('overflow')
  style.removeProperty('user-select')
}
