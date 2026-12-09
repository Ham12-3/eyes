export function IrisMark({ size = 29 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="1.2" />
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          d="M20 3 Q29 11 22.8 15.2"
          transform={"rotate(" + 20 * i + " 20 20)"}
          stroke="currentColor"
          strokeWidth="1.45"
        />
      ))}
      <circle cx="20" cy="20" r="5.1" stroke="currentColor" />
    </svg>
  );
}
export function Icon({
  name,
  size = 17,
}: {
  name:
    | "arrow"
    | "up"
    | "down"
    | "cube"
    | "drag"
    | "menu"
    | "close"
    | "chevron"
    | "return";
  size?: number;
}) {
  const paths = {
    return: "M6 4v8.5A2.5 2.5 0 0 0 8.5 15H19m-4-4 4 4-4 4",
    arrow: "M4 12h15m-6-6 6 6-6 6",
    up: "M5 18 18 5M6 5h12v12",
    down: "M12 3v16m-6-6 6 6 6-6",
    cube: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5m-9 5L3 7m9 5v10",
    drag: "M8 6C3 7 2 10 4 12m-1-3 1 4 4-1m8 6c5-1 6-4 4-6m1 3-1-4-4 1M8 9a4 4 0 1 1 8 0v6a4 4 0 0 1-8 0z",
    menu: "M3 7h18M3 16h18",
    close: "m5 5 14 14M19 5 5 19",
    chevron: "m5 9 7 7 7-7",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
