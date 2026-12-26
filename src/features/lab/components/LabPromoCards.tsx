// src/features/lab/components/LabPromoCards.tsx
//
// The three highlight cards above the list (full body checkup, diabetes care, vitamin check). The catalogue has no promotions, so each card
// is built from what was loaded and is left out when the catalogue has nothing for it (no invented prices or offers).
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import BloodtypeOutlinedIcon from '@mui/icons-material/BloodtypeOutlined'
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined'
import DashboardCarousel from '../../../components/common/Carousel/DashboardCarousel'
import PromoCard from '../../../components/common/PromoCard/PromoCard'
import type { LabItem } from '../labConstants'
import { inr } from '../../booking/bookingFormat'
import { offLabel } from '../labStyles'

interface LabPromoCardsProps {
	packages: LabItem[]
	tests: LabItem[]
	cart: string[]
	onOpen: (item: LabItem) => void
	/** Adds the items, or removes them when they are all in the cart already. */
	onToggleAll: (items: LabItem[]) => void
}

export default function LabPromoCards({ packages, tests, cart, onOpen, onToggleAll }: LabPromoCardsProps) {
	const biggest = [...packages].sort((a, b) => (b.tests ?? 0) - (a.tests ?? 0))[0]
	const maxOff = Math.max(
		0,
		...packages.map((p) => (p.mrp > p.price && p.mrp > 0 ? Math.round((1 - p.price / p.mrp) * 100) : 0))
	)
	const diabetes =
		packages.find((p) => p.tags.includes('diabetes') && p.id !== biggest?.id) ??
		packages.find((p) => p.tags.includes('diabetes'))
	const vitD = tests.find((t) => /vitamin\s*d/i.test(t.name))
	const b12 = tests.find((t) => /b[\s-]?12/i.test(t.name))
	const pair = vitD && b12 ? [vitD, b12] : null
	const pairAdded = !!pair && pair.every((t) => cart.includes(t.id))

	const cards = [
		biggest ? (
			<PromoCard
				key="full"
				feature
				tone="teal"
				eyebrow="LAB TESTS"
				badge={maxOff > 0 ? `UP TO ${maxOff}% OFF` : undefined}
				title={biggest.name}
				sub={`${biggest.tests ? `${biggest.tests} tests · ` : ''}from ${inr(biggest.price)}${offLabel(biggest) ? ` · ${offLabel(biggest)}` : ''}`}
				icon={<AssignmentOutlinedIcon />}
				actions={[{ label: 'Book now', onClick: () => onOpen(biggest) }]}
				price={inr(biggest.price)}
				mrp={biggest.mrp > biggest.price ? inr(biggest.mrp) : undefined}
			/>
		) : null,
		diabetes ? (
			<PromoCard
				key="diabetes"
				tone="lilac"
				eyebrow="DIABETES CARE"
				title="Know your sugar numbers"
				sub={`${diabetes.name} for ${inr(diabetes.price)}`}
				icon={<BloodtypeOutlinedIcon />}
				actions={[{ label: 'View package', onClick: () => onOpen(diabetes) }]}
			/>
		) : null,
		pair ? (
			<PromoCard
				key="vitamins"
				tone="peach"
				eyebrow="VITAMIN CHECK"
				title="Low energy? Check D & B12"
				sub={`Both tests for ${inr(pair[0].price + pair[1].price)}`}
				icon={<WbSunnyOutlinedIcon />}
				actions={[{ label: pairAdded ? 'Added' : 'Add both', onClick: () => onToggleAll(pair) }]}
			/>
		) : null,
	].filter(Boolean)

	if (cards.length === 0) return null
	// the cards slide one at a time like the native Home offers banner (auto-play every 4.5 s, pill dots)
	return <DashboardCarousel slides={cards} height={168} radius={18} autoPlay ariaLabel="Offers" />
}
