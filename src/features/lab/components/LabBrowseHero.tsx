// src/features/lab/components/LabBrowseHero.tsx
//
// The header of the lab browse page: the shared BrowseHero with the lab words, the search and the four trust tiles.
import { useState } from 'react'
import BrowseHero from '../../../components/common/BrowseHero/BrowseHero'
import { DESK_ICONS } from '../../../styles/deskTokens'
import HeroSearchBox from '../../dashboard/HeroSearchBox'

const REPORT = 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h4'

const TRUST = [
	{ icon: DESK_ICONS.home, label: 'Free home collection' },
	{ icon: DESK_ICONS.shield, label: 'NABL-accredited labs' },
	{ icon: DESK_ICONS.user, label: 'Trained phlebotomists' },
	{ icon: REPORT, label: 'Reports in 24–48 hrs' },
]

interface LabBrowseHeroProps {
	search: string
	onSearch: (value: string) => void
}

export default function LabBrowseHero({ search, onSearch }: LabBrowseHeroProps) {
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
			crumb="Lab tests"
			title="Lab tests & health packages"
			subtitle="Book a test in minutes. A trained phlebotomist collects your sample at home."
			trust={TRUST}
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
					mode="lab"
					showLocation={false}
					placeholder="Search tests, packages or health concerns, e.g. thyroid, HbA1c, vitamin D"
				/>
			}
		/>
	)
}
