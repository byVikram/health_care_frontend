// src/features/nursing/components/NursingBrowseHero.tsx
//
// The header of every home-care browse page (nursing, physiotherapy, rehab, home care, equipment): the shared BrowseHero with that service's words.
import { useState } from 'react'
import BrowseHero from '../../../components/common/BrowseHero/BrowseHero'
import { DESK_ICONS } from '../../../styles/deskTokens'
import HeroSearchBox from '../../dashboard/HeroSearchBox'
import { useCareService } from '../useCareService'

interface NursingBrowseHeroProps {
	search: string
	onSearch: (value: string) => void
}

export default function NursingBrowseHero({ search, onSearch }: NursingBrowseHeroProps) {
	const care = useCareService()
	// What is typed only feeds the suggestion list; the page's list changes when a suggestion is picked, on Enter / Search, or when the box is cleared.
	const [typed, setTyped] = useState(search)
	// the page changed the term itself (e.g. "Clear search & filters"): show it
	const [seen, setSeen] = useState(search)
	if (seen !== search) {
		setSeen(search)
		setTyped(search)
	}
	return (
		<BrowseHero
			crumb={care.sentence}
			title={care.title}
			subtitle={care.tagline}
			trust={care.trust.map((t) => ({ icon: DESK_ICONS[t.icon], label: t.label }))}
			search={
				<HeroSearchBox
					variant="hero"
					query={typed}
					onQueryChange={(value) => {
							setTyped(value)
							if (!value.trim()) onSearch('')
						}}
					onSubmit={() => onSearch(typed)}
					onPickItem={onSearch}
					mode="care"
					showLocation={false}
					serviceKey={care.key}
					placeholder={care.searchPlaceholder}
				/>
			}
		/>
	)
}
