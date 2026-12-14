const art = {
  share: (
    <>
      <path d="M12 15V2m-4 4 4-4 4 4M7 9H4v12h16V9h-3" />
    </>
  ),
  expand: <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />,
  shrink: <path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5" />,
  left: <path d="m15 5-7 7 7 7" />,
  right: <path d="m9 5 7 7-7 7" />,
  up: <path d="m5 15 7-7 7 7" />,
  close: <path d="m5 5 14 14M5 19 19 5" />,
  plus: <path d="M12 4v16M4 12h16" />,
  minus: <path d="M5 12h14" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-9v.6" />
    </>
  ),
  model: (
    <>
      <path d="m2 7 10-5 10 5v10l-10 5-10-5ZM2 7l10 5 10-5m-10 5v10" />
      <path d="M7 4.5 17 9.4v5.2M7 9.6v5.2" />
    </>
  ),
  tower: <path d="M2 21h20M5 21V5l10-3v19m0-12 4 2v10M9 7v1m0 3v1m0 3v1" />,
  bedroom: <path d="M2 19v-7l2-3h16l2 3v7M4 9V5h16v4M2 13h20M2 17h20M7 9V7.5h3V9m4 0V7.5h3V9" />,
  bath: (
    <path d="M2 12h20M4 12V6a3 3 0 0 1 5.8-1M3 12l1.5 5a3 3 0 0 0 3 2h9a3 3 0 0 0 3-2l1.5-5M7 19l-1 2m11-2 1 2M8 6l3-2" />
  ),
  area: <path d="M3 3h18v18H3zM7 17 17 7M7 13v4h4m2-10h4v4" />,
  rooms: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1" />
    </>
  ),
}
export type Glyph = keyof typeof art
export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {art[name]}
    </svg>
  )
}
export function Mark() {
  return (
    <svg
      width="45"
      height="41"
      viewBox="0 0 49 44"
      stroke="currentColor"
      strokeWidth="1.35"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 42 23 2l21 40M9 42 26.5 8.7M16 42l14-26.6M21 32h26" />
    </svg>
  )
}
