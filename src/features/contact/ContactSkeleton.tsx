// src/features/contact/ContactSkeleton.tsx
//
// Loading placeholder for the Contact us page. It mirrors the page (title band, form card, info card) so nothing jumps
// when the page appears. Shown while the page's code loads (see the lazy import in routes/AppRoutes.tsx).
import { Box, Container } from '@mui/material'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../styles/deskTokens'

const card = {
	border: `1px solid ${DESK.lineStrong}`,
	borderRadius: '24px',
	boxShadow: '0 4px 20px rgba(16,24,40,0.06)',
	bgcolor: '#fff',
} as const

function Field({ label = 90 }: { label?: number }) {
	return (
		<Box>
			<AppSkeleton variant="text" width={label} height={18} sx={{ mb: 0.75 }} />
			<AppSkeleton variant="rounded" height={56} sx={{ borderRadius: '12px' }} />
		</Box>
	)
}

export default function ContactSkeleton() {
	return (
		<Box role="status" aria-busy="true" aria-label="Loading" sx={{ bgcolor: '#fff' }}>
			{/* Title band */}
			<Box
				sx={{
					background: `linear-gradient(180deg, ${DESK.primarySoft} 0%, ${DESK.primaryTint} 100%)`,
					borderBottom: `1px solid ${DESK.lineSoft}`,
					py: { xs: 3, md: 4 },
				}}
			>
				<Container maxWidth="lg">
					<AppSkeleton variant="text" width={160} height={20} sx={{ mb: 2, maxWidth: '100%' }} />
					<AppSkeleton variant="text" width={240} height={48} sx={{ maxWidth: '100%' }} />
					<AppSkeleton variant="text" width="60%" height={20} sx={{ mt: 1 }} />
					<AppSkeleton variant="text" width="40%" height={20} />
				</Container>
			</Box>

			<Container maxWidth="lg" sx={{ pt: { xs: 3, md: 4 }, pb: { xs: 4, md: 6 } }}>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', md: '2.4fr 1fr' },
						gap: 3,
						alignItems: 'start',
					}}
				>
					{/* Form */}
					<Box sx={{ ...card, p: { xs: 3, md: 6 } }}>
						<AppSkeleton variant="text" width={240} height={36} sx={{ mb: 3, maxWidth: '100%' }} />
						<AppSkeleton variant="text" width={60} height={18} sx={{ mb: 0.75 }} />
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 3 }}>
							{[90, 80, 140, 170, 70].map((w, i) => (
								<AppSkeleton key={i} variant="rounded" width={w} height={44} sx={{ borderRadius: 999 }} />
							))}
						</Box>
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
								gap: 2.5,
								mb: 2.5,
							}}
						>
							<Field label={90} />
							<Field label={110} />
							<Field label={50} />
							<Field label={50} />
						</Box>
						<AppSkeleton variant="text" width={80} height={18} sx={{ mb: 0.75 }} />
						<AppSkeleton variant="rounded" height={190} sx={{ borderRadius: '12px' }} />
						<AppSkeleton variant="text" width="70%" height={16} sx={{ mt: 1, mb: 4 }} />
						<AppSkeleton variant="rounded" width={170} height={56} sx={{ borderRadius: '12px' }} />
					</Box>

					{/* Info card */}
					<Box sx={{ ...card, px: 3, py: 1.5 }}>
						{[0, 1, 2].map((i) => (
							<Box
								key={i}
								sx={{
									display: 'flex',
									gap: 2,
									py: 2.25,
									borderTop: i ? `1px solid ${DESK.lineSoft}` : 'none',
								}}
							>
								<AppSkeleton
									variant="rounded"
									width={56}
									height={56}
									sx={{ flexShrink: 0, borderRadius: '14px' }}
								/>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<AppSkeleton variant="text" width={90} height={22} />
									<AppSkeleton variant="text" height={20} />
									<AppSkeleton variant="text" width="75%" height={16} />
								</Box>
							</Box>
						))}
					</Box>
				</Box>
			</Container>
		</Box>
	)
}
