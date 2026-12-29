// Loading placeholders for the ICU pages, each in the shape of what it stands in for, at every screen width.
import { Box } from '@mui/material'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../styles/deskTokens'
import { BED_TYPES } from './icuFormat'
import { Card } from './IcuParts'

const line = `1px solid ${DESK.lineSoft}`
const TWO_COLUMNS = { display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 404px' }, gap: '24px' }

function Block({ w = '100%', h = 14, r = 6 }: { w?: number | string; h?: number; r?: number | string }) {
	return (
		<AppSkeleton
			width={w}
			height={h}
			sx={{ borderRadius: typeof r === 'number' ? `${r}px` : r, maxWidth: '100%' }}
		/>
	)
}

/** A title with a smaller line under it, taking the room beside an icon or a control. */
function Lines({ title = '45%', sub = '70%', basis = 0 }: { title?: string; sub?: string; basis?: number }) {
	return (
		<Box sx={{ flex: `1 1 ${basis}px`, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
			<Block w={title} h={16} />
			<Block w={sub} h={12} />
		</Box>
	)
}

/** A card with a few lines of text: the family preview, the notes beside a page. */
function TextCard({ lines = 3 }: { lines?: number }) {
	return (
		<Card>
			<Block w="50%" h={18} />
			<Box sx={{ mt: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
				{Array.from({ length: lines }, (_, i) => (
					<Block key={i} w={i === lines - 1 ? '60%' : '100%'} h={12} />
				))}
			</Box>
		</Card>
	)
}

/** A card titled like "Free beds by type", with one row per kind of bed. */
function BedTableSkeleton({ control }: { control: number }) {
	return (
		<Card sx={{ p: 0, overflow: 'hidden' }}>
			<Box sx={{ p: '20px' }}>
				<Block w={150} h={20} />
			</Box>
			{BED_TYPES.map((type) => (
				<Box
					key={type}
					sx={{ display: 'flex', alignItems: 'center', gap: '16px', px: '20px', py: '14px', borderTop: line }}
				>
					<Lines />
					<Block w={76} h={24} r={8} />
					<Block w={control} h={36} r={10} />
				</Box>
			))}
		</Card>
	)
}

/** The page title, with the button on its right. */
function TitleSkeleton({ action }: { action?: boolean }) {
	return (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start', mb: '20px' }}>
			<Box sx={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
				<Block w={220} h={32} />
				<Block w={300} h={16} />
			</Box>
			{action && <Block w={180} h={44} r={10} />}
		</Box>
	)
}

/** The partner's "ICU beds" page. */
export function BedsPageSkeleton() {
	return (
		<>
			<TitleSkeleton action />
			<Box sx={TWO_COLUMNS}>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '24px', minWidth: 0 }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
						{[0, 1, 2].map((i) => (
							<Card key={i} sx={{ flex: '1 1 200px' }}>
								<Block w="70%" h={12} />
								<Box sx={{ my: '10px' }}>
									<Block w={90} h={34} />
								</Box>
								<Block w="80%" h={12} />
							</Card>
						))}
					</Box>
					<BedTableSkeleton control={48} />
				</Box>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<TextCard lines={5} />
					<TextCard />
				</Box>
			</Box>
		</>
	)
}

/** "Update availability". */
export function UpdatePageSkeleton() {
	return (
		<>
			<TitleSkeleton />
			<Box sx={TWO_COLUMNS}>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<BedTableSkeleton control={168} />
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '18px' }}>
						{[0, 1].map((i) => (
							<Card
								key={i}
								sx={{ flex: '1 1 300px', display: 'flex', alignItems: 'center', gap: '12px' }}
							>
								<Lines title="60%" sub="85%" />
								<Block w={i === 0 ? 150 : 46} h={40} r={10} />
							</Card>
						))}
					</Box>
				</Box>
				<Box sx={{ minWidth: 0 }}>
					<TextCard lines={5} />
				</Box>
			</Box>
		</>
	)
}

/** The hospital profile: the card and menu on the left, the chosen section on the right. */
export function ProfilePageSkeleton({ section }: { section: string | null }) {
	const documents = section === 'documents'
	return (
		<>
			<Box sx={{ mb: '18px' }}>
				<Block w={110} h={40} r={10} />
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '336px 1fr' }, gap: '24px' }}>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<Card sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
						<Block w={88} h={88} r="50%" />
						<Block w={200} h={20} />
						<Block w={150} h={12} />
						<Block w={120} h={24} r={8} />
					</Card>
					<Card sx={{ p: '10px' }}>
						{[0, 1, 2, 3, 4].map((i) => (
							<Box key={i} sx={{ display: 'flex', p: '10px 14px' }}>
								<Lines title="55%" sub="75%" />
							</Box>
						))}
					</Card>
				</Box>
				<Card sx={{ p: '24px', alignSelf: 'start' }}>
					<Box sx={{ display: 'flex', mb: '20px' }}>
						<Lines title="40%" sub="60%" />
					</Box>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
						{documents ? (
							<>
								<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
									<Box sx={{ flex: '1 1 220px' }}>
										<Block h={40} r={10} />
									</Box>
									<Box sx={{ flex: '1 1 200px' }}>
										<Block h={40} r={10} />
									</Box>
								</Box>
								{[0, 1, 2, 3, 4].map((i) => (
									<Box
										key={i}
										sx={{
											display: 'flex',
											flexWrap: 'wrap',
											alignItems: 'center',
											gap: '12px',
											p: '16px',
											border: line,
											borderRadius: '12px',
										}}
									>
										<Lines title="50%" sub="80%" basis={220} />
										<Block w={96} h={24} r={8} />
										<Block w={84} h={36} r={10} />
									</Box>
								))}
							</>
						) : (
							<>
								{[0, 1, 2, 3, 4].map((i) => (
									<Box key={i} sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
										<Block w={120} h={12} />
										<Block h={44} r={10} />
									</Box>
								))}
								<Block w={150} h={44} r={10} />
							</>
						)}
					</Box>
				</Card>
			</Box>
		</>
	)
}

