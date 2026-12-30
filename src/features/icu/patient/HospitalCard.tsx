// One hospital in the list.
import { Box } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { ROUTES } from '../../../constants/routes'
import type { IcuHospital } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { agoLabel, hospitalTone, hospitalTypeLabel, isStale, telLink } from '../icuFormat'
import { Card, HospitalIcon, Pill } from '../IcuParts'
import { bedLine, freeFor, isOpen, type BedFilter } from './listing'
import { announceCall } from './patientShared'

export default function HospitalCard({ hospital, filter }: { hospital: IcuHospital; filter: BedFilter }) {
	const navigate = useNavigate()
	const tone = hospitalTone(hospital.hospital_type)
	const open = isOpen(hospital, filter)
	const stale = isStale(hospital.updated_minutes_ago)
	const free = freeFor(hospital, filter)

	// side by side from tablets up; on phones the count and buttons move to a row underneath
	return (
		<Card sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: '18px' }}>
			<HospitalIcon bg={tone.bg} fg={tone.fg} />
			<Box sx={{ flex: { xs: '1 1 180px', sm: '1 1 0' }, minWidth: 0 }}>
				<Box component="h3" sx={{ m: 0, fontSize: 18, fontWeight: 800 }}>
					{hospital.name}
				</Box>
				<Box sx={{ mt: '4px', fontSize: 14, color: DESK.muted }}>
					{bedLine(hospital) || 'No beds free right now'}
				</Box>
				<Box sx={{ mt: '8px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
					<Pill bg={tone.bg} fg={tone.fg}>
						{hospitalTypeLabel(hospital.hospital_type)}
					</Pill>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: 13, color: DESK.muted }}>
						<DeskIcon d={DESK_ICONS.pin} size={14} />
						{[hospital.area, hospital.distance_km != null ? `${hospital.distance_km} km` : null]
							.filter(Boolean)
							.join(' · ')}
					</Box>
				</Box>
				<Box sx={{ mt: '8px', '& > span': { whiteSpace: { xs: 'normal', sm: 'nowrap' } } }}>
					<Pill bg={stale ? DESK.warningSoft : DESK.successSoft} fg={stale ? DESK.warning : DESK.success}>
						● Updated {agoLabel(hospital.updated_minutes_ago)}
						{stale && ' · call to confirm'}
					</Pill>
				</Box>
			</Box>
			<Box
				sx={{
					display: 'flex',
					flexDirection: { xs: 'row', sm: 'column' },
					alignItems: { xs: 'center', sm: 'flex-end' },
					justifyContent: 'space-between',
					gap: '12px',
					flexShrink: 0,
					width: { xs: '100%', sm: 'auto' },
					// the line between the hospital and its free beds
					pt: { xs: '14px', sm: 0 },
					pl: { sm: '18px' },
					borderTop: { xs: `1px solid ${DESK.lineSoft}`, sm: 'none' },
					borderLeft: { sm: `1px solid ${DESK.lineSoft}` },
				}}
			>
				{open ? (
					<Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
						<Box sx={{ fontSize: 30, lineHeight: 1.1, fontWeight: 800 }}>{free}</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							{filter === 'ventilator' ? 'ventilators free' : 'ICU beds free'}
						</Box>
					</Box>
				) : (
					<Box sx={{ fontWeight: 800, color: DESK.danger }}>
						{hospital.accepting_admissions ? 'Currently full' : 'Not accepting now'}
					</Box>
				)}
				<Box sx={{ display: 'flex', gap: '10px' }}>
					<DeskButton
						label="Details"
						fullWidth={false}
						onClick={() => navigate(ROUTES.ICU.HOSPITAL.replace(':hospitalId', hospital.id))}
					/>
					<Box onClick={() => announceCall(hospital.helpdesk_number)}>
						<DeskButton
							label="Call"
							kind="primary"
							icon={DESK_ICONS.phone}
							fullWidth={false}
							href={telLink(hospital.helpdesk_number)}
						/>
					</Box>
				</Box>
			</Box>
		</Card>
	)
}
