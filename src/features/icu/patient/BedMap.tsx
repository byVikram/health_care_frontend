// "On the map": not a street map. Each hospital is placed by its direction and distance from the middle (the patient, or
// the middle of the hospitals when their position is unknown), labelled with the free beds for the chosen filter.
import { Box } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../../constants/routes'
import type { Coords } from '../../../hooks/useCurrentLocation'
import type { IcuHospital } from '../../../services/icuService'
import { DESK } from '../../../styles/deskTokens'
import { Card, CardTitle } from '../IcuParts'
import { freeFor, isOpen, type BedFilter } from './listing'

const GRID =
	'linear-gradient(90deg, transparent 37%, #FFFFFF 37% 41%, transparent 41%), linear-gradient(transparent 47%, #FFFFFF 47% 51%, transparent 51%), repeating-linear-gradient(90deg, transparent 0 49px, #E3EAEB 49px 50px), repeating-linear-gradient(transparent 0 49px, #E3EAEB 49px 50px)'

interface BedMapProps {
	hospitals: IcuHospital[]
	filter: BedFilter
	position: Coords | null
}

export default function BedMap({ hospitals, filter, position }: BedMapProps) {
	const navigate = useNavigate()
	const located = hospitals.filter((h) => h.latitude != null && h.longitude != null)
	const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / (values.length || 1)
	const middle = position ?? {
		latitude: average(located.map((h) => h.latitude!)),
		longitude: average(located.map((h) => h.longitude!)),
	}
	// degrees of longitude get shorter away from the equator
	const squeeze = Math.cos((middle.latitude * Math.PI) / 180)
	const points = located.map((h) => ({
		hospital: h,
		x: (h.longitude! - middle.longitude) * squeeze,
		y: middle.latitude - h.latitude!,
	}))
	const reach = Math.max(0.005, ...points.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y))))

	return (
		<Card>
			<CardTitle>On the map</CardTitle>
			<Box
				sx={{
					position: 'relative',
					mt: '14px',
					aspectRatio: '1',
					borderRadius: '12px',
					border: `1px solid ${DESK.lineSoft}`,
					bgcolor: DESK.page,
					backgroundImage: GRID,
				}}
			>
				{points.map(({ hospital, x, y }) => {
					const open = isOpen(hospital, filter)
					const label = open ? String(freeFor(hospital, filter)) : 'Full'
					return (
						<Box
							key={hospital.id}
							component="button"
							type="button"
							title={hospital.name}
							aria-label={`${hospital.name}: ${open ? `${label} free` : 'none free'}`}
							onClick={() => navigate(ROUTES.ICU.HOSPITAL.replace(':hospitalId', hospital.id))}
							sx={{
								position: 'absolute',
								// 42% of the box either side of the middle keeps every marker inside
								left: `${50 + (x / reach) * 42}%`,
								top: `${50 + (y / reach) * 42}%`,
								transform: 'translate(-50%, -50%)',
								minWidth: 28,
								height: 28,
								px: '7px',
								border: 0,
								borderRadius: '999px',
								bgcolor: open ? DESK.success : DESK.danger,
								color: DESK.raised,
								font: 'inherit',
								fontSize: 12,
								fontWeight: 800,
								cursor: 'pointer',
								boxShadow: '0 4px 10px #12373E40',
							}}
						>
							{label}
						</Box>
					)
				})}
				{position && (
					<Box
						aria-label="Your location"
						sx={{
							position: 'absolute',
							left: '50%',
							top: '50%',
							transform: 'translate(-50%, -50%)',
							width: 16,
							height: 16,
							borderRadius: '50%',
							bgcolor: DESK.info,
							border: `3px solid ${DESK.raised}`,
							boxShadow: `0 0 0 6px ${DESK.info}33`,
						}}
					/>
				)}
			</Box>
			<Box sx={{ mt: '10px', fontSize: 12.5, color: DESK.muted }}>
				Numbers show free beds for your filter.{position && ' Blue dot is your location.'}
			</Box>
		</Card>
	)
}
