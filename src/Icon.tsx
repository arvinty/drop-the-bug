const paths = {
  cabinet: 'M5 3h14v12l2 4v2H3v-2l2-4V3Zm3 3v6h8V6H8Zm0 11h3m4 0h2',
  volume: 'M3 9h4l5-4v14l-5-4H3V9Zm12-1q5 4 0 8m3-11q8 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3V9Zm13 0 5 6m0-6-5 6',
  help: 'M9 8a3 3 0 0 1 6 0c0 3-3 2-3 5m0 3v1',
  table: 'M3 4h18v16H3zM3 9h18m-12 0v11',
  database: 'M3 6c0-5 18-5 18 0s-18 5-18 0Zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',
  play: 'm8 5 11 7-11 7z',
  target: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m5-3h6m-3-3v6',
  console: 'm4 7 5 5-5 5m8 0h8',
  share: 'M14 4h6v6m0-6L10 14M9 6H4v14h14v-5',
  drop: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14m-8 4v6m4-6v6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  soundwave: 'M3 11v2m4-5v8m5-12v16m5-12v8m4-5v2',
}
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'play' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
