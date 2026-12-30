import { Box } from '@mui/material'
import ServiceCard from '../../../components/common/Card/ServiceCard'
import HorizontalCardCarousel from '../../../components/common/Carousel/HorizontalCardCarousel'

import DoctorsService from '../../../assets/Services/doctors-service.png'
import VideoConsultation from '../../../assets/Services/doctor-video-consultation.png'
import Surgeries from '../../../assets/Services/serguries.png'
import NursingCare from '../../../assets/care-at-home/nursing-care.webp'
import Physiotherapy from '../../../assets/care-at-home/physiotherapy.webp'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../../constants/routes'
import { carePath } from '../../nursing/careServices'

interface ServicesType {
	id: number
	image: string
	title: string
	description: string
	bgColor: string
}

export default function ServicesSection() {
	const navigate = useNavigate()

	const handleServiceClick = (service: ServicesType) => {
		if (service.id === 1) {
			navigate(`${ROUTES.DOCTORS.SEARCH}?nearby=true`)
			return
		}

		if (service.id === 2) {
			navigate(`${ROUTES.SPECIALITIES}?consultation_type=video`)
			return
		}

		if (service.id === 5) {
			navigate(carePath('nursing-care', 'home'))
			return
		}

		if (service.id === 6) {
			navigate(carePath('physiotherapy', 'home'))
			return
		}

		navigate(ROUTES.DOCTORS.SEARCH)
	}

	const services: ServicesType[] = [
		{
			id: 1,
			image: DoctorsService,
			title: 'Find Doctors Near You',
			description: 'Confirmed appointments',
			bgColor: '#919191',
		},
		{
			id: 2,
			image: VideoConsultation,
			title: 'Instant Video Consultation',
			description: 'Connect within 60 sec',
			bgColor: '#B98C8D',
		},
		{
			id: 4,
			image: Surgeries,
			title: 'Surgeries',
			description: 'Safe and trusted surgery centers',
			bgColor: '#8CA0B9',
		},
		{
			id: 5,
			image: NursingCare,
			title: 'Nursing Care at Home',
			description: 'Trained nurses at your door',
			bgColor: '#8FB9A3',
		},
		{
			id: 6,
			image: Physiotherapy,
			title: 'Physiotherapy',
			description: 'Recover with expert therapists',
			bgColor: '#B9A88C',
		},
	]

	return (
		<HorizontalCardCarousel ariaLabel="services" gap={3} showProgressBar={false} showDots>
			{services.map((service) => (
				<Box key={service.id} sx={{ width: { xs: 260, sm: 300, md: 337 }, height: '100%' }}>
					<ServiceCard
						image={service.image}
						title={service.title}
						description={service.description}
						bgColor={service.bgColor}
						onClick={() => handleServiceClick(service)}
					/>
				</Box>
			))}
		</HorizontalCardCarousel>
	)
}
