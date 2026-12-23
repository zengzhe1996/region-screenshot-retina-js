const prefix = 'region-screenshot_'
const active = prefix + 'active'
const colors = ['#ff3a3a', '#f8b60f', '#0083ff', '#40ff00', '#363636', '#e9e9e9']
const tools = ['rectangle', 'circle', 'paint', 'mosaic', 'text', 'arrow']
const sizes = { mosaic: [6, 8, 10], text: [16, 18, 20] }

function append(parent, tag, ...classes) {
  const element = document.createElement(tag)
  element.className = classes.map(name => prefix + name).join(' ')
  parent.appendChild(element)
  return element
}

function addChoices(menu, tool, field, values, signal) {
  const list = append(menu, 'li', 'tools_' + field + '_instruction_list')
  const text = tool.name === 'text'
  const attribute = field === 'color' ? (text ? 'text-color' : 'line-color')
    : (text ? 'text-size' : 'line-width')
  for (const value of values) {
    const choice = append(list, 'div', 'tools_' + field)
    choice.setAttribute(attribute, value)
    if (field === 'color') {
      choice.style.backgroundColor = value
    } else if (text) {
      choice.textContent = 'T'
      choice.style.fontSize = value + 'px'
    } else {
      const dot = append(choice, 'div')
      dot.style.width = dot.style.height = value + 'px'
    }
    const choose = () => {
      list.querySelector('.' + active)?.classList.remove(active)
      choice.classList.add(active)
      tool.settings[field] = value
    }
    choice.addEventListener('click', choose, { signal })
    if (choice === list.firstChild) choose()
  }
}

function addButton(parent, name, drawing, click, signal) {
  const item = append(parent, 'li', drawing ? 'draw_item' : 'other_item', 'tools_item', name)
  const button = append(item, 'button', 'tools_btn')
  button.type = 'button'
  button.setAttribute('aria-label', name)
  button.addEventListener('click', click, { signal })
  return item
}

export class Toolbar {
  constructor(options, actions, signal) {
    this.element = document.createElement('div')
    this.element.className = prefix + 'tools'
    this.element.style.setProperty('--active-color', options.regionColor ?? '#409eff')
    this.hide()
    const drawing = append(this.element, 'ul', 'tools_drawing')
    const addTool = (name, custom) => {
      const tool = { name, custom, settings: {} }
      tool.item = addButton(drawing, name, true, () => {
        const next = this.selected === tool ? null : tool
        this.selected?.item.classList.remove(active)
        this.selected = next
        if (next) {
          next.item.classList.add(active)
          if (next.menu) this.positionMenu(next.menu)
        }
        actions.select(next)
      }, signal)
      return tool
    }

    for (const name of tools) {
      const tool = addTool(name)
      const config = options[name + 'Options'] ?? {}
      const menu = append(tool.item, 'ul', 'tools_options')
      tool.menu = menu
      addChoices(menu, tool, 'size', config.size ?? sizes[name] ?? [4, 6, 8], signal)
      if (name !== 'mosaic') {
        addChoices(menu, tool, 'color', config.color ?? options.globalColorOptions ?? colors, signal)
      }
    }
    for (const custom of options.customDrawing ?? []) {
      const tool = addTool('custom_tools', custom)
      tool.item.classList.add(custom.className)
      tool.item.firstElementChild.setAttribute('aria-label', custom.className)
      if (custom.optionsHtml) {
        tool.menu = append(tool.item, 'div', 'tools_options')
        // 仅接受调用方提供的可信菜单 HTML。
        tool.menu.innerHTML = custom.optionsHtml
      }
      custom.onOptionsCreated?.(tool.menu)
    }
    append(this.element, 'div', 'tools_split')
    const commands = append(this.element, 'ul')
    for (const name of ['revocation', 'close', 'download', 'finish']) {
      const item = addButton(commands, name, false, actions[name], signal)
      if (name === 'revocation') this.undo = item
    }
    this.setUndoEnabled(false)
    document.body.appendChild(this.element)
  }

  setUndoEnabled(enabled) {
    this.undo.classList.toggle(prefix + 'disabled', !enabled)
    this.undo.firstElementChild.disabled = !enabled
  }

  positionMenu(menu) {
    menu.style.transform = ''
    menu.classList.remove(prefix + 'top')
    const rect = menu.getBoundingClientRect()
    const dx = Math.max(-rect.left, Math.min(0, innerWidth - rect.right - 1))
    menu.style.transform = `translateX(${dx}px)`
    menu.style.setProperty('--tools_inner_translate_x', -dx + 'px')
    if (rect.bottom > innerHeight || this.above) {
      menu.classList.add(prefix + 'top')
      if (menu.getBoundingClientRect().top < 0) menu.classList.remove(prefix + 'top')
    }
  }

  show({ startX, startY, endX, endY }) {
    const gap = 10
    const style = this.element.style
    style.display = 'flex'
    const { offsetWidth: width, offsetHeight: height } = this.element
    const left = endX > width ? endX - width : startX
    const fitsBelow = endY + gap + height <= innerHeight
    this.above = !fitsBelow && startY >= gap + height
    const top = fitsBelow ? endY + gap : (this.above ? startY : endY) - gap - height
    style.left = Math.max(0, Math.min(innerWidth - width, left)) + 'px'
    style.top = Math.max(0, top) + 'px'
  }

  hide() {
    this.element.style.display = 'none'
  }
}
