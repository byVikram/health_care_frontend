// src/features/admin/moderation/ReviewsPage.tsx
//
// Ratings patients left for doctors and home-care providers: the figures, the list and one review in a side panel.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import { DESK } from '../../../styles/deskTokens'
import DetailDrawer, { Facts } from '../shared/DetailDrawer'
import PeopleList from '../shared/people/PeopleList'
import { dayText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { getReviewStats, listReviews, setReviewStatus } from './moderationService'
import type { ReviewItem, ReviewStats, ReviewStatus } from './types'

const KINDS = { doctor: 'Doctor', home_care: 'Home care' }

const STATUS: Record<ReviewStatus, { label: string; bg: string; fg: string }> = {
	pending: { label: 'Pending', bg: DESK.warningSoft, fg: DESK.warning },
	approved: { label: 'Published', bg: DESK.successSoft, fg: DESK.success },
	hidden: { label: 'Hidden', bg: DESK.chip, fg: DESK.muted },
	deleted: { label: 'Removed', bg: DESK.dangerSoft, fg: DESK.danger },
}

const fetchPage = ({ page, pageSize, q, filters }: AdminListQuery) =>
	listReviews({
		page,
		page_size: pageSize,
		q,
		type: filters.type,
		status: filters.status,
		rating: filters.rating,
		sort: filters.sort === 'rating' ? 'rating' : 'date',
		order: filters.order ?? 'desc',
	})

const stars = (rating: number) => (
	<Box component="span" aria-label={`${rating} out of 5`} sx={{ whiteSpace: 'nowrap', color: DESK.warning }}>
		{'★'.repeat(rating)}
		<Box component="span" sx={{ color: DESK.lineStrong }}>
			{'★'.repeat(5 - rating)}
		</Box>
	</Box>
)

export default function ReviewsPage() {
	const list = useAdminList<ReviewItem>(fetchPage)
	const [stats, setStats] = useState<ReviewStats | null>(null)
	const [open, setOpen] = useState<ReviewItem | null>(null)
	const [busy, setBusy] = useState(false)
	const [version, setVersion] = useState(0)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await getReviewStats()
				if (!stale) setStats(result)
			} catch {
				// the request layer has already said why; the list still works
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [version])

	const move = async (review: ReviewItem, status: ReviewStatus) => {
		setBusy(true)
		try {
			const res = await setReviewStatus(review.type, review.id, status)
			toast.success(res.message)
			setOpen(null)
			list.reload()
			setVersion((v) => v + 1)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const columns: DataColumn<ReviewItem>[] = [
		{ key: 'patient', header: 'Patient', render: (row) => <b>{row.patient_name ?? '—'}</b> },
		{
			key: 'provider',
			header: 'For',
			render: (row) => (
				<Box>
					<Box sx={{ fontWeight: 700 }}>{row.provider_name ?? '—'}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>
						{[KINDS[row.type], row.context].filter(Boolean).join(' · ')}
					</Box>
				</Box>
			),
		},
		{ key: 'rating', header: 'Rating', sortKey: 'rating', render: (row) => stars(row.rating) },
		{
			key: 'comment',
			header: 'Comment',
			render: (row) => (
				<Box
					sx={{
						maxWidth: 360,
						display: '-webkit-box',
						WebkitLineClamp: 2,
						WebkitBoxOrient: 'vertical',
						overflow: 'hidden',
						color: row.comment ? DESK.ink : DESK.faint,
					}}
				>
					{row.comment || 'No comment'}
				</Box>
			),
		},
		{ key: 'date', header: 'Date', sortKey: 'date', render: (row) => dayText(row.created_at) },
		{ key: 'status', header: 'Status', render: (row) => <StatusPill {...STATUS[row.status]} size="md" /> },
	]

	const action = (label: string, status: ReviewStatus, colour: string) => (
		<Box
			component="button"
			type="button"
			disabled={busy}
			onClick={() => open && void move(open, status)}
			sx={{ ...BUTTON, height: 40, px: '16px', fontSize: 14, fontWeight: 700, color: colour, flex: 1 }}
		>
			{label}
		</Box>
	)

	return (
		<>
			<PeopleList
				title="Review management"
				subtitle="What patients said about doctors and home-care providers. Only published reviews are shown to patients."
				tiles={
					<>
						<StatTile label="Reviews" value={stats?.total ?? '—'} />
						<StatTile label="Average rating" value={stats?.average ?? '—'} note="Of published reviews" />
						<StatTile
							label="Waiting for a decision"
							value={stats?.pending ?? '—'}
							noteColor={stats?.pending ? DESK.warning : undefined}
							selected={list.filter('status') === 'pending'}
							onClick={() =>
								list.setFilter('status', list.filter('status') === 'pending' ? '' : 'pending')
							}
						/>
						<StatTile
							label="Hidden"
							value={stats?.hidden ?? '—'}
							selected={list.filter('status') === 'hidden'}
							onClick={() => list.setFilter('status', list.filter('status') === 'hidden' ? '' : 'hidden')}
						/>
					</>
				}
				list={list}
				rowKey={(row) => `${row.type}-${row.id}`}
				columns={columns}
				optionalColumns={[
					{ key: 'comment', label: 'Comment' },
					{ key: 'date', label: 'Date' },
				]}
				searchPlaceholder="Patient, provider or words in the review"
				filters={[
					{
						key: 'type',
						label: 'Type',
						options: [
							{ value: '', label: 'Any type' },
							{ value: 'doctor', label: KINDS.doctor },
							{ value: 'home_care', label: KINDS.home_care },
						],
					},
					{
						key: 'status',
						label: 'Status',
						options: [
							{ value: '', label: 'Any status' },
							...(['pending', 'approved', 'hidden'] as const).map((value) => ({
								value,
								label: STATUS[value].label,
							})),
						],
					},
					{
						key: 'rating',
						label: 'Rating',
						options: [
							{ value: '', label: 'Any rating' },
							...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star` })),
						],
					},
				]}
				sortNames={{
					date: ['date, latest first', 'date, oldest first'],
					rating: ['rating, highest first', 'rating, lowest first'],
				}}
				defaultSort="date"
				emptyText="No reviews match."
				onOpen={setOpen}
			/>

			<DetailDrawer
				open={!!open}
				onClose={() => setOpen(null)}
				eyebrow={open ? `${KINDS[open.type].toUpperCase()} REVIEW` : undefined}
				title={open?.provider_name ?? ''}
				meta={open && <StatusPill {...STATUS[open.status]} size="md" />}
				footer={
					open && (
						<>
							{open.status !== 'approved' && action('Publish', 'approved', DESK.success)}
							{open.status !== 'hidden' && action('Hide', 'hidden', DESK.ink)}
							{action('Remove', 'deleted', DESK.danger)}
						</>
					)
				}
			>
				{open && (
					<>
						<Facts
							items={[
								{ label: 'Patient', value: open.patient_name ?? '—' },
								{ label: 'Rating', value: stars(open.rating) },
								{ label: open.type === 'doctor' ? 'Clinic' : 'Service', value: open.context ?? '—' },
								{ label: 'Date', value: dayText(open.created_at) },
							]}
						/>
						<Box sx={{ fontSize: 14, whiteSpace: 'pre-wrap', color: open.comment ? DESK.ink : DESK.faint }}>
							{open.comment || 'No comment'}
						</Box>
					</>
				)}
			</DetailDrawer>
		</>
	)
}