/** One hospital in "Find ICU beds": side by side from tablets up, the count and buttons underneath on phones. */
export function HospitalCardSkeleton() {
	return (
		<Card sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: '18px' }}>
			<Box sx={{ flexShrink: 0 }}>
				<Block w={72} h={72} r={14} />
			</Box>
			<Box
				sx={{
					flex: { xs: '1 1 180px', sm: '1 1 0' },
					minWidth: 0,
					display: 'flex',
					flexDirection: 'column',
					gap: '10px',
				}}
			>
				<Block w="75%" h={20} />
				<Block w="90%" />
				<Block w="55%" h={24} r={8} />
				<Block w={170} h={24} r={8} />
			</Box>
			<Box
				sx={{
					display: 'flex',
					flexDirection: { xs: 'row', sm: 'column' },
					alignItems: { xs: 'center', sm: 'flex-end' },
					justifyContent: 'space-between',
					gap: '12px',
					flexShrink: 0,
					width: { xs: '100%', sm: 'auto' },
					pt: { xs: '14px', sm: 0 },
					pl: { sm: '18px' },
					borderTop: { xs: line, sm: 'none' },
					borderLeft: { sm: line },
				}}
			>
				<Block w={80} h={44} />
				<Box sx={{ display: 'flex', gap: '10px' }}>
					<Block w={84} h={40} r={10} />
					<Block w={84} h={40} r={10} />
				</Box>
			</Box>
		</Card>
	)
}

/** The map beside the list. */
export function MapCardSkeleton() {
	return (
		<Card>
			<Block w="45%" h={18} />
			<Box sx={{ mt: '14px' }}>
				<Block h={220} r={12} />
			</Box>
		</Card>
	)
}

/** Under the teal band of one hospital's page: the ambulance banner, the beds, and the location and contact cards. */
export function HospitalDetailBodySkeleton() {
	return (
		<>
			<Block h={64} r={14} />
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', lg: '1fr 424px' },
					gap: '24px',
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
					<BedTableSkeleton control={96} />
					<TextCard />
				</Box>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
					<Card>
						<Block w="40%" h={18} />
						<Box sx={{ mt: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
							<Block h={220} r={12} />
							<Block w="85%" />
							<Block w={140} h={40} r={10} />
						</Box>
					</Card>
					<TextCard />
				</Box>
			</Box>
		</>
	)
}

/** What goes in the teal band of one hospital's page. */
export function HospitalHeroSkeleton() {
	return (
		<Box
			sx={{
				mt: '16px',
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				gap: '20px',
				// pale blocks on the teal
				'& .MuiSkeleton-root': { bgcolor: '#FFFFFF26' },
			}}
		>
			<Block w={72} h={72} r={14} />
			<Box sx={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
				<Block w="60%" h={34} />
				<Block w="40%" h={18} />
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
				<Block w={100} h={44} r={10} />
				<Block w={170} h={44} r={10} />
			</Box>
		</Box>
	)
}
