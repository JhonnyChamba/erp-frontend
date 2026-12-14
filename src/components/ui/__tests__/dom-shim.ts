// Minimal DOM shim for running @vue/test-utils component tests in Node without external dependencies.
class MiniNode {
  nodeType: number
  nodeName: string
  parentNode: MiniNode | null = null
  childNodes: MiniNode[] = []
  private _text = ''
  protected listeners = new Map<string, Array<(e: unknown) => void>>()

  constructor(nodeType: number, nodeName: string) {
    this.nodeType = nodeType
    this.nodeName = nodeName
  }

  get ownerDocument() {
    return globalThis.document
  }

  get firstChild() {
    return this.childNodes[0] || null
  }

  get nextSibling(): MiniNode | null {
    if (!this.parentNode) return null
    const idx = this.parentNode.childNodes.indexOf(this)
    return idx >= 0 ? this.parentNode.childNodes[idx + 1] || null : null
  }

  get textContent(): string {
    if (this.nodeType === 3 || this.nodeType === 8) return this._text
    return this.childNodes.map((c) => c.textContent).join('')
  }

  set textContent(val: string) {
    if (this.nodeType === 3 || this.nodeType === 8) {
      this._text = String(val ?? '')
      return
    }
    this.childNodes = []
    if (val !== '' && val !== null && val !== undefined) {
      this.appendChild(new MiniText(String(val)))
    }
  }

  get nodeValue() {
    return this._text
  }
  set nodeValue(val: string) {
    this._text = String(val ?? '')
  }

  appendChild<T extends MiniNode>(child: T): T {
    return this.insertBefore(child, null)
  }

  insertBefore<T extends MiniNode>(child: T, ref: MiniNode | null): T {
    if (child.parentNode) child.parentNode.removeChild(child)
    child.parentNode = this
    if (!ref) {
      this.childNodes.push(child)
    } else {
      const idx = this.childNodes.indexOf(ref)
      if (idx === -1) this.childNodes.push(child)
      else this.childNodes.splice(idx, 0, child)
    }
    return child
  }

  removeChild<T extends MiniNode>(child: T): T {
    const idx = this.childNodes.indexOf(child)
    if (idx >= 0) {
      this.childNodes.splice(idx, 1)
      child.parentNode = null
    }
    return child
  }

  contains(target: MiniNode | null): boolean {
    if (!target) return false
    if (target === this) return true
    return this.childNodes.some((c) => c.contains(target))
  }

  addEventListener(type: string, fn: (e: unknown) => void) {
    const list = this.listeners.get(type) || []
    list.push(fn)
    this.listeners.set(type, list)
  }

  removeEventListener(type: string, fn: (e: unknown) => void) {
    const list = this.listeners.get(type) || []
    this.listeners.set(
      type,
      list.filter((f) => f !== fn),
    )
  }

  dispatchEvent(event: Record<string, unknown>): boolean {
    if (!event.target) event.target = this
    if (!event.currentTarget) event.currentTarget = this
    let cur: MiniNode | null = this
    while (cur) {
      event.currentTarget = cur
      const list = cur.listeners.get(String(event.type)) || []
      for (const fn of [...list]) fn(event)
      if (event.cancelBubble) break
      cur = event.bubbles !== false ? cur.parentNode : null
    }
    return true
  }
}

class MiniText extends MiniNode {
  constructor(text: string) {
    super(3, '#text')
    this.textContent = text
  }
}

class MiniComment extends MiniNode {
  constructor(text: string) {
    super(8, '#comment')
    this.textContent = text
  }
}

class MiniElement extends MiniNode {
  tagName: string
  namespaceURI = 'http://www.w3.org/1999/xhtml'
  style: Record<string, string> = {}
  attributes = new Map<string, string>()
  value = ''
  checked = false
  disabled = false
  readOnly = false
  required = false
  tabIndex = 0
  offsetHeight = 200

  constructor(tagName: string) {
    super(1, tagName.toUpperCase())
    this.tagName = tagName.toUpperCase()
  }

  get id() {
    return this.attributes.get('id') || ''
  }
  set id(v: string) {
    this.attributes.set('id', String(v))
  }

  get className() {
    return this.attributes.get('class') || ''
  }
  set className(v: string) {
    this.attributes.set('class', String(v))
  }

  get classList() {
    const getSet = () =>
      new Set(
        (this.className || '')
          .split(/\s+/)
          .filter(Boolean),
      )
    return {
      contains: (c: string) => getSet().has(c),
      add: (...cs: string[]) => {
        const s = getSet()
        cs.forEach((c) => s.add(c))
        this.className = [...s].join(' ')
      },
      remove: (...cs: string[]) => {
        const s = getSet()
        cs.forEach((c) => s.delete(c))
        this.className = [...s].join(' ')
      },
    }
  }

  setAttribute(name: string, val: string) {
    const str = String(val)
    this.attributes.set(name, str)
    if (name === 'value') this.value = str
    if (name === 'disabled') this.disabled = str !== 'false'
  }
  getAttribute(name: string) {
    return this.attributes.has(name) ? this.attributes.get(name)! : null
  }
  removeAttribute(name: string) {
    this.attributes.delete(name)
    if (name === 'disabled') this.disabled = false
  }
  hasAttribute(name: string) {
    return this.attributes.has(name)
  }

