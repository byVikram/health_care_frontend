// src/features/bookings/BookingListItem.tsx
//
// One booking row of the My bookings list: the doctor's photo or a tinted category tile, the kind (small capitals in the category's
// colour), the title, "when · where", who it is for, the status chip and a chevron. The chosen row has a teal outline.
import { Box } from '@mui/material'
import AvatarTile from '../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import type { PersonOption } from '../../components/common/PersonFilter/PersonFilter'
import StatusPill from '../../components/common/StatusPill/StatusPill'
import { buildS3Url } from '../../utils/s3'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import type { BookingItem } from './bookingsTypes'
import { categoryLook, listPatient, statusTone, whenLabel } from './bookingListUtils'

interface BookingListItemProps {
	item: BookingItem
	selected: boolean
	/** The people of the account (the account holder is the one with relationship 'Self'): where the "For" avatar comes from. */
	people?: PersonOption[]
	onSelect: () => void
}

const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const

export default function BookingListItem({ item, selected, onSelect, people = [] }: BookingListItemProps) {
	const look = categoryLook(item.category)
	const who = listPatient(item)
	const person = who.publicId
		? people.find((p) => p.id === who.publicId)
		: people.find((p) => p.relationship === 'Self')
	const meta = [whenLabel(item), item.where].filter(Boolean).join(' · ')
	return (
		<Box
			component="button"
			type="button"
			onClick={onSelect}
			aria-pressed={selected}
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: '12px',
				p: '14px',
				borderRadius: '14px',
				border: `1.5px solid ${selected ? DESK.primary : DESK.line}`,
				bgcolor: DESK.raised,
				boxShadow: selected ? '0 0 0 3px #2B6F7122' : 'none',
				color: DESK.ink,
				textAlign: 'left',
				fontFamily: 'inherit',
				cursor: 'pointer',
				width: '100%',
			}}
		>
			<AvatarTile
				src={buildS3Url(item.avatar_url) || undefined}
				icon={look.icon}
				size={44}
				radius={12}
				bg={look.tile.bg}
				ink={look.tile.ink}
			/>
			<Box
				component="span"
				sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}
			>
				<Box
					component="span"
					sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.04em', color: look.tile.ink, ...ellipsis }}
				>
					{item.kind_label}
				</Box>
				<Box component="b" sx={{ fontSize: 15, lineHeight: '20px', ...ellipsis }}>
					{item.title}
				</Box>
				{meta ? (
					<Box component="span" sx={{ fontSize: 13, color: DESK.muted, ...ellipsis }}>
						{meta}
					</Box>
				) : null}
				<Box
					component="span"
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: '5px',
						fontSize: 12,
						...ellipsis,
					}}
				>
					<AvatarTile
						src={person?.avatar}
						alt={who.name}
						initials={who.name.charAt(0).toUpperCase()}
						size={18}
						radius="round"
						bg={look.tile.bg}
						ink={look.tile.ink}
					/>
					<Box component="span" sx={{ fontWeight: 600, color: DESK.muted }}>
						For
					</Box>
					<Box component="b" sx={{ color: DESK.ink, ...ellipsis }}>
						{who.relation ? `${who.name} (${who.relation})` : who.name}
					</Box>
				</Box>
			</Box>
			<StatusPill label={item.status.label} tone={statusTone(item.status)} />
			<Box component="span" sx={{ flexShrink: 0, display: 'flex', color: DESK.fainter }}>
				<DeskIcon d={DESK_ICONS.chevronRight} />
			</Box>
		</Box>
	)
}
