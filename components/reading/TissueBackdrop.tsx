export default function TissueBackdrop({
  surface,
}: {
  surface: "reading" | "figure";
}) {
  const mask = surface + "-tissue-mask";
  return (
    <div className={`tissue-backdrop ${surface}-backdrop`} aria-hidden="true">
      <svg
        className="print-mask-defs"
        width="100%"
        height="100%"
        focusable="false"
      >
        <defs>
          <radialGradient id={mask + "-edge"}>
            <stop offset="78%" stopColor="white" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask
            id={mask}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="100%"
            height="100%"
          >
            <ellipse rx="0" ry="0" fill={`url(#${mask}-edge)`} />
          </mask>
        </defs>
      </svg>
      <div className="incoming-print" style={{ maskImage: `url(#${mask})` }} />
    </div>
  );
}
