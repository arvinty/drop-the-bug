export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export function rowAnchor(id: number) {
  const box = document
    .querySelector<HTMLElement>('[data-anchor="' + id + '"]')
    ?.getBoundingClientRect()
  return box ? { x: box.left + box.width / 2, y: box.bottom } : undefined
}
export function flight(layer: HTMLElement, from: number, to: number) {
  const a = rowAnchor(from),
    b = rowAnchor(to)
  if (!a || !b || reduced()) return
  const bounds = layer.getBoundingClientRect()
  const deltaX = b.x - a.x,
    deltaY = b.y - a.y
  const path = layer.parentElement?.querySelector<SVGPathElement>(
    '[data-link="' + from + '-' + to + '"]',
  )
  const length = path?.getTotalLength() ?? 0
  if (path && length > 0) {
    const signal = path.ownerSVGElement!.cloneNode(false) as SVGSVGElement
    signal.classList.add('travel-signal')
    const pulse = path.cloneNode() as SVGPathElement
    pulse.removeAttribute('data-link')
    pulse.style.strokeDasharray = length + ' ' + length
    signal.append(pulse)
    layer.append(signal)
    pulse.animate(
      [
        { strokeDashoffset: length, opacity: 0.2 },
        { strokeDashoffset: 0, opacity: 1 },
        { strokeDashoffset: 0, opacity: 0 },
      ],
      { duration: 545, easing: 'ease-out' },
    ).onfinish = () => signal.remove()
  }
  for (let i = 2; i >= 0; i--) {
    const node = document.createElement('i')
    node.className = 'traveler sprite walk'
    node.style.left = a.x - bounds.left - 35 + 'px'
    node.style.top = a.y - bounds.top - 60 + 'px'
    layer.append(node)
    const opacity = i === 0 ? 1 : 0.24 / i
    const start = path?.getPointAtLength(0)
    const waypoints = Array.from({ length: 13 }, (_, index) => {
      const offset = index / 12
      const point = path?.getPointAtLength(length * offset)
      const x = point && start ? point.x - start.x : deltaX * offset
      const y = point && start ? point.y - start.y : deltaY * offset
      return { offset, transform: 'translate(' + x + 'px,' + y + 'px)', opacity }
    })
    waypoints[12].transform = 'translate(' + deltaX + 'px,' + deltaY + 'px) scale(1.13,.87)'
    const anim = node.animate(waypoints, {
      duration: 460,
      delay: i * 35,
      easing: 'ease-in-out',
      fill: 'both',
    })
    anim.onfinish = () => node.remove()
  }
}
export function trails(layer: HTMLElement, from: number, targets: number[]) {
  if (reduced()) return
  const a = rowAnchor(from),
    base = layer.getBoundingClientRect()
  if (!a) return
  for (const id of targets) {
    const b = rowAnchor(id)
    if (!b) continue
    const dx = b.x - a.x,
      dy = b.y - a.y
    const n = document.createElement('i')
    n.className = 'trail'
    Object.assign(n.style, {
      left: a.x - base.left + 'px',
      top: a.y - base.top - 8 + 'px',
      width: Math.hypot(dx, dy) + 'px',
      rotate: Math.atan2(dy, dx) + 'rad',
    })
    layer.append(n)
    n.animate(
      [
        { transform: 'scaleX(0)', opacity: 1 },
        { offset: 0.68, transform: 'scaleX(1)', opacity: 1 },
        { transform: 'scaleX(1)', opacity: 0 },
      ],
      { duration: 440 },
    ).onfinish = () => n.remove()
  }
}
export function celebrate(layer: HTMLElement, from: number) {
  const a = rowAnchor(from),
    base = layer.getBoundingClientRect()
  if (!a || reduced()) return
  for (let i = 0; i < 52; i++) {
    const n = document.createElement('i')
    n.className = i % 9 === 0 ? 'smoke' : i % 5 === 0 ? 'burststar' : 'confetto'
    n.style.left = a.x - base.left + 'px'
    n.style.top = a.y - base.top + 'px'
    n.style.backgroundColor =
      n.className === 'confetto' ? ['#96f1bf', '#dfabff', '#ffd07f', '#ff8795'][i % 4] : ''
    layer.append(n)
    const angle = i * 2.39996,
      dx = Math.cos(angle) * (34 + (i % 12) * 12),
      dy = Math.sin(angle) * (30 + (i % 11) * 9)
    n.animate(
      [
        { transform: 'scale(.3)', opacity: 1 },
        {
          offset: 0.5,
          transform: 'translate(' + dx + 'px,' + (dy - 49) + 'px) scale(1)',
          opacity: 1,
        },
        {
          transform: 'translate(' + dx * 1.35 + 'px,' + (dy + 22) + 'px) rotate(' + i * 16 + 'deg)',
          opacity: 0,
        },
      ],
      { duration: 560 + (i % 6) * 55 },
    ).onfinish = () => n.remove()
  }
}
