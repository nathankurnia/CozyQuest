export function WelcomeDivider() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <clipPath id="welcome-wave" clipPathUnits="objectBoundingBox">
          <path d="M0 0 H.91 C1.04 .08 .85 .15 .93 .35 S1 .54 .95 .63 S1.02 .84 .97 1 H0 Z" />
        </clipPath>
        <clipPath id="welcome-wave-mobile" clipPathUnits="objectBoundingBox">
          <path d="M0 0 H1 V.91 C.74 1.09 .49 .83 .27 .94 Q.12 1 0 .92 Z" />
        </clipPath>
      </defs>
    </svg>
  )
}
