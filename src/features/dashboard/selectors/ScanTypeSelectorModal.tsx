// src/features/dashboard/selectors/ScanTypeSelectorModal.tsx
//
// The pop-up behind the dashboard's Radiology tile. It is display only: there is no radiology service on the server, so a card closes the
// pop-up and says "coming soon".
import { toast } from 'react-toastify'
import allScansIcon from '../../../assets/Radiology/allscans.png'
import mriIcon from '../../../assets/Radiology/mri.png'
import ctIcon from '../../../assets/Radiology/ct-scan.png'
import xrayIcon from '../../../assets/Radiology/xray.png'
import ultrasoundIcon from '../../../assets/Radiology/ultrasound.png'
import CardGridSelectorModal, { type SelectorCardItem } from './CardGridSelectorModal'

const SCAN_CARDS = [
	{ key: 'mri', label: 'MRI Scan', icon: mriIcon },
	{ key: 'ct', label: 'CT Scan', icon: ctIcon },
	{ key: 'xray', label: 'X-Ray', icon: xrayIcon },
	{ key: 'ultrasound', label: 'Ultrasound', icon: ultrasoundIcon },
	{ key: 'all', label: 'All Scans', icon: allScansIcon },
]

interface ScanTypeSelectorModalProps {
	open: boolean
	onClose: () => void
}

export default function ScanTypeSelectorModal({ open, onClose }: ScanTypeSelectorModalProps) {
	const handleSelect = () => {
		onClose()
		toast.info('This service is coming soon.')
	}

	const cards: SelectorCardItem[] = SCAN_CARDS.map((card) => ({ ...card, onClick: handleSelect }))

	return (
		<CardGridSelectorModal open={open} onClose={onClose} title="What type of scan are you looking for?" cards={cards} />
	)
}
