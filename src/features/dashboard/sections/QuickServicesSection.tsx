// src/features/dashboard/QuickServicesSection.tsx
import { useState } from 'react'
import { Box, Typography, Grid } from '@mui/material'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../../constants/routes'
import ScanTypeSelectorModal from '../selectors/ScanTypeSelectorModal'
import AncillarySelectorModal from '../selectors/AncillarySelectorModal'
import AlliedSelectorModal from '../selectors/AlliedSelectorModal'
import TherapeuticSelectorModal from '../selectors/TherapeuticSelectorModal'
import MoreServicesSelectorModal, { type MoreServiceKey } from '../selectors/MoreServicesSelectorModal'
import PharmacyIcon from '../../../assets/quick-services/pharmacy.svg'
import AncilaryIcon from '../../../assets/quick-services/ancilary.svg'
import AmbulanceIcon from '../../../assets/quick-services/ambulance.svg'
import BloodBankIcon from '../../../assets/quick-services/blood-bank.svg'
import IcuIcon from '../../../assets/quick-services/icu.svg'
import EmergencyIcon from '../../../assets/quick-services/emergency.svg'
import AppointmentsIcon from '../../../assets/quick-services/appointments.svg'
import LabIcon from '../../../assets/quick-services/lab.svg'
import MoreIcon from '../../../assets/quick-services/more.svg'

const SERVICES = [
	{ id: 1, title: 'Appointments', image: AppointmentsIcon },
	{ id: 2, title: 'Lab Tests', image: LabIcon },
	{ id: 3, title: 'Pharmacy', image: PharmacyIcon },
	{ id: 4, title: 'ICU Care', image: IcuIcon },
	{ id: 5, title: 'Ambulance', image: AmbulanceIcon },
	{ id: 6, title: 'Blood Bank', image: BloodBankIcon },
	{ id: 7, title: 'Ancillary', image: AncilaryIcon },
	{ id: 8, title: 'Emergency', image: EmergencyIcon },
	{ id: 9, title: 'More', image: MoreIcon, large: true },
]

interface ServiceItem {
	id: number
	title: string
	image: string
	subtitle?: string
	large?: boolean
}

interface ServiceIconProps {
	service: ServiceItem
	onClick: (title: string) => void
}

function ServiceIcon({ service, onClick }: ServiceIconProps) {
	return (
		<Box
			onClick={() => onClick(service.title)}
			sx={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				gap: 1,
				cursor: 'pointer',
				'&:hover img': {
					transform: 'translateY(-3px)',
					filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.20))',
				},
			}}
		>
			<Box
				component="img"
				src={service.image}
				alt={service.title}
				sx={{
					width: service.large ? 64 : 50,
					height: service.large ? 64 : 50,
					objectFit: 'contain',
					transition: 'transform 0.2s ease, filter 0.2s ease',
				}}
			/>
			<Typography
				variant="body2"
				align="center"
				sx={{ fontWeight: 700, color: 'text.primary', fontSize: '15px' }}
			>
				{service.title}
			</Typography>
			{service.subtitle && (
				<Typography variant="caption" sx={{ color: 'text.secondary', mt: -0.75, fontSize: '12px' }}>
					{service.subtitle}
				</Typography>
			)}
		</Box>
	)
}

export default function QuickServicesSection() {
	const [scanPickerOpen, setScanPickerOpen] = useState(false)
	const [ancillaryPickerOpen, setAncillaryPickerOpen] = useState(false)
	const [alliedPickerOpen, setAlliedPickerOpen] = useState(false)
	const [therapeuticPickerOpen, setTherapeuticPickerOpen] = useState(false)
	const [morePickerOpen, setMorePickerOpen] = useState(false)

	const navigate = useNavigate()

	const handleMoreSelect = (key: MoreServiceKey) => {
		setMorePickerOpen(false)
		if (key === 'radiology') setScanPickerOpen(true)
		else if (key === 'allied') setAlliedPickerOpen(true)
		else setTherapeuticPickerOpen(true)
	}

	const handleServiceClick = (title: string) => {
		if (title === 'Appointments') {
			navigate(ROUTES.DOCTORS.SEARCH)
		} else if (title === 'Lab Tests') {
			navigate(ROUTES.LAB.HOME)
		} else if (title === 'ICU Care') {
			navigate(ROUTES.ICU.HOME)
		} else if (title === 'Ancillary') {
			setAncillaryPickerOpen(true)
		} else if (title === 'More') {
			setMorePickerOpen(true)
		} else if (title === 'Pharmacy') {
			toast.info('Medicine delivery is coming soon in your area.')
		} else if (title === 'Ambulance' || title === 'Blood Bank' || title === 'Emergency') {
			toast.info(`${title} is coming soon.`)
		}
	}

	return (
		<Box sx={{ py: 2 }}>
			{/* Heading */}
			<Typography variant="h3" align="center" sx={{ mb: 4 }}>
				Quick Services
			</Typography>

			{/* 5-per-row grid, xs:2.4 = exactly 5 columns */}
			<Grid container columnSpacing={2} rowSpacing={5} justifyContent="center">
				{SERVICES.map((service) => (
					<Grid size={{ xs: 2.4, sm: 2.4, md: 2.4 }} key={service.id}>
						<ServiceIcon service={service} onClick={handleServiceClick} />
					</Grid>
				))}
			</Grid>

			{/* Modals */}
			<MoreServicesSelectorModal
				open={morePickerOpen}
				onClose={() => setMorePickerOpen(false)}
				onSelect={handleMoreSelect}
			/>
			<ScanTypeSelectorModal open={scanPickerOpen} onClose={() => setScanPickerOpen(false)} />
			<AncillarySelectorModal open={ancillaryPickerOpen} onClose={() => setAncillaryPickerOpen(false)} />
			<AlliedSelectorModal open={alliedPickerOpen} onClose={() => setAlliedPickerOpen(false)} />
			<TherapeuticSelectorModal open={therapeuticPickerOpen} onClose={() => setTherapeuticPickerOpen(false)} />
		</Box>
	)
}
