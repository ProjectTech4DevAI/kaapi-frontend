interface IconProps {
  className?: string;
  style?: React.CSSProperties;
}

export default function ClockIcon({ className, style }: IconProps) {
  return (
    <svg
      className={`w-3.5 h-3.5 ${className ?? ""}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      style={style}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6l4 2m5-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </svg>
  );
}
