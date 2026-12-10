// src/features/nursing/components/NursingBrowseHero.tsx
//
// The header of every home-care browse page (nursing, physiotherapy, rehab, home care, equipment): the shared BrowseHero with that service's words.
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
	return (
		<BrowseHero
			crumb={care.sentence}
			title={care.title}
			subtitle={care.tagline}
			trust={care.trust.map((t) => ({ icon: DESK_ICONS[t.icon], label: t.label }))}
			search={
				<HeroSearchBox
					variant="hero"
					query={search}
					onQueryChange={onSearch}
					onSubmit={() => onSearch(search)}
					onPickItem={onSearch}
					mode="care"
					serviceKey={care.key}
					placeholder={care.searchPlaceholder}
				/>
			}
		/>
	)
}
