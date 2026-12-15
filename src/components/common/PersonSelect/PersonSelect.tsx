// src/components/common/PersonSelect/PersonSelect.tsx
//
// A dropdown for choosing one person of the account ("Booking for"): the closed field shows the person's photo, name and a line under it
// ("You", "Father · 68"); the open list shows everyone with a tick on the chosen one, and a last row that adds a family member. It only
// reports the choice; the page decides what it means.
import { Box, Menu } from '@mui/material'
import { useState, type MouseEvent } from 'react'
import AvatarTile from '../Avatar/AvatarTile'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

export interface PersonSelectOption {
	/** The person's public id. */
	id: string
	name: string
	/** The line under the name ("You", "Father · 68"). */
	note: string
	/** A photo link; the initial shows when there is none. */
	avatar?: string
}

interface PersonSelectProps {
	label: string
	people: PersonSelectOption[]
	value: string
	onChange: (id: string) => void
	/** The last row of the list ("Add family member"); left out when not given. */
	onAdd?: () => void
	addLabel?: string
	/** The label is read by screen readers but not shown (the page has its own heading for the field). */
	hideLabel?: boolean
}

/** The tints behind the pictures, in the order of the list. */
const TINTS = [
	{ bg: DESK.primarySoft, ink: DESK.primary },
	{ bg: DESK.warningSoft, ink: DESK.warning },
	{ bg: '#FDE8DC', ink: DESK.sand },
	{ bg: DESK.lilacSoft, ink: DESK.lilac },
]

export default function PersonSelect({
	label,
	people,
	value,
	onChange,
	onAdd,
	addLabel = 'Add family member',
	hideLabel = false,
}: PersonSelectProps) {
	// the field the list hangs from, and its width at the moment it was opened (the list is as wide as the field)
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)
	const [width, setWidth] = useState(0)
	const open = !!anchor
	const close = () => setAnchor(null)
	const index = Math.max(
		0,
		people.findIndex((p) => p.id === value)
	)
	const chosen = people[index]
	const labelId = `person-select-${label.replace(/\W+/g, '-').toLowerCase()}`
	if (!chosen) return null

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
			<Box
				component="span"
				id={labelId}
				sx={
					hideLabel
						? {
								position: 'absolute',
								width: 1,
								height: 1,
								overflow: 'hidden',
								clip: 'rect(0 0 0 0)',
								whiteSpace: 'nowrap',
							}
						: { fontSize: 13, fontWeight: 800, color: DESK.muted }
				}
			>
				{label}
			</Box>
			<Box
				component="button"
				type="button"
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-labelledby={labelId}
				onClick={(event: MouseEvent<HTMLElement>) => {
					setWidth(event.currentTarget.offsetWidth)
					setAnchor(open ? null : event.currentTarget)
				}}
				sx={{
					width: '100%',
					minHeight: 60,
					boxSizing: 'border-box',
					p: '8px 14px',
					border: `1.5px solid ${open ? DESK.primary : DESK.lineStrong}`,
					borderRadius: '12px',
					bgcolor: DESK.raised,
					color: DESK.ink,
					fontFamily: 'inherit',
					textAlign: 'left',
					cursor: 'pointer',
					display: 'flex',
					alignItems: 'center',
					gap: '12px',
					'&:hover': { borderColor: DESK.primary },
				}}
			>
				<AvatarTile
					src={chosen.avatar}
					initials={chosen.name.charAt(0).toUpperCase()}
					size={40}
					radius="round"
					bg={TINTS[index % TINTS.length].bg}
					ink={TINTS[index % TINTS.length].ink}
				/>
				<Box component="span" sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
					<Box
						component="b"
						sx={{ fontSize: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
					>
						{chosen.name}
					</Box>
					<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
						{chosen.note}
					</Box>
				</Box>
				<DeskIcon d={open ? DESK_ICONS.chevronUp : DESK_ICONS.chevronDown} size={18} />
			</Box>

			<Menu
				anchorEl={anchor}
				open={open}
				onClose={close}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
				transformOrigin={{ vertical: 'top', horizontal: 'left' }}
				slotProps={{
					paper: {
						sx: {
							mt: '6px',
							width,
							p: '8px',
							borderRadius: '14px',
							border: `1px solid ${DESK.line}`,
							boxShadow: DESK.shadowMenu,
						},
					},
					list: {
						role: 'listbox',
						'aria-labelledby': labelId,
						sx: { p: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
					},
				}}
			>
				{people.map((person, i) => {
					const on = person.id === chosen.id
					const tint = TINTS[i % TINTS.length]
					return (
						<Box
							key={person.id}
							component="button"
							type="button"
							role="option"
							aria-selected={on}
							onClick={() => {
								onChange(person.id)
								close()
							}}
							sx={{
								p: '10px 12px',
								border: 0,
								borderRadius: '10px',
								bgcolor: on ? DESK.primaryTint : 'transparent',
								color: DESK.ink,
								fontFamily: 'inherit',
								textAlign: 'left',
								cursor: 'pointer',
								display: 'flex',
								alignItems: 'center',
								gap: '14px',
								'&:hover': { bgcolor: DESK.primaryTint },
							}}
						>
							<AvatarTile
								src={person.avatar}
								initials={person.name.charAt(0).toUpperCase()}
								size={44}
								radius="round"
								bg={tint.bg}
								ink={tint.ink}
							/>
							<Box
								component="span"
								sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}
							>
								<Box
									component="b"
									sx={{
										fontSize: 16,
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									}}
								>
									{person.name}
								</Box>
								<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
									{person.note}
								</Box>
							</Box>
							{on ? (
								<Box component="span" sx={{ display: 'flex', color: DESK.primary }}>
									<DeskIcon d={DESK_ICONS.check} size={18} strokeWidth={2.6} />
								</Box>
							) : null}
						</Box>
					)
				})}
				{onAdd ? (
					<Box
						component="button"
						type="button"
						onClick={() => {
							close()
							onAdd()
						}}
						sx={{
							mt: '4px',
							p: '14px 12px 8px',
							border: 0,
							borderTop: `1px solid ${DESK.lineSoft}`,
							bgcolor: 'transparent',
							color: DESK.primary,
							fontFamily: 'inherit',
							fontSize: 16,
							fontWeight: 800,
							textAlign: 'left',
							cursor: 'pointer',
							display: 'flex',
							alignItems: 'center',
							gap: '12px',
						}}
					>
						<DeskIcon d={DESK_ICONS.plus} size={18} strokeWidth={2.4} />
						{addLabel}
					</Box>
				) : null}
			</Menu>
		</Box>
	)
}
