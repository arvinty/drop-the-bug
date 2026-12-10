import { useLayoutEffect, useRef, useState } from 'react'
import { rowAnchor } from './effects'
import type { Level, Table } from './engine'

type Link = { from: number; to: number; path: string; start: number[]; end: number[] }
const references = [
  [102, 402],
  [201, 501],
  [401, 301],
  [503, 901],
]

export function Relationships({ level, tables }: { level: Level; tables: Table[] }) {
  const svg = useRef<SVGSVGElement>(null)
  const [links, setLinks] = useState<Link[]>([])
  useLayoutEffect(() => {
    const diagram = svg.current!
    const board = diagram.parentElement!
    const route = level.turns.map(({ host }) => host).concat(level.decoy)
    const pairs = route
      .slice(1)
      .map((to, index) => [route[index], to])
      .concat(references)
    function measure() {
      const base = diagram.getBoundingClientRect()
      setLinks(
        pairs.flatMap(([from, to]) => {
          const a = rowAnchor(from)
          const b = rowAnchor(to)
          const source = board
            .querySelector('[data-row="' + from + '"]')
            ?.closest('.socket')
            ?.getBoundingClientRect()
          const dest = board
            .querySelector('[data-row="' + to + '"]')
            ?.closest('.socket')
            ?.getBoundingClientRect()
          if (!a || !b || !source || !dest) return []
          const start = [a.x - base.left, a.y - base.top]
          const end = [b.x - base.left, b.y - base.top]
          const [x, y] = start,
            [u, v] = end
          const right = source.left < dest.left
          const side = right ? 1 : -1
          let path: string
          if (Math.abs(source.left - dest.left) < Math.min(source.width, dest.width) * 0.45) {
            const rail = Math.max(source.right, dest.right) - base.left + 9
            path = `M ${x} ${y} C ${rail} ${y}, ${rail} ${y}, ${rail} ${y + (v - y) * 0.2} L ${rail} ${v - (v - y) * 0.2} C ${rail} ${v}, ${rail} ${v}, ${u} ${v}`
          } else {
            const p = (right ? source.right : source.left) - base.left
            const q = (right ? dest.left : dest.right) - base.left
            const bend = Math.max(8, Math.abs(q - p) * 0.58) * side
            path = `M ${x} ${y} H ${p} C ${p + bend} ${y}, ${q - bend} ${v}, ${q} ${v} H ${u}`
          }
          return [{ from, to, path, start, end }]
        }),
      )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    board.querySelectorAll('.socket').forEach((socket) => observer.observe(socket))
    measure()
    return () => observer.disconnect()
  }, [level, tables])
  return (
    <svg className="relationships" ref={svg} aria-hidden="true">
      {links.map(({ from, to, path, start, end }) => (
        <g key={from + '-' + to}>
          <path data-link={from + '-' + to} d={path} />
          <circle cx={start[0]} cy={start[1]} r="2" />
          <circle cx={end[0]} cy={end[1]} r="2" />
        </g>
      ))}
    </svg>
  )
}
