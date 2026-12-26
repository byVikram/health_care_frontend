// src/components/common/ClinicSelect/ClinicSelect.tsx
//
// A dropdown for choosing a clinic: the closed field shows a clinic icon tile, the name and "address · distance"; the open list shows every
// clinic with its name and address, the distance on the right and a tick on the chosen one. It only reports the choice.
import { Box, Menu } from '@mui/material'
import { useState, type MouseEvent } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

export interface ClinicSelectOption {
	id: string
	name: string
	/** The line under the name ("Indiranagar, Bengaluru"). */
	address: string
	/** "1.2 km"; left out when unknown. */
	distance?: string
}

interface ClinicSelectProps {
	label: string
	clinics: ClinicSelectOption[]
	value: string
	onChange: (id: string) => void
}

export default function ClinicSelect({ label, clinics, value, onChange }: ClinicSelectProps) {
	// the field the list hangs from, and its width at the moment it was opened (the list is as wide as the field)
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)
	const [width, setWidth] = useState(0)
	const open = !!anchor
	const close = () => setAnchor(null)
	const chosen = clinics.find((c) => c.id === value) ?? clinics[0]
	const labelId = `clinic-select-${label.replace(/\W+/g, '-').toLowerCase()}`
	if (!chosen) return null

	const closedNote = [chosen.address, chosen.distance].filter(Boolean).join(' · ')

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
			<Box component="span" id={labelId} sx={{ fontSize: 13, fontWeight: 800, color: DESK.muted }}>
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
				<Box
					component="span"
					sx={{
						width: 40,
						height: 40,
						flexShrink: 0,
						borderRadius: '10px',
						bgcolor: DESK.primarySoft,
						color: DESK.primary,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					<DeskIcon d={DESK_ICONS.clinic} size={22} />
				</Box>
				<Box component="span" sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
					<Box
						component="b"
						sx={{ fontSize: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
					>
						{chosen.name}
					</Box>
					<Box
						component="span"
						sx={{
							fontSize: 13,
							color: DESK.muted,
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}
					>
						{closedNote}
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
				{clinics.map((clinic) => {
					const on = clinic.id === chosen.id
					return (
						<Box
							key={clinic.id}
							component="button"
							type="button"
							role="option"
							aria-selected={on}
							onClick={() => {
								onChange(clinic.id)
								close()
							}}
							sx={{
								p: '12px',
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
							<Box
								component="span"
								sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}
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
									{clinic.name}
								</Box>
								<Box
									component="span"
									sx={{
										fontSize: 14,
										color: DESK.muted,
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									}}
								>
									{clinic.address}
								</Box>
							</Box>
							{clinic.distance ? (
								<Box
									component="span"
									sx={{ flexShrink: 0, fontSize: 14, fontWeight: 800, color: DESK.muted }}
								>
									{clinic.distance}
								</Box>
							) : null}
							<Box
								component="span"
								sx={{ width: 18, flexShrink: 0, display: 'flex', color: DESK.primary }}
							>
								{on ? <DeskIcon d={DESK_ICONS.check} size={18} strokeWidth={2.6} /> : null}
							</Box>
						</Box>
					)
				})}
			</Menu>
		</Box>
	)
}
