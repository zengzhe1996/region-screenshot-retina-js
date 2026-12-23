// Use real ClipboardItem objects but never access the developer's system clipboard.
async function testClipboard() {
  stage = 'clipboard'
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  const setClipboard = value => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value
  })
  const click = HTMLAnchorElement.prototype.click
  const initialRegion = { left: 10, top: 15, width: 300, height: 160 }
  try {
    HTMLAnchorElement.prototype.click = () => {}
    for (const mode of ['selection', 'retina', 'denied', 'unsupported', 'disabled', 'download', 'cancel']) {
      stage = 'clipboard ' + mode
      let calls = 0
      let written
      let failure
      let request
      setClipboard(mode === 'unsupported' ? undefined : {
        write(items) {
          calls++
          if (mode === 'denied') {
            return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
          }
          check(items.length === 1 && items[0] instanceof ClipboardItem, 'expected one ClipboardItem')
          check(items[0].types.join() === 'image/png', 'expected PNG only')
          request = items[0].getType('image/png').then(blob => { written = blob })
          return request
        }
      })
      const shot = await openShot({
        initialRegion,
        ...(mode === 'selection' ? { exportMode: 'selection' } : {}),
        ...(mode === 'disabled' ? {} : { copyToClipboard: true })
      })
      const events = []
      shot.on('clipboardSuccess', () => events.push('success'))
      shot.on('clipboardError', error => {
        failure = error
        events.push('error')
      })
      const result = new Promise((resolve, reject) => {
        shot.on('errorCreated', reject)
        shot.on('screenshotGenerated', url => {
          events.push('generated')
          resolve(url)
        })
        shot.on('screenshotDownload', url => {
          events.push('download')
          resolve(url)
        })
      })
      if (mode === 'retina' || mode === 'cancel') {
        tool(shot, 'text')
        mouse(shot.tools.canvas, 'click', 50, 50)
        document.querySelector('[contenteditable]').innerText = 'Copy PNG'
      }
      const action = mode === 'download' ? 'download' : 'finish'
      tool(shot, action)
      tool(shot, action)
      const enabled = !['disabled', 'download', 'unsupported'].includes(mode)
      check(calls === Number(enabled), mode + ' write must start once in the click handler')
      if (mode === 'cancel') {
        shot.close()
        await request.catch(() => {})
        check(!written && !events.length, 'cancel pending clipboard image')
        continue
      }
      const url = await result
      check(url.startsWith('data:image/png;base64,'), 'PNG callback missing')
      if (mode === 'denied' || mode === 'unsupported') {
        check(failure.name === (mode === 'denied' ? 'NotAllowedError' : 'NotSupportedError'), mode)
        check(events.join() === 'error,generated', 'copy failure preserves export')
      } else if (mode === 'disabled' || mode === 'download') {
        check(events.join() === (mode === 'download' ? 'download' : 'generated'), mode + ' event')
      } else {
        check(events.join() === 'success,generated', 'copy and export order')
        check(written.type === 'image/png', 'PNG clipboard type')
        const reader = new FileReader()
        const data = new Promise(resolve => { reader.onload = () => resolve(reader.result) })
        reader.readAsDataURL(written)
        check(await data === url, 'clipboard and callback bytes differ')
        const image = await decode(url)
        const scale = mode === 'retina' ? dpr : 1
        check(image.width === 300 * scale && image.height === 160 * scale, 'clipboard dimensions')
        if (mode === 'retina') {
          const rgba = image.getContext('2d').getImageData(0, 0, image.width, image.height).data
          check(rgba.some((v, i) => i % 4 === 0 && v > 180), 'pending text missing in clipboard')
        }
      }
    }
  } finally {
    HTMLAnchorElement.prototype.click = click
    if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor)
    else delete navigator.clipboard
  }
}
