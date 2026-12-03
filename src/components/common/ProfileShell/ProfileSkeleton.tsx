// src/components/common/ProfileShell/ProfileSkeleton.tsx
//
// The loading placeholders of the profile screens, built on AppSkeleton: a few card-shaped blocks for a tab that is loading its data, and
// the whole page (identity card, section list, cards) for the first load of a profile.
import { Box } from '@mui/material'
import AppSkeleton from '../Skeleton/AppSkeleton'
import { DESK } from '../../../styles/deskTokens'
import ProfileCard, { ProfileGrid } from './ProfileCard'

interface ProfileCardsSkeletonProps {
	/** How many cards. */
	cards?: number
	/** Cards side by side (a grid of two) or one under the other. */
	columns?: 1 | 2
	/** Lines inside each card. */
	rows?: number
}

/** Card-shaped placeholders for a tab while its data loads. */
export function ProfileCardsSkeleton({ cards = 2, columns = 1, rows = 3 }: ProfileCardsSkeletonProps) {
	return (
		<ProfileGrid>
			{Array.from({ length: cards }, (_, i) => (
				<ProfileCard key={i} span={columns === 2 ? 1 : 2}>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
						<AppSkeleton variant="text" width={160} height={26} />
						<AppSkeleton variant="text" width="60%" height={18} />
					</Box>
					{Array.from({ length: rows }, (_, r) => (
						<AppSkeleton key={r} height={44} />
					))}
				</ProfileCard>
			))}
		</ProfileGrid>
	)
}

/** Placeholder lines for a list that loads inside a card (devices, dates). */
export function ProfileRowsSkeleton({ rows = 3 }: { rows?: number }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
			{Array.from({ length: rows }, (_, i) => (
				<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
					<AppSkeleton variant="circular" width={40} height={40} />
					<Box sx={{ flex: 1 }}>
						<AppSkeleton variant="text" width="45%" height={20} />
						<AppSkeleton variant="text" width="30%" height={16} />
					</Box>
				</Box>
			))}
		</Box>
	)
}

/** The whole profile page: the identity card and section list on the left, cards on the right. */
export function ProfilePageSkeleton() {
	return (
		<Box sx={{ bgcolor: DESK.page, minHeight: 'calc(100vh - 64px)', py: 3, px: { xs: 2, md: 3 } }}>
			<Box sx={{ maxWidth: 1200, mx: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
				<AppSkeleton variant="text" width={220} height={20} />
				<Box
					sx={{
						display: 'flex',
						gap: '28px',
						alignItems: 'flex-start',
						flexDirection: { xs: 'column', md: 'row' },
					}}
				>
					<Box
						sx={{
							flexShrink: 0,
							width: { xs: '100%', md: 330 },
							display: 'flex',
							flexDirection: 'column',
							gap: '16px',
						}}
					>
						<AppSkeleton height={180} sx={{ borderRadius: '20px' }} />
						<Box
							sx={{
								bgcolor: DESK.raised,
								border: `1px solid ${DESK.line}`,
								borderRadius: '16px',
								p: '16px',
								display: 'flex',
								flexDirection: 'column',
								gap: '12px',
							}}
						>
							{Array.from({ length: 6 }, (_, i) => (
								<AppSkeleton key={i} height={48} />
							))}
						</Box>
					</Box>
					<Box
						sx={{
							flexGrow: 1,
							minWidth: 0,
							width: '100%',
							display: 'flex',
							flexDirection: 'column',
							gap: '18px',
						}}
					>
						<Box>
							<AppSkeleton variant="text" width={260} height={36} />
							<AppSkeleton variant="text" width={320} height={20} />
						</Box>
						<ProfileCardsSkeleton cards={2} />
					</Box>
				</Box>
			</Box>
		</Box>
	)
}
