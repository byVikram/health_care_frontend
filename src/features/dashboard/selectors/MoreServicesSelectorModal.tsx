import CardGridSelectorModal, { type SelectorCardItem } from './CardGridSelectorModal'
import RadiologyIcon from '../../../assets/quick-services/radiology.svg'
import AlliedIcon from '../../../assets/quick-services/allied.png'
import TherapeuticIcon from '../../../assets/quick-services/therapeutic.png'

export type MoreServiceKey = 'radiology' | 'allied' | 'therapeutic'

interface MoreServicesSelectorModalProps {
	open: boolean
	onClose: () => void
	onSelect: (key: MoreServiceKey) => void
}

const MORE_CARDS: { key: MoreServiceKey; label: string; icon: string }[] = [
	{ key: 'allied', label: 'Allied', icon: AlliedIcon },
	{ key: 'therapeutic', label: 'Therapeutic', icon: TherapeuticIcon },
	{ key: 'radiology', label: 'Radiology', icon: RadiologyIcon },
]

export default function MoreServicesSelectorModal({ open, onClose, onSelect }: MoreServicesSelectorModalProps) {
	const cards: SelectorCardItem[] = MORE_CARDS.map((c) => ({
		...c,
		onClick: () => onSelect(c.key),
	}))

	return <CardGridSelectorModal open={open} onClose={onClose} title="More services" cards={cards} />
}