  get children(): MiniElement[] {
    return this.childNodes.filter((c): c is MiniElement => c instanceof MiniElement)
  }

  get innerHTML() {
    return this.childNodes.map((c) => c.textContent).join('')
  }
  set innerHTML(val: string) {
    this.childNodes = []
    if (val) this.appendChild(new MiniText(val))
  }

  focus() {}
  blur() {}
  scrollIntoView() {}
  click() {
    if (this.disabled) return
    this.dispatchEvent({ type: 'click', bubbles: true, target: this })
  }
  getBoundingClientRect() {
    return { top: 100, bottom: 140, left: 20, right: 320, width: 300, height: 40 }
  }

  matches(selector: string): boolean {
    return matchesSelector(this, selector)
  }

  closest(selector: string): MiniElement | null {
    let cur: MiniNode | null = this
    while (cur instanceof MiniElement) {
      if (matchesSelector(cur, selector)) return cur
      cur = cur.parentNode
    }
    return null
  }

  querySelector(selector: string): MiniElement | null {
    return this.querySelectorAll(selector)[0] || null
  }

  querySelectorAll(selector: string): MiniElement[] {
    const out: MiniElement[] = []
    const walk = (node: MiniNode) => {
      for (const child of node.childNodes) {
        if (child instanceof MiniElement) {
          if (matchesSelector(child, selector)) out.push(child)
          walk(child)
        }
      }
    }
    walk(this)
    return out
  }
}

function matchesSelector(el: MiniElement, selector: string): boolean {
  return selector.split(',').some((part) => {
    let s = part.trim()
    if (!s) return false
    const attrMatches: Array<{ k: string; v?: string }> = []
    s = s.replace(/\[([^\]=]+)(?:="([^"]*)")?\]/g, (_, k, v) => {
      attrMatches.push({ k: k.trim(), v })
      return ''
    })
    const idMatch = s.match(/#([a-zA-Z0-9_-]+)/)
    if (idMatch && el.id !== idMatch[1]) return false
    const classMatches = [...s.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]!)
    for (const cls of classMatches) {
      if (!el.classList.contains(cls)) return false
    }
    const tagPart = s.replace(/#[a-zA-Z0-9_-]+/g, '').replace(/\.[a-zA-Z0-9_-]+/g, '').trim()
    if (tagPart && el.tagName.toLowerCase() !== tagPart.toLowerCase()) return false
    for (const a of attrMatches) {
      const actual = el.getAttribute(a.k)
      if (actual === null) return false
      if (a.v !== undefined && actual !== a.v) return false
    }
    return true
  })
}

class MiniDocument extends MiniNode {
  body = new MiniElement('body')
  head = new MiniElement('head')
  documentElement = new MiniElement('html')

  constructor() {
    super(9, '#document')
    this.documentElement.appendChild(this.head)
    this.documentElement.appendChild(this.body)
    this.appendChild(this.documentElement)
  }

  createElement(tag: string) {
    return new MiniElement(tag)
  }
  createElementNS(_ns: string, tag: string) {
    return new MiniElement(tag)
  }
  createTextNode(text: string) {
    return new MiniText(text)
  }
  createComment(text: string) {
    return new MiniComment(text)
  }
  getElementById(id: string) {
    return this.documentElement.querySelector(`#${id}`)
  }
  querySelector(selector: string) {
    return this.documentElement.querySelector(selector)
  }
  querySelectorAll(selector: string) {
    return this.documentElement.querySelectorAll(selector)
  }
}

class MiniEvent {
  type: string
  bubbles: boolean
  cancelBubble = false
  defaultPrevented = false
  key?: string
  target?: unknown
  currentTarget?: unknown
  constructor(type: string, init: Record<string, unknown> = {}) {
    this.type = type
    this.bubbles = init.bubbles !== false
    Object.assign(this, init)
  }
  preventDefault() {
    this.defaultPrevented = true
  }
  stopPropagation() {
    this.cancelBubble = true
  }
}

export function installDomShim() {
  const doc = new MiniDocument()
  const win = {
    document: doc,
    location: {
      href: 'http://localhost/',
      protocol: 'http:',
      host: 'localhost',
      origin: 'http://localhost',
    },
    innerHeight: 800,
    innerWidth: 1280,
    Event: MiniEvent,
    MouseEvent: MiniEvent,
    KeyboardEvent: MiniEvent,
    InputEvent: MiniEvent,
    CustomEvent: MiniEvent,
    FocusEvent: MiniEvent,
    addEventListener: doc.addEventListener.bind(doc),
    removeEventListener: doc.removeEventListener.bind(doc),
    dispatchEvent: doc.dispatchEvent.bind(doc),
  }
  Object.assign(globalThis, {
    window: win,
    location: win.location,
    document: doc,
    Node: MiniNode,
    Element: MiniElement,
    HTMLElement: MiniElement,
    SVGElement: MiniElement,
    Text: MiniText,
    Comment: MiniComment,
    Event: MiniEvent,
    MouseEvent: MiniEvent,
    KeyboardEvent: MiniEvent,
  })
}

installDomShim()
