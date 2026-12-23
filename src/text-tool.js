import domToImage from 'dom-to-image'

export function activateText(tools, settings) {
  tools.canvas.style.cursor = 'text'
  let input = null
  const padding = 3
  const borderWidth = 1
  let pending
  const renderText = async () => {
    const content = input.children[0]
    if (content.innerText) {
      const bounds = content.getBoundingClientRect()
      const origin = tools.canvas.getBoundingClientRect()
      const { a: scaleX, d: scaleY } = tools.ctx.getTransform()
      const x = Math.round((bounds.left - origin.left) * scaleX)
      const y = Math.round((bounds.top - origin.top) * scaleY)
      // 保持原有换行和字号，将 DOM 在栅格化前缩放到目标像素尺寸。
      const url = await domToImage.toPng(content, {
        width: Math.ceil(bounds.width * scaleX),
        height: Math.ceil(bounds.height * scaleY),
        style: {
          boxSizing: 'border-box',
          maxWidth: 'none',
          maxHeight: 'none',
          width: bounds.width + 'px',
          height: bounds.height + 'px',
          transformOrigin: 'top left',
          transform: `scale(${scaleX}, ${scaleY})`
        }
      })
      const img = new Image()
      img.src = url
      await img.decode()
      if (!input || tools.session.closed) return
      tools.ctx.save()
      tools.ctx.resetTransform()
      tools.ctx.drawImage(img, x, y)
      tools.ctx.restore()
      tools.saveHistory({ x, y, width: img.width, height: img.height })
    }
    input.remove()
    tools.textInputs.delete(input)
    input = null
  }
  tools.drawTextActivity = () => {
    if (!input || pending) return
    // 工具切换后仍可能有文字正在栅格化，导出前等待所有已提交的文字。
    pending = renderText().catch(error => {
      tools.session.finish('errorCreated', error)
    }).finally(() => {
      tools.pendingText.delete(pending)
      pending = null
    })
    tools.pendingText.add(pending)
  }
  function click(event) {
    if (input) {
      tools.drawTextActivity()
      return
    }
    const { x, y } = tools.getMouseRelativeXy(event)
    const minWidth = 30
    const inset = (padding + borderWidth) * 2
    const left = Math.max(borderWidth, Math.min(x - padding, tools.width - minWidth - inset))
    const top = Math.max(borderWidth, Math.min(
      y - settings.size / 2 - padding, tools.height - settings.size - inset
    ))
    const origin = tools.canvas.getBoundingClientRect()
    input = document.createElement('div')
    Object.assign(input.style, {
      position: 'fixed',
      left: origin.left + left + 'px',
      top: origin.top + top + 'px',
      zIndex: '10000',
      overflow: 'hidden',
      fontWeight: 'bolder',
      border: borderWidth + 'px solid ' + settings.color
    })
    const content = document.createElement('div')
    content.contentEditable = 'true'
    Object.assign(content.style, {
      minWidth: minWidth + 'px',
      maxWidth: Math.max(0, tools.width - left - inset) + 'px',
      minHeight: settings.size + 'px',
      maxHeight: Math.max(0, tools.height - top - inset) + 'px',
      background: 'transparent',
      outline: 'none',
      padding: padding + 'px',
      fontSize: settings.size + 'px',
      color: settings.color,
      fontFamily: 'Arial'
    })
    input.appendChild(content)
    tools.textInputs.add(input)
    document.body.appendChild(input)
    content.focus()
  }
  function outsideClick(event) {
    if (input && event.target !== tools.canvas && !input.contains(event.target)) {
      tools.drawTextActivity()
    }
  }
  tools.canvas.addEventListener('click', click)
  document.addEventListener('click', outsideClick)
  return (switchingTool = false) => {
    if (switchingTool && input) {
      tools.drawTextActivity()
    } else {
      input?.remove()
      tools.textInputs.delete(input)
      input = null
    }
    tools.drawTextActivity = null
    tools.canvas.removeEventListener('click', click)
    document.removeEventListener('click', outsideClick)
    tools.canvas.style.cursor = 'default'
  }
}
