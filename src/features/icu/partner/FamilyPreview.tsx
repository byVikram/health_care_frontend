// "What families see": the partner's listing as a patient gets it, drawn from the numbers on screen (saved or being typed).
import { Box } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import type { BedType } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { agoLabel, BED_INFO, BED_TYPES, bedLevel, initialsOf, phoneLabel } from '../icuFormat'
import { Card, CardTitle, Pill } from '../IcuParts'
import { useIcuHospital } from './useIcuHospital'

interface FamilyPreviewProps {
	beds: Record<BedType, number>
	ventilators: number
	accepting: boolean
}

export default function FamilyPreview({ beds, ventilators, accepting }: FamilyPreviewProps) {
	const { hospital } = useIcuHospital()
	const total = BED_TYPES.reduce((sum, type) => sum + beds[type], 0)
	const open = accepting && total > 0

	return (
		<Card>
			<CardTitle>What families see</CardTitle>
			<Box sx={{ fontSize: 13, color: DESK.muted, mt: '4px' }}>
				Your listing in “Find ICU beds” on Karolahealth
			</Box>
			<Box sx={{ mt: '14px', p: '16px', borderRadius: '12px', border: `1px solid ${DESK.lineSoft}` }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
					<Box
						sx={{
							width: 44,
							height: 44,
							flexShrink: 0,
							borderRadius: '10px',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							fontWeight: 800,
							overflow: 'hidden',
						}}
					>
						{hospital.photo_url ? (
							<Box
								component="img"
								src={hospital.photo_url}
								alt=""
								sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
							/>
						) : (
							initialsOf(hospital.name)
						)}
					</Box>
					<Box sx={{ minWidth: 0 }}>
						<Box sx={{ fontWeight: 800, fontSize: 15 }}>{hospital.name}</Box>
						<Box sx={{ fontSize: 12.5, color: DESK.muted }}>
							{[hospital.area, `updated ${agoLabel(hospital.updated_minutes_ago)}`]
								.filter(Boolean)
								.join(' · ')}
						</Box>
					</Box>
				</Box>
				<Box sx={{ mt: '14px', display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px' }}>
					<Box sx={{ fontSize: 22, fontWeight: 800, color: open ? DESK.success : DESK.danger }}>
						{!accepting ? 'Not accepting now' : total ? `${total} ICU beds free` : 'Currently full'}
					</Box>
					<Box sx={{ fontSize: 13, color: DESK.muted }}>· {ventilators} ventilators</Box>
				</Box>
				<Box sx={{ mt: '10px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
					{BED_TYPES.filter((type) => beds[type] > 0).map((type) => {
						const level = bedLevel(beds[type])
						return (
							<Pill key={type} bg={level.bg} fg={level.fg}>
								{BED_INFO[type].name.replace(/ \(.*\)/, '')} · {beds[type]}
							</Pill>
						)
					})}
				</Box>
				<Box
					sx={{
						mt: '14px',
						py: '11px',
						borderRadius: '10px',
						bgcolor: DESK.primary,
						color: DESK.raised,
						fontWeight: 800,
						fontSize: 14,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						gap: '8px',
					}}
				>
					<DeskIcon d={DESK_ICONS.phone} size={16} /> Call ICU helpdesk
				</Box>
			</Box>
			<Box sx={{ mt: '12px', fontSize: 12.5, color: DESK.muted }}>
				{hospital.helpdesk_number
					? `Families call ${phoneLabel(hospital.helpdesk_number)} directly. There are no booking requests to accept.`
					: 'Families call your ICU helpdesk directly. There are no booking requests to accept.'}
			</Box>
		</Card>
	)
}
