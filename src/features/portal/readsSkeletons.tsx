// src/features/portal/readsSkeletons.tsx
//
// Loading placeholders for the "Health reads / Communities / Ask a doctor" pages (articles, blogs, podcasts & videos,
// communities, questions). Each one mirrors the layout of the content it stands in for, so the page does not jump when the
// data arrives. Built on AppSkeleton.
import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../styles/deskTokens'
import { cardSx } from './readsHelpers'
import { Column, ReadsPage } from './readsKit'

const busy = { role: 'status', 'aria-busy': true, 'aria-label': 'Loading' } as const

const R = '12px'

function Lines({ count, last = '70%', height = 16 }: { count: number; last?: string; height?: number }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			{Array.from({ length: count }, (_, i) => (
				<AppSkeleton key={i} variant="text" height={height} width={i === count - 1 ? last : '100%'} />
			))}
		</Box>
	)
}

// ── Articles / Blogs / Podcasts & videos: the list ──────────────────────────

function ReadCardSkeleton() {
	return (
		<Box sx={{ ...cardSx, borderRadius: '18px', overflow: 'hidden' }}>
			<AppSkeleton variant="rectangular" height={120} />
			<Box sx={{ p: '16px 18px 18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
				<AppSkeleton variant="text" width={80} height={14} />
				<AppSkeleton variant="text" height={24} />
				<Lines count={2} height={14} last="55%" />
				<AppSkeleton variant="text" width="45%" height={14} sx={{ mt: '4px' }} />
			</Box>
		</Box>
	)
}

function EditorsPickSkeleton() {
	return (
		<Box
			sx={{
				...cardSx,
				borderRadius: '22px',
				overflow: 'hidden',
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', md: '340px minmax(0, 1fr)' },
			}}
		>
			<AppSkeleton variant="rectangular" height="100%" sx={{ minHeight: 220 }} />
			<Box sx={{ p: '28px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
				<AppSkeleton variant="rounded" width={100} height={22} />
				<AppSkeleton variant="text" width={90} height={14} />
				<AppSkeleton variant="text" height={34} />
				<Lines count={3} height={16} />
				<AppSkeleton variant="text" width={140} height={16} sx={{ mt: 'auto' }} />
			</Box>
		</Box>
	)
}

/** The grid of cards on the Articles, Blogs and Podcasts & videos pages. */
export function ReadsListSkeleton({ cards = 6, pick = true }: { cards?: number; pick?: boolean }) {
	return (
		<Box {...busy} sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
			{pick && <EditorsPickSkeleton />}
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: '16px' }}>
				{Array.from({ length: cards }, (_, i) => (
					<ReadCardSkeleton key={i} />
				))}
			</Box>
		</Box>
	)
}

// ── Article / blog / podcast / video: the detail page ───────────────────────

function SideCardSkeleton({ rows = 4 }: { rows?: number }) {
	return (
		<Box sx={{ ...cardSx, p: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
			<Box>
				<AppSkeleton variant="text" width="60%" height={22} />
				<AppSkeleton variant="text" width="80%" height={14} />
			</Box>
			{Array.from({ length: rows }, (_, i) => (
				<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
					<AppSkeleton variant="rounded" width={44} height={44} sx={{ flexShrink: 0, borderRadius: R }} />
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<AppSkeleton variant="text" height={16} />
						<AppSkeleton variant="text" width="50%" height={12} />
					</Box>
				</Box>
			))}
		</Box>
	)
}

/** The whole article / blog / podcast / video page while the post loads. */
export function ReadsArticleSkeleton() {
	return (
		<ReadsPage>
			<Box sx={{ height: 64, bgcolor: DESK.raised, borderBottom: `1px solid ${DESK.cardLine}` }}>
				<Column sx={{ height: '100%', display: 'flex', alignItems: 'center', gap: '6px' }}>
					{[88, 70, 150, 120, 120].map((w, i) => (
						<AppSkeleton key={i} variant="rounded" width={w} height={36} sx={{ borderRadius: '9999px' }} />
					))}
				</Column>
			</Box>
			<Column
				{...busy}
				sx={{
					pt: '24px',
					pb: '64px',
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 340px' },
					gap: '40px',
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<AppSkeleton variant="text" width={320} height={18} sx={{ maxWidth: '100%' }} />
					<AppSkeleton variant="rounded" sx={{ height: { xs: 200, md: 300 }, borderRadius: '24px' }} />
					<AppSkeleton variant="text" width={110} height={16} />
					<AppSkeleton variant="text" height={44} />
					<AppSkeleton variant="text" width="65%" height={44} />
					<AppSkeleton variant="text" width={200} height={16} />
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '22px', mt: '8px' }}>
						<Lines count={4} />
						<Lines count={5} last="40%" />
						<Lines count={4} last="85%" />
					</Box>
				</Box>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
					<AppSkeleton variant="rounded" height={160} sx={{ borderRadius: '18px' }} />
					<SideCardSkeleton />
				</Box>
			</Column>
		</ReadsPage>
	)
}

// ── Communities ─────────────────────────────────────────────────────────────

function CommunityCardSkeleton() {
	return (
		<Box sx={{ ...cardSx, p: '20px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
			<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
				<AppSkeleton variant="rounded" width={52} height={52} sx={{ flexShrink: 0, borderRadius: '14px' }} />
				<Box sx={{ flex: 1, minWidth: 0 }}>
					<AppSkeleton variant="text" width="60%" height={24} />
					<AppSkeleton variant="text" height={16} />
					<AppSkeleton variant="text" width="75%" height={16} />
				</Box>
			</Box>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
				<AppSkeleton variant="text" width={190} height={16} />
				<AppSkeleton variant="rounded" width={84} height={36} sx={{ borderRadius: '10px' }} />
			</Box>
		</Box>
	)
}

/** The "Discover communities" block of the Communities page. */
export function CommunityListSkeleton({ cards = 6 }: { cards?: number }) {
	return (
		<Box {...busy} sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
				<AppSkeleton variant="text" width={220} height={30} />
				<Box sx={{ display: 'flex', gap: '8px' }}>
					{[44, 90, 80, 100].map((w, i) => (
						<AppSkeleton key={i} variant="rounded" width={w} height={34} sx={{ borderRadius: '9999px' }} />
					))}
				</Box>
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: '14px' }}>
				{Array.from({ length: cards }, (_, i) => (
					<CommunityCardSkeleton key={i} />
				))}
			</Box>
		</Box>
	)
}

function ReplySkeleton() {
	return (
		<Box sx={{ ...cardSx, p: '20px', borderRadius: '12px', display: 'flex', gap: '12px' }}>
			<AppSkeleton variant="circular" width={36} height={36} sx={{ flexShrink: 0 }} />
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<AppSkeleton variant="text" width={150} height={18} />
				<Lines count={2} height={15} last="60%" />
			</Box>
		</Box>
	)
}

/** A community discussion: the thread and its replies. */
export function CommunityThreadSkeleton() {
	return (
		<Box {...busy} sx={{ minHeight: '100vh', py: 5, bgcolor: '#f8fafc' }}>
			<Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 3 } }}>
				<AppSkeleton variant="rounded" width={180} height={36} sx={{ mb: 4 }} />
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(0, 1fr)' }, gap: 4 }}>
					<Box>
						<Box sx={{ ...cardSx, borderRadius: 2, p: { xs: 3, md: 5 }, mb: 5, display: 'flex', flexDirection: 'column', gap: '16px' }}>
							<AppSkeleton variant="text" height={40} />
							<AppSkeleton variant="text" width="55%" height={40} />
							<Box sx={{ display: 'flex', gap: '16px' }}>
								<AppSkeleton variant="text" width={120} height={16} />
								<AppSkeleton variant="text" width={90} height={16} />
							</Box>
							<Lines count={5} last="45%" />
						</Box>
						<AppSkeleton variant="text" width={110} height={32} sx={{ mb: 2 }} />
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
							{Array.from({ length: 3 }, (_, i) => (
								<ReplySkeleton key={i} />
							))}
						</Box>
					</Box>
					<SideCardSkeleton rows={3} />
				</Box>
			</Box>
		</Box>
	)
}

// ── Ask a doctor ────────────────────────────────────────────────────────────

function QuestionCardSkeleton() {
	return (
		<Box sx={{ ...cardSx, p: '18px 20px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
				<AppSkeleton variant="rounded" width={64} height={20} sx={{ borderRadius: '6px' }} />
				<AppSkeleton variant="text" width={200} height={14} />
			</Box>
			<AppSkeleton variant="text" height={26} />
			<Lines count={2} height={15} last="50%" />
			<AppSkeleton variant="text" width={140} height={16} />
		</Box>
	)
}

/** The list of questions on the Ask a doctor page. */
export function QuestionListSkeleton({ cards = 5 }: { cards?: number }) {
	return (
		<Box {...busy} sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
			{Array.from({ length: cards }, (_, i) => (
				<QuestionCardSkeleton key={i} />
			))}
		</Box>
	)
}

function AnswerSkeleton() {
	return (
		<Box sx={{ ...cardSx, p: '22px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
				<AppSkeleton variant="circular" width={48} height={48} />
				<Box>
					<AppSkeleton variant="text" width={170} height={20} />
					<AppSkeleton variant="text" width={120} height={14} />
				</Box>
			</Box>
			<Lines count={4} last="50%" />
		</Box>
	)
}

/** One question with its doctors' answers. */
export function QuestionDetailSkeleton() {
	const wrap = (children: ReactNode) => (
		<ReadsPage>
			<Box sx={{ height: 64, bgcolor: DESK.raised, borderBottom: `1px solid ${DESK.cardLine}` }}>
				<Column sx={{ height: '100%', display: 'flex', alignItems: 'center', gap: '6px' }}>
					{[88, 70, 150, 120, 120].map((w, i) => (
						<AppSkeleton key={i} variant="rounded" width={w} height={36} sx={{ borderRadius: '9999px' }} />
					))}
				</Column>
			</Box>
			{children}
		</ReadsPage>
	)
	return wrap(
		<Column
			{...busy}
			sx={{
				pt: '24px',
				pb: '64px',
				display: 'grid',
				gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 380px' },
				gap: '28px',
				alignItems: 'start',
			}}
		>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
				<AppSkeleton variant="text" width={280} height={18} />
				<Box sx={{ ...cardSx, p: '28px', borderRadius: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<AppSkeleton variant="rounded" width={64} height={20} sx={{ borderRadius: '6px' }} />
						<AppSkeleton variant="text" width={200} height={14} />
					</Box>
					<AppSkeleton variant="text" height={38} />
					<AppSkeleton variant="text" width="60%" height={38} />
					<Lines count={4} last="40%" height={18} />
				</Box>
				<AppSkeleton variant="text" width={140} height={28} />
				<AnswerSkeleton />
				<AnswerSkeleton />
			</Box>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
				<AppSkeleton variant="rounded" height={170} sx={{ borderRadius: '20px' }} />
				<SideCardSkeleton rows={3} />
			</Box>
		</Column>
	)
}
