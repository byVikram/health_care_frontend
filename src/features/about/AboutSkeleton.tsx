// src/features/about/AboutSkeleton.tsx
//
// Loading placeholder for the About us page: hero, the "care is a habit" text, the offers list, the stats strip,
// story cards, principles, banner and quotes. Shown while the page's code loads (lazy import in AppRoutes).
import { Box, Container } from '@mui/material'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../styles/deskTokens'

function Head({ eyebrow = 120, title = 360, center = false }: { eyebrow?: number; title?: number; center?: boolean }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: center ? 'center' : 'flex-start', gap: 0.5 }}>
			<AppSkeleton variant="text" width={eyebrow} height={16} />
			<AppSkeleton variant="text" width={title} height={40} sx={{ maxWidth: '100%' }} />
		</Box>
	)
}

function Banner() {
	return (
		<Box
			sx={{
				bgcolor: DESK.primarySoft,
				borderRadius: '20px',
				p: { xs: 3, md: 4 },
				display: 'flex',
				flexDirection: { xs: 'column', md: 'row' },
				alignItems: { md: 'center' },
				gap: 3,
			}}
		>
			<AppSkeleton variant="rounded" width={72} height={72} sx={{ flexShrink: 0, borderRadius: '12px' }} />
			<Box sx={{ flex: 1, width: '100%' }}>
				<AppSkeleton variant="text" width={110} height={16} />
				<AppSkeleton variant="text" width={300} height={32} sx={{ maxWidth: '100%' }} />
				<AppSkeleton variant="text" width="80%" height={20} />
			</Box>
			<AppSkeleton variant="rounded" width={150} height={48} sx={{ borderRadius: '12px', flexShrink: 0 }} />
		</Box>
	)
}

