// src/features/doctor/home/ScopePicker.tsx
//
// The "Consulting at" card in the header and its menu: every clinic and video, each clinic, video consults only. A row
// shows what it covers (the clinic's hours today, or "Online · join from your desk"), how many of today's visits it holds, and a tick on
// the chosen one. Counts come from today's appointments; the hours from GET /api/doctors/clinics.
import { useState, type MouseEvent } from 'react'
import { Box, Menu } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS, DESK_TILES } from '../../../styles/deskTokens'
import { customScrollbar } from '../../../styles/commonStyles'
import type { DoctorClinic } from '../../schedule/scheduleService'

export type HomeScope = 'all' | 'video' | (string & {})

interface Props {
	clinics: DoctorClinic[]
	scope: HomeScope
	onScope: (scope: HomeScope) => void
	/** Today's visits per scope: 'all', 'video' and each clinic's id. */
	counts: Record<string, number>
}

interface Option {
	value: HomeScope
	label: string
	sub: string
	icon: string
	tile: { bg: string; ink: string }
}

export default function ScopePicker({ clinics, scope, onScope, counts }: Props) {
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)

	const clinicTiles = [DESK_TILES.clinicAlt, DESK_TILES.clinic]
	const options: Option[] = [
		{
			value: 'all',
			label: 'All clinics & video',
			sub: `${clinics.length} ${clinics.length === 1 ? 'clinic' : 'clinics'} + video · today`,
			icon: DESK_ICONS.video,
			tile: DESK_TILES.video,
		},
		...clinics.map((c, i) => ({
			value: c.id as HomeScope,
			label: c.name,
			sub: c.timings ? `In clinic · ${c.timings}` : 'In clinic',
			icon: DESK_ICONS.pin,
			tile: clinicTiles[i % clinicTiles.length],
		})),
		{
			value: 'video',
			label: 'Video consults',
			sub: 'Online · join from your desk',
			icon: DESK_ICONS.video,
			tile: DESK_TILES.video,
		},
	]
	const current = options.find((o) => o.value === scope) ?? options[0]

	return (
		<>
				<Box
					component="button"
					type="button"
					aria-haspopup="listbox"
					aria-label={`Consulting at ${current.label}. Change clinic`}
					onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: '12px',
						width: { xs: '100%', lg: 'auto' },
						minWidth: { lg: 280 },
						maxWidth: '100%',
						p: '8px 14px 8px 8px',
						borderRadius: '14px',
						border: `1px solid ${DESK.lineStrong}`,
						bgcolor: DESK.raised,
						color: DESK.ink,
						fontFamily: 'inherit',
						textAlign: 'left',
						cursor: 'pointer',
						'&:hover': { borderColor: DESK.primary },
					}}
				>
					<Box
						component="span"
						sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: DESK.primary, color: '#fff' }}
					>
						<DeskIcon d={current.icon} size={18} />
					</Box>
					<Box component="span" sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1px' }}>
						<Box component="span" sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: DESK.muted }}>
							Consulting at
						</Box>
						<Box component="span" sx={{ fontSize: 15, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
							{current.label}
						</Box>
					</Box>
					<Box
						component="span"
						sx={{ flexShrink: 0, px: '10px', height: 26, borderRadius: '8px', display: 'flex', alignItems: 'center', bgcolor: DESK.primarySoft, color: DESK.primary, fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' }}
					>
						{counts[current.value] ?? 0} today
					</Box>
					<Box component="span" sx={{ display: 'flex', flexShrink: 0, color: DESK.muted }}>
						<DeskIcon d={DESK_ICONS.chevronDown} size={16} strokeWidth={2.4} />
					</Box>
				</Box>
			<Menu
				anchorEl={anchor}
				open={!!anchor}
				onClose={() => setAnchor(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
				slotProps={{
					paper: {
						sx: {
							mt: '6px',
							width: anchor?.offsetWidth,
							maxWidth: 'calc(100vw - 32px)',
							maxHeight: 360,
							p: '8px',
							borderRadius: '14px',
							border: `1px solid ${DESK.line}`,
							boxShadow: DESK.shadowMenu,
							...customScrollbar,
						},
					},
					list: {
						role: 'listbox',
						sx: { p: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
					},
				}}
			>
				{options.map((o) => {
					const on = o.value === scope
					const count = counts[o.value] ?? 0
					return (
						<Box
							key={o.value}
							component="button"
							type="button"
							role="option"
							aria-selected={on}
							onClick={() => {
								onScope(o.value)
								setAnchor(null)
							}}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
								p: '10px',
								border: 0,
								borderRadius: '10px',
								bgcolor: on ? DESK.primaryTint : 'transparent',
								color: DESK.ink,
								fontFamily: 'inherit',
								textAlign: 'left',
								cursor: 'pointer',
								'&:hover': { bgcolor: DESK.primaryTint },
							}}
						>
							<Box
								component="span"
								sx={{
									width: 36,
									height: 36,
									flexShrink: 0,
									borderRadius: '10px',
									bgcolor: o.tile.bg,
									color: o.tile.ink,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<DeskIcon d={o.icon} size={18} />
							</Box>
							<Box sx={{ flexGrow: 1, minWidth: 0 }}>
								<Box sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>{o.label}</Box>
								<Box sx={{ fontSize: 12, color: DESK.muted, whiteSpace: 'normal' }}>{o.sub}</Box>
							</Box>
							<Box
								component="span"
								sx={{
									minWidth: 24,
									px: '8px',
									height: 22,
									borderRadius: '9999px',
									bgcolor: DESK.primarySoft,
									color: DESK.ink,
									fontSize: 12,
									fontWeight: 800,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								{count}
							</Box>
							<Box component="span" sx={{ width: 18, display: 'flex', color: DESK.primary }}>
								{on ? <DeskIcon d={DESK_ICONS.check} size={18} strokeWidth={2.6} /> : null}
							</Box>
						</Box>
					)
				})}
			</Menu>
		</>
	)
}
