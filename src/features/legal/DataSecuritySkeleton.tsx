// src/features/legal/DataSecuritySkeleton.tsx
//
// Loading placeholder for the Data security page: hero (text + illustration), the four-step journey, the always / never
// cards and the "your controls" band. Shown while the page's code loads (lazy import in AppRoutes).
import { Box } from '@mui/material'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../styles/deskTokens'

const wrapSx = { maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 0 } } as const

function ChecklistSkeleton({ rows }: { rows: number }) {
	return (
		<Box sx={{ p: 4, borderRadius: '24px', bgcolor: DESK.page, display: 'flex', flexDirection: 'column', gap: 2 }}>
			<AppSkeleton variant="text" width={200} height={32} />
			{Array.from({ length: rows }, (_, i) => (
				<Box key={i} sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
					<AppSkeleton variant="circular" width={20} height={20} sx={{ flexShrink: 0 }} />
					<AppSkeleton variant="text" height={20} width={i % 2 ? '70%' : '90%'} />
				</Box>
			))}
		</Box>
	)
}

export default function DataSecuritySkeleton() {
	return (
		<Box role="status" aria-busy="true" aria-label="Loading" sx={{ color: DESK.ink }}>
			{/* Hero */}
			<Box sx={{ bgcolor: '#FFFFFF', borderBottom: `1px solid ${DESK.cardLine}` }}>
				<Box
					sx={{
						...wrapSx,
						pt: { xs: 3, md: '28px' },
						pb: { xs: 5, md: 8 },
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
						gap: { xs: 4, md: 8 },
						alignItems: 'center',
					}}
				>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
						<AppSkeleton variant="text" width={150} height={20} />
						<AppSkeleton variant="text" width={110} height={16} sx={{ mt: 2.5 }} />
						<AppSkeleton variant="text" height={50} />
						<AppSkeleton variant="text" width="70%" height={50} />
						<Box>
							<AppSkeleton variant="text" height={22} />
							<AppSkeleton variant="text" width="85%" height={22} />
						</Box>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mt: 1 }}>
							{[0, 1, 2].map((i) => (
								<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
									<AppSkeleton variant="circular" width={26} height={26} sx={{ flexShrink: 0 }} />
									<AppSkeleton variant="text" width={i === 1 ? '75%' : '60%'} height={22} />
								</Box>
							))}
						</Box>
					</Box>
					<AppSkeleton variant="rounded" height={360} sx={{ borderRadius: '32px', display: { xs: 'none', md: 'block' } }} />
				</Box>
			</Box>

			{/* Journey */}
			<Box sx={{ bgcolor: DESK.page }}>
				<Box sx={{ ...wrapSx, py: { xs: 5, md: 10 }, display: 'flex', flexDirection: 'column', gap: 4 }}>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, alignItems: 'center' }}>
						<AppSkeleton variant="text" width={190} height={16} />
						<AppSkeleton variant="text" width={340} height={40} sx={{ maxWidth: '100%' }} />
					</Box>
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
							rowGap: 4,
						}}
					>
						{[0, 1, 2, 3].map((i) => (
							<Box key={i} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.75, px: 2 }}>
								<AppSkeleton variant="rounded" width={72} height={72} sx={{ borderRadius: '22px' }} />
								<AppSkeleton variant="rounded" width={64} height={26} sx={{ borderRadius: '9999px' }} />
								<AppSkeleton variant="text" width={130} height={26} />
								<Box sx={{ width: '100%' }}>
									<AppSkeleton variant="text" height={18} />
									<AppSkeleton variant="text" width="70%" height={18} sx={{ mx: 'auto' }} />
								</Box>
							</Box>
						))}
					</Box>
				</Box>
			</Box>

			{/* Always / never */}
			<Box sx={{ bgcolor: '#FFFFFF' }}>
				<Box
					sx={{
						...wrapSx,
						py: { xs: 5, md: 10 },
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
						gap: 3,
					}}
				>
					<ChecklistSkeleton rows={5} />
					<ChecklistSkeleton rows={5} />
				</Box>
			</Box>

			{/* Your controls */}
			<Box sx={{ bgcolor: DESK.page }}>
				<Box sx={{ ...wrapSx, py: { xs: 4, md: 7 } }}>
					<Box
						sx={{
							px: { xs: 3, md: 5 },
							py: { xs: 3, md: 4.5 },
							borderRadius: '28px',
							bgcolor: DESK.primarySoft,
							display: 'grid',
							gridTemplateColumns: { xs: '1fr', md: '88px 1fr auto' },
							gap: { xs: 2.5, md: 3.5 },
							alignItems: 'center',
						}}
					>
						<AppSkeleton variant="rounded" width={88} height={88} sx={{ borderRadius: '26px' }} />
						<Box>
							<AppSkeleton variant="text" width={120} height={16} />
							<AppSkeleton variant="text" width={220} height={32} />
							<AppSkeleton variant="text" height={20} />
							<AppSkeleton variant="text" width="60%" height={20} />
						</Box>
						<AppSkeleton variant="rounded" width={150} height={48} sx={{ borderRadius: '12px' }} />
					</Box>
				</Box>
			</Box>
		</Box>
	)
}
