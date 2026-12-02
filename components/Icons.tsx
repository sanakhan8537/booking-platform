type P = { className?: string }

const props = (className: string) => ({
  className,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
})

export const PinIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M12 21s-7-5.2-7-11a7 7 0 1 1 14 0c0 5.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
)

export const SearchIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

export const ShieldCheckIcon = ({ className = 'h-6 w-6' }: P) => (
  <svg {...props(className)}>
    <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)

export const UsersIcon = ({ className = 'h-6 w-6' }: P) => (
  <svg {...props(className)}>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20a6 6 0 0 1 12 0" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M17 14a5 5 0 0 1 4 5" />
  </svg>
)

export const ClockIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)

export const StarIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <polygon points="12 2 15 9 22 9.3 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.3 9 9" />
  </svg>
)

export const PhoneIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...props(className)}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
)

export const CheckCircleIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...props(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
)

export const LogoutIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
    <path d="M16 8l4 4-4 4" />
    <path d="M20 12H9" />
  </svg>
)
export const GridIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
)

export const BuildingIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" />
    <path d="M14 9h5a1 1 0 0 1 1 1v11" />
    <path d="M3 21h18M8 8h2M8 12h2M8 16h2" />
  </svg>
)

export const CalendarIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
)

export const TagIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a2 2 0 0 1 0 2.8z" />
    <path d="M7.5 7.5h.01" />
  </svg>
)

export const BellIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </svg>
)

export const ExternalIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
)
export const MenuIcon = ({ className = 'h-6 w-6' }: P) => (
  <svg {...props(className)}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
)

export const XCircleIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 9 6 6M15 9l-6 6" />
  </svg>
)
export const UserIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
)

export const PencilIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...props(className)}>
    <path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16l-1 4z" />
    <path d="M14 7l3 3" />
  </svg>
)