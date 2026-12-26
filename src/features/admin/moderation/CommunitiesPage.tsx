// src/features/admin/moderation/CommunitiesPage.tsx
//
// The community groups patients can join from the app: a title, a short description and the link "Join" opens.
import { Box, Switch } from '@mui/material'
import { useState, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import DataTable, { type DataColumn } from '../../../components/common/Table/DataTable'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import { dayText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { listCommunities, setCommunityVisibility } from './moderationService'
import type { Community } from './types'

const STATE = {
	live: { label: 'Live', bg: DESK.successSoft, fg: DESK.success },
	hidden: { label: 'Hidden', bg: DESK.chip, fg: DESK.muted },
	no_link: { label: 'Needs a link', bg: DESK.warningSoft, fg: DESK.warning },
}

const fetchPage = ({ page, pageSize }: AdminListQuery) => listCommunities({ page, page_size: pageSize })

const editPath = (id: string) => ROUTES.ADMIN.COMMUNITY_EDIT.replace(':id', id)

export default function CommunitiesPage() {
	const list = useAdminList<Community>(fetchPage)
	const navigate = useNavigate()
	const [busyId, setBusyId] = useState<string | null>(null)

	const toggle = async (community: Community) => {
		setBusyId(community.id)
		try {
			const res = await setCommunityVisibility(community.id, !community.show_in_app)
			toast.success(res.message)
			list.reload()
		} catch {
			// the request layer has already said why
		} finally {
			setBusyId(null)
		}
	}

	const copy = async (link: string) => {
		try {
			await navigator.clipboard.writeText(link)
			toast.success('Link copied')
		} catch {
			toast.error('Could not copy the link')
		}
	}

	const columns: DataColumn<Community>[] = [
		{
			key: 'community',
			header: 'Community',
			render: (row) => (
				<Box sx={{ maxWidth: 420 }}>
					<Box sx={{ fontWeight: 800 }}>{row.title}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>{row.description}</Box>
				</Box>
			),
		},
		{
			key: 'link',
			header: 'Link',
			render: (row) =>
				row.link ? (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<Box
							sx={{
								maxWidth: 240,
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								whiteSpace: 'nowrap',
								color: DESK.primary,
							}}
						>
							{row.link.replace(/^https:\/\//, '')}
						</Box>
						<Box
							component="button"
							type="button"
							onClick={(event: MouseEvent) => {
								event.stopPropagation()
								void copy(row.link as string)
							}}
							sx={{ ...BUTTON, height: 28, px: '10px', fontSize: 12, fontWeight: 700 }}
						>
							Copy
						</Box>
					</Box>
				) : (
					'—'
				),
		},
		{ key: 'added', header: 'Added', render: (row) => dayText(row.added_at) },
		{ key: 'status', header: 'Status', render: (row) => <StatusPill {...STATE[row.state]} size="md" /> },
		{
			key: 'show',
			header: '',
			align: 'right',
			render: (row) => (
				<Box
					component="label"
					onClick={(event: MouseEvent) => event.stopPropagation()}
					sx={{ display: 'inline-flex', alignItems: 'center', fontSize: 13, color: DESK.muted }}
				>
					Show in app
					<Switch
						checked={row.show_in_app}
						disabled={busyId === row.id}
						onChange={() => void toggle(row)}
						slotProps={{ input: { 'aria-label': `Show ${row.title} in the app` } }}
					/>
				</Box>
			),
		},
	]

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '12px' }}>
				<Box sx={{ flex: '1 1 420px' }}>
					<Box component="h1" sx={{ m: 0, fontSize: 26, fontWeight: 800 }}>
						Communities
					</Box>
					<Box sx={{ fontSize: 14, color: DESK.muted }}>
						Links to community groups that patients can join from the Communities section of the app.
					</Box>
				</Box>
				<Box
					component={Link}
					to={ROUTES.ADMIN.COMMUNITY_NEW}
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
					Add community
				</Box>
			</Box>

			<DataTable
				columns={columns}
				rows={list.rows}
				rowKey={(row) => row.id}
				loading={list.loading}
				error={list.error}
				emptyText="No communities yet."
				onRowClick={(row) => navigate(editPath(row.id))}
				pagination={{
					page: list.page,
					pageSize: list.pageSize,
					total: list.total,
					onPageChange: list.setPage,
					onPageSizeChange: list.setPageSize,
				}}
			/>
		</Box>
	)
}
