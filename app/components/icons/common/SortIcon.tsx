interface IconProps {
  className?: string;
  style?: React.CSSProperties;
}

export default function SortIcon({ className, style }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={`w-4 h-4 ${className ?? ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
    >
      <path d="M3 5h11M3 10h8M3 15h5M18 5v14m-4-4 4 4 4-4" />
    </svg>
  );
}
