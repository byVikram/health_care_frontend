// src/features/admin/posts/PostsPage.tsx
//
// Blogs and health articles in one list: filter, publish or unpublish, delete a draft, open one to edit.
import { Box } from '@mui/material'
import { useEffect, useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import ConfirmModal from '../../../components/common/Modal/ConfirmModal'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import PeopleList from '../shared/people/PeopleList'
import { minutesAgoText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { deletePost, getPostOptions, getPostStats, listPosts, setPostStatus } from './postsService'
import type { PostOptions, PostRow, PostStats, PostStatus } from './types'
import { STATUS, TYPE_LABELS } from './postFormat'

const fetchPage = ({ page, pageSize, q, filters }: AdminListQuery) =>
	listPosts({
		page,
		page_size: pageSize,
		q,
		type: filters.type,
		status: filters.status,
		category: filters.category,
		author: filters.author,
		sort: filters.sort === 'title' ? 'title' : 'updated',
		order: filters.order ?? 'desc',
	})

const editPath = (id: string) => ROUTES.ADMIN.BLOG_EDIT.replace(':id', id)

export default function PostsPage() {
	const list = useAdminList<PostRow>(fetchPage)
	const navigate = useNavigate()
	const [stats, setStats] = useState<PostStats | null>(null)
	const [options, setOptions] = useState<PostOptions>({ categories: [], authors: [] })
	const [busyId, setBusyId] = useState<string | null>(null)
	const [deleting, setDeleting] = useState<PostRow | null>(null)
	const [version, setVersion] = useState(0)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const [figures, choices] = await Promise.all([getPostStats(), getPostOptions()])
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

	const changed = () => {
		list.reload()
		setVersion((v) => v + 1)
	}

	const move = async (post: PostRow, status: PostStatus) => {
		setBusyId(post.id)
		try {
			const res = await setPostStatus(post.id, status)
			toast.success(res.message)
			changed()
		} catch {
			// the request layer has already said why
		} finally {
			setBusyId(null)
		}
	}

	const remove = async () => {
		if (!deleting) return
		setBusyId(deleting.id)
		try {
			const res = await deletePost(deleting.id)
			toast.success(res.message)
			setDeleting(null)
			changed()
		} catch {
			// the request layer has already said why
		} finally {
			setBusyId(null)
		}
	}

	const action = (post: PostRow, label: string, run: () => void, colour: string = DESK.ink) => (
		<Box
			component="button"
			type="button"
			disabled={busyId === post.id}
			onClick={(event: MouseEvent) => {
				event.stopPropagation()
				run()
			}}
			sx={{ ...BUTTON, height: 30, px: '10px', fontSize: 12, fontWeight: 700, color: colour }}
		>
			{label}
		</Box>
	)

	const columns: DataColumn<PostRow>[] = [
		{
			key: 'title',
			header: 'Title',
			sortKey: 'title',
			render: (row) => (
				<Box sx={{ maxWidth: 420 }}>
					<Box sx={{ fontWeight: 800 }}>{row.title}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>
						{TYPE_LABELS[row.content_type]}
						{row.is_featured && (
							<Box component="span" sx={{ color: DESK.warning, fontWeight: 700 }}>
								{' '}
								· ★ Featured
							</Box>
						)}
					</Box>
				</Box>
			),
		},
		{
			key: 'category',
			header: 'Category',
			render: (row) => <StatusPill label={row.category} bg={DESK.primarySoft} fg={DESK.primary} size="md" />,
		},
		{ key: 'author', header: 'Author', render: (row) => row.author_name },
		{ key: 'status', header: 'Status', render: (row) => <StatusPill {...STATUS[row.status]} size="md" /> },
		{
			key: 'updated',
			header: 'Updated',
			sortKey: 'updated',
			render: (row) => minutesAgoText(row.updated_minutes_ago),
		},
		{
			key: 'actions',
			header: '',
			align: 'right',
			render: (row) => (
				<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
					{row.status === 'published' ? (
						action(row, 'Unpublish', () => void move(row, 'draft'))
					) : (
						<>
							{action(row, 'Publish', () => void move(row, 'published'), DESK.success)}
							{action(row, 'Delete', () => setDeleting(row), DESK.danger)}
						</>
					)}
				</Box>
			),
		},
	]

	return (
		<>
			<PeopleList
				title="Blog & articles"
				subtitle="Health reading that patients see in the app and on the website."
				headerActions={
					<Box
						component="button"
						type="button"
						onClick={() => navigate(ROUTES.ADMIN.BLOG_CREATE)}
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
						Add article
					</Box>
				}
				tiles={
					<>
						<StatTile
							label="Published"
							value={stats?.published ?? '—'}
							note={stats ? `${stats.published_this_month} this month` : undefined}
							selected={list.filter('status') === 'published'}
							onClick={() =>
								list.setFilter('status', list.filter('status') === 'published' ? '' : 'published')
							}
						/>
						<StatTile
							label="Drafts"
							value={stats?.drafts ?? '—'}
							selected={list.filter('status') === 'draft'}
							onClick={() => list.setFilter('status', list.filter('status') === 'draft' ? '' : 'draft')}
						/>
					</>
				}
				tabs={
					<UnderlineTabs
						accent
						ariaLabel="Status"
						value={list.filter('status') || 'all'}
						options={[
							{ value: 'all', label: 'All' },
							{ value: 'published', label: 'Published' },
							{ value: 'draft', label: 'Drafts' },
						]}
						onChange={(value) => list.setFilter('status', value === 'all' ? '' : value)}
					/>
				}
				list={list}
				rowKey={(row) => row.id}
				columns={columns}
				optionalColumns={[
					{ key: 'category', label: 'Category' },
					{ key: 'author', label: 'Author' },
					{ key: 'updated', label: 'Updated' },
				]}
				searchPlaceholder="Title or category"
				filters={[
					{
						key: 'type',
						label: 'Type',
						options: [
							{ value: '', label: 'Any type' },
							...(['article', 'blog', 'podcast'] as const).map((value) => ({
								value,
								label: TYPE_LABELS[value],
							})),
						],
					},
					{
						key: 'category',
						label: 'Category',
						options: [
							{ value: '', label: 'Any category' },
							...options.categories.map((value) => ({ value, label: value })),
						],
					},
					{
						key: 'author',
						label: 'Author',
						options: [
							{ value: '', label: 'Any author' },
							...options.authors.map((author) => ({ value: author.id, label: author.name })),
						],
					},
				]}
				sortNames={{
					updated: ['last updated, newest first', 'last updated, oldest first'],
					title: ['title, Z to A', 'title, A to Z'],
				}}
				defaultSort="updated"
				emptyText="No posts match."
				onOpen={(row) => navigate(editPath(row.id))}
			/>

			<ConfirmModal
				open={!!deleting}
				variant="delete"
				title="Delete this draft?"
				description={`“${deleting?.title ?? ''}” and its comments will be removed. This cannot be undone.`}
				confirmLabel="Delete"
				loading={!!deleting && busyId === deleting.id}
				onClose={() => setDeleting(null)}
				onConfirm={() => void remove()}
			/>
		</>
	)
}
