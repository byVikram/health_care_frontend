// src/components/common/Breadcrumbs/Breadcrumbs.tsx
//
// THE breadcrumb of every page: "Home > My profile > Personal details". Grey links with a small chevron between them, the current page
// last in bold dark ink. A crumb is a link (`to`), a button (`onClick`) or plain text. "Home" is added in front unless `home={false}`
// (or replace where it goes with `onHome`). Use this on every page; do not write another trail.
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import DeskIcon from '../Icon/DeskIcon'

export interface Crumb {
	label: string
	/** A route to go to. */
	to?: string
	/** A click handler instead of a route. */
	onClick?: () => void
}

interface BreadcrumbsProps {
	/** The trail after "Home"; the last one is the current page. */
	items: Crumb[]
	/** Prepend "Home" (default true). */
	home?: boolean
	/** What "Home" does when it should not be a plain link to the start page. */
	onHome?: () => void
}

const crumbSx = {
	p: 0,
	border: 0,
	bgcolor: 'transparent',
	font: 'inherit',
	color: DESK.muted,
	textDecoration: 'none',
	cursor: 'pointer',
	'&:hover': { color: DESK.primary, textDecoration: 'underline' },
} as const

export default function Breadcrumbs({ items, home = true, onHome }: BreadcrumbsProps) {
	const all: Crumb[] = home
		? [{ label: 'Home', to: onHome ? undefined : ROUTES.ROOT, onClick: onHome }, ...items]
		: items
	return (
		<Box
			component="nav"
			aria-label="Breadcrumb"
			sx={{
				display: 'flex',
				alignItems: 'center',
				flexWrap: 'wrap',
				gap: '6px',
				fontSize: 13,
				color: DESK.muted,
			}}
		>
			{all.map((crumb, i) => {
				const last = i === all.length - 1
				return (
					<Box
						key={`${crumb.label}-${i}`}
						component="span"
						sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
					>
						{i > 0 ? <DeskIcon d={DESK_ICONS.chevronRight} size={14} /> : null}
						{last ? (
							<Box component="b" aria-current="page" sx={{ color: DESK.ink, fontWeight: 800 }}>
								{crumb.label}
							</Box>
						) : crumb.to ? (
							<Box component={Link} to={crumb.to} sx={crumbSx}>
								{crumb.label}
							</Box>
						) : crumb.onClick ? (
							<Box component="button" type="button" onClick={crumb.onClick} sx={crumbSx}>
								{crumb.label}
							</Box>
						) : (
							<span>{crumb.label}</span>
						)}
					</Box>
				)
			})}
		</Box>
	)
}
