// src/features/legal/LegalSkeleton.tsx
//
// Loading placeholder for the Terms of use and Privacy policy pages (LegalAccordionPage): title band, "Expand all"
// button, a list of accordion rows and the help card. Shown while the page's code loads (lazy import in AppRoutes).
import { Box, Container } from '@mui/material'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../styles/deskTokens'

export default function LegalSkeleton({ rows = 8 }: { rows?: number }) {
	return (
		<Box role="status" aria-busy="true" aria-label="Loading" sx={{ bgcolor: '#fff' }}>
			<Box
				sx={{
					background: `linear-gradient(180deg, ${DESK.primarySoft} 0%, ${DESK.primaryTint} 100%)`,
					borderBottom: `1px solid ${DESK.lineSoft}`,
					py: { xs: 3, md: 4 },
				}}
			>
				<Container maxWidth="lg">
					<AppSkeleton variant="text" width={160} height={20} sx={{ mb: 2, maxWidth: '100%' }} />
					<AppSkeleton variant="text" width={260} height={48} sx={{ maxWidth: '100%' }} />
					<AppSkeleton variant="text" width={420} height={20} sx={{ mt: 1, maxWidth: '100%' }} />
				</Container>
			</Box>

			<Container maxWidth="md" sx={{ pt: { xs: 2, md: 3 }, pb: { xs: 3, md: 4 } }}>
				<Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
					<AppSkeleton variant="rounded" width={130} height={46} sx={{ borderRadius: '12px' }} />
				</Box>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
					{Array.from({ length: rows }, (_, i) => (
						<Box
							key={i}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: 2,
								px: 3,
								py: 2,
								borderRadius: '16px',
								border: `1px solid ${DESK.lineSoft}`,
								bgcolor: DESK.raised,
							}}
						>
							<AppSkeleton variant="rounded" width={38} height={38} sx={{ flexShrink: 0, borderRadius: '10px' }} />
							<Box sx={{ flex: 1, minWidth: 0 }}>
								<AppSkeleton variant="text" width="45%" height={26} />
								<AppSkeleton variant="text" width="80%" height={20} />
							</Box>
							<AppSkeleton variant="circular" width={24} height={24} sx={{ flexShrink: 0 }} />
						</Box>
					))}
				</Box>

				<Box
					sx={{
						mt: 4,
						p: 3,
						borderRadius: '16px',
						bgcolor: DESK.primarySoft,
						display: 'flex',
						flexDirection: { xs: 'column', sm: 'row' },
						alignItems: { sm: 'center' },
						justifyContent: 'space-between',
						gap: 2,
					}}
				>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<AppSkeleton variant="text" width={220} height={30} sx={{ maxWidth: '100%' }} />
						<AppSkeleton variant="text" width={300} height={20} sx={{ maxWidth: '100%' }} />
					</Box>
					<AppSkeleton variant="rounded" width={170} height={54} sx={{ borderRadius: '12px' }} />
				</Box>
			</Container>
		</Box>
	)
}
