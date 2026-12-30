// src/components/common/Card/AchievementCard.tsx
//
// One achievement on a doctor's public profile, drawn like the mobile app's card: a tinted hero (type chip, year chip, a large icon),
// then a YEAR tile beside the title, the organisation and the description. Only what the record carries is drawn: a missing
// organisation, description or date leaves its line out.
import { Box } from '@mui/material'
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined'
import { DESK } from '../../../styles/deskTokens'
import { getAchievementTypeMeta } from '../../../utils/achievementTypeMeta'

export interface AchievementCardData {
	id: string
	title: string
	achievement_type: string
	organization?: string | null
	achievement_date?: string | null
	description?: string | null
	document_s3_key?: string | null
}

interface AchievementCardProps {
	achievement: AchievementCardData
	onClick?: (achievement: AchievementCardData) => void
	width?: number
}

const yearOf = (value?: string | null): string => {
	if (!value) return ''
	const parsed = new Date(value)
	return Number.isNaN(parsed.getTime()) ? '' : String(parsed.getFullYear())
}

const BLOB = { position: 'absolute', borderRadius: '50%' } as const

export default function AchievementCard({ achievement, onClick, width = 300 }: AchievementCardProps) {
	const meta = getAchievementTypeMeta(achievement.achievement_type)
	const type = (achievement.achievement_type ?? '').replace(/[_-]+/g, ' ').trim()
	const year = yearOf(achievement.achievement_date)

	return (
		<Box
			component={onClick ? 'button' : 'div'}
			type={onClick ? 'button' : undefined}
			onClick={onClick ? () => onClick(achievement) : undefined}
			sx={{
				width,
				maxWidth: '100%',
				flexShrink: 0,
				p: 0,
				textAlign: 'left',
				fontFamily: 'inherit',
				color: DESK.ink,
				bgcolor: DESK.raised,
				border: `1px solid ${DESK.line}`,
				borderRadius: '16px',
				overflow: 'hidden',
				cursor: onClick ? 'pointer' : 'default',
				transition: 'box-shadow .2s ease, transform .2s ease',
				'&:hover': onClick ? { boxShadow: '0 6px 18px rgba(0,0,0,.12)', transform: 'translateY(-2px)' } : undefined,
			}}
		>
			<Box
				sx={{
					position: 'relative',
					height: 112,
					bgcolor: meta.bg,
					color: meta.color,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					overflow: 'hidden',
					'& svg': { fontSize: 44 },
				}}
			>
				<Box sx={{ ...BLOB, left: -30, bottom: -50, width: 110, height: 110, bgcolor: '#FFFFFF99' }} />
				<Box sx={{ ...BLOB, right: -40, bottom: -70, width: 170, height: 170, bgcolor: '#FFFFFF80' }} />
				{type && (
					<Box
						component="span"
						sx={{
							position: 'absolute',
							left: 12,
							top: 12,
							maxWidth: '60%',
							px: '10px',
							height: 24,
							borderRadius: '12px',
							bgcolor: DESK.raised,
							color: meta.color,
							display: 'flex',
							alignItems: 'center',
							fontSize: 11,
							fontWeight: 800,
							letterSpacing: '0.04em',
							textTransform: 'uppercase',
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						{type}
					</Box>
				)}
				{year && (
					<Box
						component="span"
						sx={{
							position: 'absolute',
							right: 12,
							top: 12,
							px: '10px',
							height: 24,
							borderRadius: '8px',
							bgcolor: DESK.ink,
							color: DESK.raised,
							display: 'flex',
							alignItems: 'center',
							fontSize: 12,
							fontWeight: 800,
						}}
					>
						{year}
					</Box>
				)}
				<Box sx={{ position: 'relative', display: 'flex' }}>{meta.icon}</Box>
			</Box>

			<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px', p: '14px' }}>
				{year && (
					<Box
						sx={{
							width: 58,
							height: 58,
							flexShrink: 0,
							borderRadius: '14px',
							bgcolor: meta.bg,
							color: meta.color,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<Box component="span" sx={{ fontSize: 10, lineHeight: '12px', fontWeight: 800, letterSpacing: '0.05em' }}>
							YEAR
						</Box>
						<Box component="span" sx={{ fontSize: 22, lineHeight: '26px', fontWeight: 800 }}>
							{year.slice(-2)}
						</Box>
					</Box>
				)}
				<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
					<Box
						sx={{
							fontSize: 16,
							lineHeight: '21px',
							fontWeight: 800,
							overflow: 'hidden',
							display: '-webkit-box',
							WebkitLineClamp: 2,
							WebkitBoxOrient: 'vertical',
							overflowWrap: 'anywhere',
						}}
					>
						{achievement.title}
					</Box>
					{achievement.organization && (
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', color: DESK.muted }}>
							<ApartmentOutlinedIcon sx={{ fontSize: 16, flexShrink: 0 }} />
							<Box
								component="span"
								sx={{ fontSize: 13, lineHeight: '18px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
							>
								{achievement.organization}
							</Box>
						</Box>
					)}
					{achievement.description && (
						<Box
							sx={{
								fontSize: 13,
								lineHeight: '18px',
								color: DESK.muted,
								overflow: 'hidden',
								display: '-webkit-box',
								WebkitLineClamp: 1,
								WebkitBoxOrient: 'vertical',
							}}
						>
							{achievement.description}
						</Box>
					)}
				</Box>
			</Box>
		</Box>
	)
}
