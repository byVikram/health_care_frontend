// src/utils/achievementTypeMeta.tsx
// Self-contained icon/colour mapping for achievement types, used by the patient-facing Achievements cards + details modal. The tints
// are the mobile app's (Award = sand, Research / Publication = sky, Conference = peach, Certification = lilac, Recognition = mint).
// Kept independent from the doctor-profile management tab's own CATEGORIES map so neither screen risks regressing the other.
import type { ReactNode } from 'react'
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined'
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined'
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined'
import MilitaryTechOutlinedIcon from '@mui/icons-material/MilitaryTechOutlined'

export interface AchievementTypeMeta {
	icon: ReactNode
	/** The tint's ink (icon, chip text); also the accent of the details modal. */
	color: string
	/** The soft background of the card's hero and year tile. */
	bg: string
}

const ACHIEVEMENT_TYPE_META: Record<string, AchievementTypeMeta> = {
	Award: { icon: <EmojiEventsOutlinedIcon />, color: '#8A5300', bg: '#FBEFD5' },
	Research: { icon: <ScienceOutlinedIcon />, color: '#2463A8', bg: '#DDEBFA' },
	Publication: { icon: <ArticleOutlinedIcon />, color: '#2463A8', bg: '#DDEBFA' },
	Conference: { icon: <GroupsOutlinedIcon />, color: '#B4532A', bg: '#FDE8DC' },
	Certification: { icon: <WorkspacePremiumOutlinedIcon />, color: '#6A4BB5', bg: '#ECE6FA' },
	Recognition: { icon: <MilitaryTechOutlinedIcon />, color: '#2B6F71', bg: '#E3EFEF' },
}

const DEFAULT_META: AchievementTypeMeta = ACHIEVEMENT_TYPE_META.Award

export function getAchievementTypeMeta(type?: string | null): AchievementTypeMeta {
	if (!type) return DEFAULT_META
	return ACHIEVEMENT_TYPE_META[type] ?? DEFAULT_META
}
