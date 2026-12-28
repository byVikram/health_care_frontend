// src/features/admin/moderation/CommentsPage.tsx
//
// Blog comments waiting for a decision before they are shown under the post.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import StatTile from '../../../components/common/StatTile/StatTile'
import DataTable, { type DataColumn } from '../../../components/common/Table/DataTable'
import { DESK } from '../../../styles/deskTokens'
import { dayText } from '../shared/people/peopleFormat'
import { BUTTON } from '../verification/consoleStyles'
import { listPendingComments, moderateComment } from './moderationService'
import type { PendingComment } from './types'

export default function CommentsPage() {
	const [rows, setRows] = useState<PendingComment[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [busyId, setBusyId] = useState<string | null>(null)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await listPendingComments()
				if (!stale) setRows(result)
			} catch (err: unknown) {
				if (!stale) setError(err instanceof Error ? err.message : 'Could not load the comments')
			} finally {
				if (!stale) setLoading(false)
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [])

	const decide = async (comment: PendingComment, status: 'approved' | 'hidden') => {
		setBusyId(comment.id)
		try {
			await moderateComment(comment.id, status)
			toast.success(status === 'approved' ? 'Comment published' : 'Comment hidden')
			setRows((current) => current.filter((row) => row.id !== comment.id))
		} catch {
			// the request layer has already said why
		} finally {
			setBusyId(null)
		}
	}

	const button = (row: PendingComment, label: string, status: 'approved' | 'hidden', colour: string) => (
		<Box
			component="button"
			type="button"
			disabled={busyId === row.id}
			onClick={() => void decide(row, status)}
			sx={{ ...BUTTON, height: 32, px: '12px', fontSize: 13, fontWeight: 700, color: colour }}
		>
			{label}
		</Box>
	)

	const columns: DataColumn<PendingComment>[] = [
		{
			key: 'comment',
			header: 'Comment',
			render: (row) => <Box sx={{ maxWidth: 480, whiteSpace: 'pre-wrap' }}>{row.content}</Box>,
		},
		{ key: 'by', header: 'By', render: (row) => <b>{row.user_name}</b> },
		{ key: 'post', header: 'On', render: (row) => <Box sx={{ color: DESK.muted }}>{row.post_title}</Box> },
		{ key: 'date', header: 'Date', render: (row) => dayText(row.created_at) },
		{
			key: 'actions',
			header: '',
			align: 'right',
			render: (row) => (
				<Box sx={{ display: 'inline-flex', gap: '6px' }}>
					{button(row, 'Publish', 'approved', DESK.success)}
					{button(row, 'Hide', 'hidden', DESK.ink)}
				</Box>
			),
		},
	]

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box>
				<Box component="h1" sx={{ m: 0, fontSize: 26, fontWeight: 800 }}>
					Comments
				</Box>
				<Box sx={{ fontSize: 14, color: DESK.muted }}>
					Blog comments waiting before they appear under a post.
				</Box>
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
				<StatTile label="Waiting for a decision" value={loading ? '—' : rows.length} />
			</Box>
			<DataTable
				columns={columns}
				rows={rows}
				rowKey={(row) => row.id}
				loading={loading}
				error={error}
				emptyText="No comments are waiting."
			/>
		</Box>
	)
}
