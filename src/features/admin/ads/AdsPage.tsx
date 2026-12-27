// src/features/admin/ads/AdsPage.tsx
//
// Advertisements: what is live, scheduled, drafted or over; open one to see it as patients do, publish or take it down.
import { Box, Dialog } from '@mui/material'
import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import AdBanner from '../../../components/common/AdBanner/AdBanner'
import ConfirmModal from '../../../components/common/Modal/ConfirmModal'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import PeopleList from '../shared/people/PeopleList'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { deleteAd, getAdOptions, getAdStats, listAds, publishAd } from './adsService'
import { AD_STATUS, adDay } from './adFormat'
import type { AdList, AdOptions, AdRow, AdStats } from './types'

type Asked = { kind: 'publish' | 'unpublish' | 'delete'; ad: AdRow }

const editPath = (id: string) => ROUTES.ADMIN.AD_EDIT.replace(':id', id)

export default function AdsPage() {
	const navigate = useNavigate()
	const [counts, setCounts] = useState<AdList['counts'] | null>(null)
	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		const found = await listAds({
			page,
			page_size: pageSize,
			q,
			status: filters.status,
			placement: filters.placement,
		})
		setCounts(found.counts)
		return found
	}, [])
	const list = useAdminList<AdRow>(fetchPage)
	const [stats, setStats] = useState<AdStats | null>(null)
	const [options, setOptions] = useState<AdOptions>({ placements: [], links: [] })
	const [viewing, setViewing] = useState<AdRow | null>(null)
	const [asked, setAsked] = useState<Asked | null>(null)
	const [busy, setBusy] = useState(false)
	const [version, setVersion] = useState(0)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const [figures, choices] = await Promise.all([getAdStats(), getAdOptions()])
				if (stale) return
				setStats(figures)
				setOptions(choices)
			} catch {
				// the request layer has already said why; the list still works
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [version])

	const confirm = async () => {
		if (!asked) return
		setBusy(true)
		try {
			const res =
				asked.kind === 'delete'
					? await deleteAd(asked.ad.id)
					: await publishAd(asked.ad.id, asked.kind === 'publish')
			toast.success(res.message)
			setAsked(null)
			setViewing(null)
			list.reload()
			setVersion((v) => v + 1)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const action = (label: string, run: () => void, colour: string = DESK.ink) => (
		<Box
			component="button"
			type="button"
			onClick={(event: MouseEvent) => {
				event.stopPropagation()
				run()
			}}
			sx={{ ...BUTTON, height: 30, px: '10px', fontSize: 12, fontWeight: 700, color: colour }}
		>
			{label}
		</Box>
	)

	const actions = (ad: AdRow) => (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '6px' }}>
			{action('Edit', () => navigate(editPath(ad.id)))}
			{ad.status === 'draft' && action('Publish', () => setAsked({ kind: 'publish', ad }), DESK.success)}
			{(ad.status === 'published' || ad.status === 'scheduled') &&
				action('Unpublish', () => setAsked({ kind: 'unpublish', ad }), DESK.danger)}
			{action('Delete', () => setAsked({ kind: 'delete', ad }), DESK.danger)}
		</Box>
	)

	const columns: DataColumn<AdRow>[] = [
		{
			key: 'title',
			header: 'Title',
			render: (row) => (
				<Box sx={{ maxWidth: 360 }}>
					<Box sx={{ fontWeight: 800 }}>{row.title}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted, wordBreak: 'break-all' }}>
						{row.link || 'No link yet'}
					</Box>
				</Box>
			),
		},
		{ key: 'placement', header: 'Placement', render: (row) => row.placement_label ?? '—' },
		{ key: 'start', header: 'Start date', render: (row) => adDay(row.start_date) },
		{ key: 'end', header: 'End date', render: (row) => adDay(row.end_date) },
		{ key: 'seen', header: 'Views · clicks', render: (row) => `${row.impressions} · ${row.clicks}` },
		{ key: 'status', header: 'Status', render: (row) => <StatusPill {...AD_STATUS[row.status]} size="md" /> },
		{ key: 'actions', header: '', align: 'right', render: actions },
	]

	const tab = (value: 'all' | AdRow['status'], label: string) => ({
		value,
		label: counts ? `${label} ${counts[value]}` : label,
	})
	const toggle = (status: string) => list.setFilter('status', list.filter('status') === status ? '' : status)

	return (
		<>
			<PeopleList
				title="Advertisements"
				subtitle="Banners and promotions shown to patients on the website and in the app."
				headerActions={
					<Box
						component="button"
						type="button"
						onClick={() => navigate(ROUTES.ADMIN.AD_NEW)}
						sx={{
							...BUTTON,
							height: 40,
							px: '18px',
							fontSize: 14,
							fontWeight: 800,
							bgcolor: DESK.primary,
							borderColor: DESK.primary,
							color: DESK.raised,
						}}
					>
						Add advertisement
					</Box>
				}
				tiles={
					<>
						<StatTile
							label="Live now"
							value={stats?.live ?? '—'}
							selected={list.filter('status') === 'published'}
							onClick={() => toggle('published')}
						/>
						<StatTile label="Views" value={stats?.impressions ?? '—'} note="All time" />
						<StatTile
							label="Clicks"
							value={stats?.clicks ?? '—'}
							note={stats ? `${stats.ctr}% click-through rate` : undefined}
						/>
						<StatTile
							label="Ending this month"
							value={stats?.ending_this_month ?? '—'}
							note="Extend dates to keep them live"
						/>
					</>
				}
				tabs={
					<UnderlineTabs
						accent
						ariaLabel="Status"
						value={list.filter('status') || 'all'}
						options={[
							tab('all', 'All'),
							tab('published', 'Live'),
							tab('scheduled', 'Scheduled'),
							tab('draft', 'Drafts'),
							tab('expired', 'Expired'),
						]}
						onChange={(value) => list.setFilter('status', value === 'all' ? '' : value)}
					/>
				}
				list={list}
				rowKey={(row) => row.id}
				columns={columns}
				optionalColumns={[
					{ key: 'start', label: 'Start date' },
					{ key: 'end', label: 'End date' },
					{ key: 'seen', label: 'Views · clicks' },
				]}
				searchPlaceholder="Title or link"
				filters={[
					{
						key: 'placement',
						label: 'Placement',
						options: [
							{ value: '', label: 'All placements' },
							...options.placements.map((p) => ({ value: p.key, label: p.label })),
						],
					},
				]}
				sortNames={{ order: ['live first', 'live first'] }}
				defaultSort="order"
				emptyText="No advertisements match."
				onOpen={setViewing}
			/>

			<Dialog
				open={!!viewing}
				onClose={() => setViewing(null)}
				fullWidth
				maxWidth="xs"
				slotProps={{ paper: { sx: { borderRadius: '16px', color: DESK.ink } } }}
			>
				{viewing && (
					<Box sx={{ p: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
						<Box
							sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
						>
							<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
								Advertisement preview
							</Box>
							<StatusPill {...AD_STATUS[viewing.status]} size="md" />
						</Box>
						<AdBanner
							title={viewing.title}
							description={viewing.description}
							cta={viewing.cta_label}
							tone={viewing.tone}
							imageUrl={viewing.image_url}
						/>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							{viewing.placement_label ?? 'No placement'} · {adDay(viewing.start_date)} to{' '}
							{adDay(viewing.end_date)}
						</Box>
						<Box sx={{ fontSize: 13, wordBreak: 'break-all' }}>{viewing.link || 'No link yet'}</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							{viewing.impressions} views · {viewing.clicks} clicks · {viewing.ctr}%
						</Box>
						{actions(viewing)}
					</Box>
				)}
			</Dialog>

			<ConfirmModal
				open={!!asked}
				variant={asked?.kind === 'delete' ? 'delete' : 'confirm'}
				title={
					asked?.kind === 'delete'
						? 'Delete this advertisement?'
						: asked?.kind === 'publish'
							? 'Publish this advertisement?'
							: 'Unpublish this advertisement?'
				}
				description={
					asked?.kind === 'delete'
						? `“${asked.ad.title}” and its figures will be removed. This cannot be undone.`
						: asked?.kind === 'publish'
							? `“${asked.ad.title}” will show from ${adDay(asked.ad.start_date)} to ${adDay(asked.ad.end_date)}.`
							: `“${asked?.ad.title ?? ''}” is taken off the website and the app and moved to drafts.`
				}
				confirmLabel={asked?.kind === 'delete' ? 'Delete' : asked?.kind === 'publish' ? 'Publish' : 'Unpublish'}
				loading={busy}
				onClose={() => setAsked(null)}
				onConfirm={() => void confirm()}
			/>
		</>
	)
}
