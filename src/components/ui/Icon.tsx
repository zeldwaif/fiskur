/**
 * Small, dependency-free line-icon set. Every icon is a 24-unit grid drawn with
 * `currentColor`, so it takes its colour from the surrounding text and works in any theme.
 */
const paths = {
  map: (
    <>
      <path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  logbook: (
    <>
      <path d="M6 3.5h11.5a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6a1.5 1.5 0 0 1-1.5-1.5v-14A1.5 1.5 0 0 1 6 3.5Z" />
      <path d="M8.5 8h6.5M8.5 11.5h6.5M8.5 15h4" />
    </>
  ),
  fish: (
    <>
      <path d="M3 12c3-4.5 7-6 10.5-6 3.2 0 5.7 2.2 7.5 6-1.8 3.8-4.3 6-7.5 6C10 18 6 16.5 3 12Z" />
      <path d="M3 12 1.5 8.5M3 12l-1.5 3.5" />
      <circle cx="16.5" cy="10.8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  cloud: (
    <>
      <path d="M7.5 18.5h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7.5 18.5Z" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M9.5 17h5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3 1a7.6 7.6 0 0 0-2.6-1.5L14.2 2.5h-4l-.4 2.6a7.6 7.6 0 0 0-2.6 1.5l-2.3-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 2.6-1.5l2.3 1 2-3.4-2-1.5Z" />
    </>
  ),
  species: (
    <>
      <path d="M5 4.5h9.5L19 9v10.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z" />
      <path d="M7.5 13c1.3-1.8 2.9-2.5 4.3-2.5 1.3 0 2.4.9 3.2 2.5-.8 1.6-1.9 2.5-3.2 2.5-1.4 0-3-.7-4.3-2.5Z" />
    </>
  ),
  offline: (
    <>
      <path d="M2.5 8.5A14 14 0 0 1 8 5.6M21.5 8.5a14 14 0 0 0-8.2-3.4M5.5 12a9.5 9.5 0 0 1 3.7-2.2M18.5 12a9.5 9.5 0 0 0-2.4-1.6M9 15.5a4.5 4.5 0 0 1 5.5-.4" />
      <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
      <path d="m3.5 3.5 17 17" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M5 19.5h14" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
