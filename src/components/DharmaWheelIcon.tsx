interface DharmaWheelIconProps {
  className?: string;
}

export function DharmaWheelIcon({ className = 'w-6 h-6' }: DharmaWheelIconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="11.5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="8.2" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
      <circle cx="16" cy="16" r="2.7" stroke="currentColor" strokeWidth="1.3" />
      <line x1="16" y1="1.8" x2="16" y2="13.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="16" y1="18.7" x2="16" y2="30.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="1.8" y1="16" x2="13.3" y2="16" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="18.7" y1="16" x2="30.2" y2="16" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="5.96" y1="5.96" x2="14.1" y2="14.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="17.9" y1="17.9" x2="26.04" y2="26.04" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="26.04" y1="5.96" x2="17.9" y2="14.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="14.1" y1="17.9" x2="5.96" y2="26.04" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
