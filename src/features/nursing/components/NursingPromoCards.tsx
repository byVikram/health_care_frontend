// src/features/nursing/components/NursingPromoCards.tsx
//
// The three highlight cards above the list (the design's "Need a nurse right now?", "Home after surgery?" and "Vitals check at home"). The
// catalogue has no promotions, so each card is built from what was loaded and left out when there is nothing for it: the helpline card needs
// the helpline number from the app config, the package card the best-discounted care package, the vitals card a procedure that is about vitals.
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined'
import PhoneInTalkOutlinedIcon from '@mui/icons-material/PhoneInTalkOutlined'
import VaccinesOutlinedIcon from '@mui/icons-material/VaccinesOutlined'
import DashboardCarousel from '../../../components/common/Carousel/DashboardCarousel'
import PromoCard from '../../../components/common/PromoCard/PromoCard'
import { inr, plural } from '../../booking/bookingFormat'
import type { NursingItem } from '../nursingService'
import { offLabel } from '../nursingFormat'

interface NursingPromoCardsProps {
	packages: NursingItem[]
	procedures: NursingItem[]
	cart: string[]
	helpline: string | null
	onOpen: (item: NursingItem) => void
	onToggle: (item: NursingItem) => void
}

const discount = (item: NursingItem) =>
	item.mrp != null && item.mrp > item.price && item.mrp > 0 ? Math.round((1 - item.price / item.mrp) * 100) : 0

export default function NursingPromoCards({
	packages,
	procedures,
	cart,
	helpline,
	onOpen,
	onToggle,
}: NursingPromoCardsProps) {
	const bestPackage = [...packages].sort(
		(a, b) => discount(b) - discount(a) || (b.visitsCount ?? 0) - (a.visitsCount ?? 0)
	)[0]
	const vitals = procedures.find((p) => /vital/i.test(p.name))
	const vitalsAdded = !!vitals && cart.includes(vitals.id)

	const cards = [
		helpline ? (
			<PromoCard
				key="urgent"
				feature
				tone="teal"
				eyebrow="PRIORITY · 24/7"
				badge="PRIORITY · 24/7"
				title="Need a nurse right now?"
				sub={`Emergency nurse at home, day or night · ${helpline}`}
				icon={<PhoneInTalkOutlinedIcon />}
				actions={[{ label: 'Call now', href: `tel:${helpline.replace(/[^+\d]/g, '')}` }]}
			/>
		) : null,
		bestPackage ? (
			<PromoCard
				key="package"
				tone="lilac"
				eyebrow="RECOVERY PLAN"
				title={bestPackage.name}
				sub={`${bestPackage.visitsCount ? `${plural(bestPackage.visitsCount, 'visit', 'visits')} for ` : ''}${inr(bestPackage.price)}${offLabel(bestPackage) ? ` · ${offLabel(bestPackage)}` : ''}`}
				icon={<VaccinesOutlinedIcon />}
				actions={[{ label: 'View package', onClick: () => onOpen(bestPackage) }]}
			/>
		) : null,
		vitals ? (
			<PromoCard
				key="vitals"
				tone="peach"
				eyebrow="FIRST VISIT"
				title={vitals.name}
				sub={`${inr(vitals.price)}${offLabel(vitals) ? ` · ${offLabel(vitals)}` : ''}`}
				icon={<MonitorHeartOutlinedIcon />}
				actions={[{ label: vitalsAdded ? 'Added' : 'Add to booking', onClick: () => onToggle(vitals) }]}
			/>
		) : null,
	].filter(Boolean)

	if (cards.length === 0) return null
	// the cards slide one at a time like the native Home offers banner (auto-play every 4.5 s, pill dots)
	return <DashboardCarousel slides={cards} height={168} radius={18} autoPlay ariaLabel="Offers" />
}
