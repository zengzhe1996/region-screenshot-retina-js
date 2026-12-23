// Exercise the actual static build without opening a screen-sharing prompt.
const find = selector => document.querySelector(selector)
const report = body => fetch('/result', { method: 'POST', body })

async function waitFor(predicate, label) {
  const deadline = performance.now() + 4000
  while (!predicate()) {
    if (performance.now() > deadline) throw new Error(label + ' ' + find('#status').textContent)
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
}

async function exercise(mode, retina = true) {
  const copy = find('#copy-to-clipboard')
  copy.checked = mode !== 'screenshot-custom'
  let written
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    async write([item]) {
      if (mode === 'screenshot-initialRegion') throw new DOMException('Denied', 'NotAllowedError')
      written = await item.getType('image/png')
    }
  } })
  find('.' + mode).click()
  await waitFor(() => find('canvas'), mode + ' canvas')
  const preset = mode === 'screenshot-initialRegion'
  if (!preset) {
    const drag = (type, x, y) => find('canvas').dispatchEvent(
      new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
    )
    drag('mousedown', 50, 50)
    drag('mousemove', 450, 250)
    drag('mouseup', 450, 250)
  }
  if (mode === 'screenshot-custom') {
    find('.emoji .region-screenshot_tools_btn').click()
    const emoji = find('.emoji img:nth-child(2)')
    await emoji.decode()
    emoji.click()
    if (!emoji.classList.contains('active')) throw new Error('Emoji selection')
    find('canvas:last-of-type').dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: 150, clientY: 150 })
    )
    if (find('.region-screenshot_revocation button').disabled) throw new Error('Emoji history')
  }
  find('.region-screenshot_finish .region-screenshot_tools_btn').click()
  await waitFor(() => !find('.screenshot-img').hidden, mode + ' preview')
  const image = find('.screenshot-img img')
  const expectedWidth = preset ? 600 : 400
  const expectedHeight = preset ? Math.min(450, innerHeight) : 200
  const scale = retina ? devicePixelRatio : 1
  if (image.naturalWidth !== expectedWidth * scale || image.naturalHeight !== expectedHeight * scale ||
      image.clientWidth !== expectedWidth || image.clientHeight !== expectedHeight) {
    throw new Error(mode + ' preview size')
  }
  const status = find('#copy-status').textContent
  if (!copy.checked) {
    if (status || written) throw new Error('Copy opt-out')
  } else if (preset) {
    if (!status.includes('未能自动复制')) throw new Error('Copy failure message')
  } else if (!written || !status.includes('已复制')) {
    throw new Error('Copy success message')
  }
  find('.screenshot-close').click()
  if (find('.screenshot').disabled || find('canvas')) throw new Error(mode + ' cleanup')
}

window.addEventListener('load', async () => {
  navigator.mediaDevices.getDisplayMedia = async ({ video }) => {
    const canvas = document.createElement('canvas')
    canvas.width = video.width
    canvas.height = video.height
    const stream = canvas.captureStream(15)
    const update = () => {
      if (!stream.active) return
      canvas.getContext('2d').fillRect(0, 0, canvas.width, canvas.height)
      requestAnimationFrame(update)
    }
    update()
    return stream
  }
  try {
    const settings = find('#export-mode')
    if (!find('#copy-to-clipboard').checked) throw new Error('Copy not enabled by default')
    if (settings.value !== 'retina' || !find('#size-example').textContent.includes('文件 800 × 400')) {
      throw new Error('Expected Retina by default')
    }
    for (const mode of ['screenshot', 'screenshot-initialRegion', 'screenshot-custom']) {
      await exercise(mode)
    }
    if (settings.disabled) throw new Error('Export mode still disabled')
    settings.value = 'selection'
    settings.dispatchEvent(new Event('change'))
    if (!find('#size-example').textContent.includes('文件 400 × 200')) throw new Error('Selection size hint')
    await exercise('screenshot', false)
    report('PASS demo')
  } catch (error) {
    report(error.stack)
  }
})