export default function AboutSkeleton() {
	return (
		<Box role="status" aria-busy="true" aria-label="Loading" sx={{ bgcolor: '#fff' }}>
			{/* Hero */}
			<Box sx={{ background: `linear-gradient(180deg, ${DESK.primarySoft} 0%, ${DESK.primaryTint} 100%)`, py: { xs: 5, md: 8 } }}>
				<Container maxWidth="lg">
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
							gap: 6,
							alignItems: 'center',
						}}
					>
						<Box>
							<AppSkeleton variant="text" width={140} height={20} sx={{ mb: 2 }} />
							<AppSkeleton variant="text" width={100} height={16} />
							<AppSkeleton variant="text" height={48} sx={{ mt: 1.5 }} />
							<AppSkeleton variant="text" height={48} />
							<AppSkeleton variant="text" width="60%" height={48} sx={{ mb: 2.5 }} />
							<AppSkeleton variant="text" height={22} sx={{ maxWidth: 520 }} />
							<AppSkeleton variant="text" height={22} sx={{ maxWidth: 520 }} />
							<AppSkeleton variant="text" width="60%" height={22} />
						</Box>
						<AppSkeleton
							variant="rounded"
							height={360}
							sx={{ borderRadius: '36px 36px 80px 36px', display: { xs: 'none', sm: 'block' } }}
						/>
					</Box>
				</Container>
			</Box>

			{/* Habit */}
			<Container maxWidth="md" sx={{ py: { xs: 5, md: 8 }, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
				<AppSkeleton variant="text" width={380} height={42} sx={{ maxWidth: '100%' }} />
				<Box sx={{ width: '100%', mt: 2 }}>
					<AppSkeleton variant="text" height={22} />
					<AppSkeleton variant="text" height={22} />
					<AppSkeleton variant="text" width="70%" height={22} sx={{ mx: 'auto' }} />
				</Box>
			</Container>

			{/* What we offer */}
			<Box sx={{ bgcolor: DESK.primaryTint, py: { xs: 5, md: 8 } }}>
				<Container maxWidth="lg">
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' }, gap: 6 }}>
						<Box>
							<Head eyebrow={110} title={260} />
							<AppSkeleton variant="text" width={240} height={20} sx={{ mt: 2 }} />
						</Box>
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 4 }}>
							{Array.from({ length: 8 }, (_, i) => (
								<Box key={i} sx={{ display: 'flex', gap: 2, py: 2.25, borderBottom: `1px solid ${DESK.line}` }}>
									<AppSkeleton variant="rounded" width={36} height={36} sx={{ flexShrink: 0, borderRadius: '12px' }} />
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<AppSkeleton variant="text" width="60%" height={24} />
										<AppSkeleton variant="text" height={18} />
										<AppSkeleton variant="text" width="70%" height={18} />
									</Box>
								</Box>
							))}
						</Box>
					</Box>
				</Container>
			</Box>

			{/* Stats */}
			<Box sx={{ bgcolor: DESK.primary, py: 4 }}>
				<Container maxWidth="lg">
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
						{[0, 1, 2].map((i) => (
							<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
								<AppSkeleton variant="rounded" width={56} height={56} sx={{ flexShrink: 0, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.18)' }} />
								<Box sx={{ flex: 1 }}>
									<AppSkeleton variant="text" width={100} height={34} sx={{ bgcolor: 'rgba(255,255,255,.18)' }} />
									<AppSkeleton variant="text" width={180} height={18} sx={{ maxWidth: '100%', bgcolor: 'rgba(255,255,255,.18)' }} />
								</Box>
							</Box>
						))}
					</Box>
				</Container>
			</Box>

			{/* Stories */}
			<Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
				<Head eyebrow={120} title={300} center />
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3, mt: 4 }}>
					{[0, 1, 2].map((i) => (
						<Box key={i} sx={{ border: `1px solid ${DESK.lineSoft}`, borderRadius: '16px', overflow: 'hidden' }}>
							<AppSkeleton variant="rectangular" height={200} />
							<Box sx={{ p: 2.5 }}>
								<AppSkeleton variant="rounded" width={80} height={20} sx={{ borderRadius: '6px' }} />
								<AppSkeleton variant="text" height={24} sx={{ mt: 1.5 }} />
								<AppSkeleton variant="text" width="70%" height={24} sx={{ mb: 1.5 }} />
								<AppSkeleton variant="text" width={120} height={18} />
							</Box>
						</Box>
					))}
				</Box>
			</Container>

			{/* Approach */}
			<Box sx={{ bgcolor: DESK.primaryTint, py: { xs: 5, md: 8 } }}>
				<Container maxWidth="lg">
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' }, gap: 6 }}>
						<Box>
							<Head eyebrow={140} title={240} />
							<AppSkeleton variant="text" height={20} sx={{ mt: 2 }} />
							<AppSkeleton variant="text" width="70%" height={20} />
						</Box>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
							{[0, 1, 2].map((i) => (
								<Box
									key={i}
									sx={{
										display: 'flex',
										gap: 2,
										alignItems: 'flex-start',
										bgcolor: '#fff',
										border: `1px solid ${DESK.lineSoft}`,
										borderRadius: '14px',
										p: 2.5,
									}}
								>
									<AppSkeleton variant="rounded" width={44} height={44} sx={{ flexShrink: 0, borderRadius: '12px' }} />
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<AppSkeleton variant="text" width={140} height={26} />
										<AppSkeleton variant="text" height={20} />
										<AppSkeleton variant="text" width="65%" height={20} />
									</Box>
								</Box>
							))}
						</Box>
					</Box>
				</Container>
			</Box>

			{/* Data security banner */}
			<Container maxWidth="lg" sx={{ pt: { xs: 5, md: 8 } }}>
				<Banner />
			</Container>

			{/* Providers */}
			<Container maxWidth="lg" sx={{ pt: { xs: 5, md: 8 } }}>
				<Box sx={{ mb: 3 }}>
					<Head eyebrow={140} title={420} />
				</Box>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
					{[0, 1].map((i) => (
						<Box key={i} sx={{ bgcolor: DESK.primaryTint, border: `1px solid ${DESK.lineSoft}`, borderRadius: '16px', p: 3 }}>
							<AppSkeleton variant="circular" width={32} height={32} />
							<Box sx={{ mt: 1, mb: 3 }}>
								<AppSkeleton variant="text" height={22} />
								<AppSkeleton variant="text" width="75%" height={22} />
							</Box>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
								<AppSkeleton variant="circular" width={40} height={40} sx={{ flexShrink: 0 }} />
								<Box>
									<AppSkeleton variant="text" width={120} height={20} />
									<AppSkeleton variant="text" width={160} height={16} />
								</Box>
							</Box>
						</Box>
					))}
				</Box>
			</Container>

			{/* Careers */}
			<Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
				<Banner />
			</Container>
		</Box>
	)
}
