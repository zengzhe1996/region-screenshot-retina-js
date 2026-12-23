import { createBitmap } from './canvas'

// 注册首帧回调后再启动播放，避免静态标签页只有一帧时错过通知。
function waitForFrame(video, track, signal) {
  if (!track || track.readyState === 'ended') {
    return Promise.reject(new Error('No active video track'))
  }
  return new Promise((resolve, reject) => {
    let frameId
    const timer = setTimeout(() => fail(new Error('Timed out waiting for a video frame')), 10000)
    function cleanup() {
      clearTimeout(timer)
      if (frameId != null) video.cancelVideoFrameCallback(frameId)
      signal.removeEventListener('abort', abort)
      track.removeEventListener('ended', ended)
      video.removeEventListener('error', failed)
      video.removeEventListener('loadeddata', ready)
    }
    function fail(error) {
      cleanup()
      reject(error)
    }
    function ready() {
      cleanup()
      resolve()
    }
    const abort = () => fail(new DOMException('Capture cancelled', 'AbortError'))
    const ended = () => fail(new Error('Screen sharing stopped before the first frame'))
    const failed = () => fail(video.error || new Error('Could not play the capture stream'))
    signal.addEventListener('abort', abort, { once: true })
    track.addEventListener('ended', ended, { once: true })
    video.addEventListener('error', failed, { once: true })
    try {
      if (video.requestVideoFrameCallback) {
        frameId = video.requestVideoFrameCallback(ready)
      } else {
        video.addEventListener('loadeddata', ready, { once: true })
      }
      video.play().catch(fail)
    } catch (error) {
      fail(error)
    }
  })
}

export async function captureFrame(viewportSize, signal) {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { ...viewportSize(), cursor: 'never' },
    preferCurrentTab: true,
    audio: false
  })
  // 浏览器授权框不可由网页取消。关闭后才获准的流也必须停止。
  const video = document.createElement('video')
  const overlay = document.createElement('div')
  let released = false
  const release = () => {
    if (released) return
    released = true
    signal.removeEventListener('abort', release)
    overlay.remove()
    stream.getTracks().forEach(track => track.stop())
    video.srcObject = null
  }
  try {
    if (signal.aborted) return
    signal.addEventListener('abort', release, { once: true })
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;cursor:none'
    document.body.appendChild(overlay)
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    await waitForFrame(video, stream.getVideoTracks()[0], signal)
    if (signal.aborted) return
    // 授权期间用户可能调整了窗口大小。
    const { width, height } = viewportSize()
    const canvas = createBitmap(width, height)
    canvas.getContext('2d').drawImage(video, 0, 0, width, height)
    return canvas
  } finally {
    release()
  }
}
