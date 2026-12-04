// A 24x24 stroke icon from a path string (the web counterpart of the mobile AppPathIcon).

type PathIconProps = { d: string; size?: number; strokeWidth?: number; color?: string }

export default function PathIcon({ d, size = 20, strokeWidth = 2, color = 'currentColor' }: PathIconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke={color}
			strokeWidth={strokeWidth}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			style={{ flexShrink: 0, display: 'block' }}
		>
			<path d={d} />
		</svg>
	)
}
