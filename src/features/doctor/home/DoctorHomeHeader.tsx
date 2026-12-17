// src/features/doctor/home/DoctorHomeHeader.tsx
//
// The top card of Doctor Dashboard V2: greeting, the doctor's name and photo, the clinic switcher, "Thu 25 Sep · 5 of 12 patients
// seen" with the day's progress bar, and the clinic picker. The name and photo are the signed-in account's.
import type { ReactNode } from 'react'
import { Box, useMediaQuery } from '@mui/material'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import { DESK } from '../../../styles/deskTokens'
import { dateLabelOf, initialsOf } from '../../schedule/scheduleUtils'

interface Props {
	name: string
	avatarSrc?: string
	todayIso: string
	loading: boolean
	seen: number
	toGo: number
	/** The clinic picker, shown at the right of the card. */
	scopeSlot?: ReactNode
}

const greeting = () => {
	const hour = new Date().getHours()
	return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
}

/** "Dr. Ananya Rao": the title is added only when the account's name does not carry one. */
const displayName = (name: string) => (/^dr\.?\s/i.test(name.trim()) ? name.trim() : `Dr. ${name.trim()}`)

export default function DoctorHomeHeader({
	name,
	avatarSrc,
	todayIso,
	loading,
	seen,
	toGo,
	scopeSlot,
}: Props) {
	const total = seen + toGo
	const percent = total > 0 ? Math.round((seen / total) * 100) : 0
	const isPhone = useMediaQuery('(max-width:599.95px)')

	return (
		<Box
			component="section"
			sx={{
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				gap: { xs: '16px', md: '24px' },
				p: { xs: '16px', md: '22px 28px' },
				borderRadius: '24px',
				border: `1px solid ${DESK.line}`,
				background: `linear-gradient(120deg, #FFFFFF 0%, #F4FAFA 55%, ${DESK.primarySoft} 100%)`,
				boxShadow: '0 2px 10px #12373E10',
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: { xs: '14px', md: '22px' },
					flex: { xs: '1 1 100%', sm: '1 1 520px' },
					minWidth: 0,
				}}
			>
				<Box
					sx={{
						flexShrink: 0,
						p: '3px',
						borderRadius: '24px',
						border: 'none',
						bgcolor: DESK.primaryTint,
					}}
				>
					<AvatarTile
						src={avatarSrc}
						alt={name}
						initials={initialsOf(name.replace(/^dr\.?\s+/i, ''))}
						size={isPhone ? 56 : 84}
						radius={20}
					/>
				</Box>
				<Box sx={{ minWidth: 0, flexGrow: 1 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 20px' }}>
						<Box sx={{ minWidth: 0 }}>
							<Box sx={{ fontSize: 15, color: DESK.muted, fontWeight: 500 }}>{greeting()}</Box>
							<Box
								component="h1"
								sx={{
									m: 0,
									fontSize: { xs: 22, md: 30 },
									lineHeight: 1.2,
									fontWeight: 800,
									color: DESK.ink,
									overflowWrap: 'anywhere',
								}}
							>
								{displayName(name)}
							</Box>
						</Box>
					</Box>
					<Box sx={{ mt: '12px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 16px' }}>
						<Box sx={{ fontSize: 15, fontWeight: 800, color: DESK.ink, whiteSpace: 'nowrap' }}>
							{dateLabelOf(todayIso)}
							{!loading && total > 0 ? (
								<Box component="span" sx={{ color: DESK.primary }}>
									{' · '}
									{seen} of {total} patients seen
								</Box>
							) : null}
						</Box>
						{total > 0 ? (
							<Box
								role="progressbar"
								aria-valuemin={0}
								aria-valuemax={100}
								aria-valuenow={percent}
								aria-label={`${seen} of ${total} patients seen today`}
								sx={{
									flex: '1 1 160px',
									maxWidth: 420,
									height: 8,
									borderRadius: '9999px',
									bgcolor: '#D6E2E3',
									overflow: 'hidden',
								}}
							>
								<Box
									sx={{
										width: `${percent}%`,
										height: '100%',
										bgcolor: DESK.primary,
										borderRadius: '9999px',
									}}
								/>
							</Box>
						) : null}
					</Box>
				</Box>
			</Box>

			{scopeSlot ? <Box sx={{ flex: { xs: '1 1 100%', lg: '0 0 auto' } }}>{scopeSlot}</Box> : null}
		</Box>
	)
}
