// src/features/admin/contact/ContactMessagesPage.tsx
//
// What people wrote on the public Contact us page: the list (who, about what, when, and whether it was answered) and one message in a
// side panel. Messages that still wait for a reply come first.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import DateRangeFilter from '../../../components/common/FilterBar/DateRangeFilter'
import { rangeFrom, rangeOf, rangeParams, rangeText } from '../../../components/common/FilterBar/dateRange'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import { DESK } from '../../../styles/deskTokens'
import { ROLES, TOPICS } from '../../contact/contactOptions'
import PeopleList from '../shared/people/PeopleList'
import { clockText, dayText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { statusOf, whenText } from './contactFormat'
import { getContactMessageStats, listContactMessages } from './contactService'
import ContactMessagePanel from './ContactMessagePanel'
import type { ContactMessageItem, ContactMessageStats } from './types'

const fetchPage = ({ page, pageSize, q, filters }: AdminListQuery) => {
	const range = rangeFrom(filters, 'all')
	return listContactMessages({
		page,
		page_size: pageSize,
		q,
		topic: filters.topic,
		role: filters.role,
		status: filters.status,
		sort: filters.sort ?? 'status',
		order: filters.order ?? 'asc',
		date_from: range.from || undefined,
		date_to: range.to || undefined,
	})
}

const two = (first: string, second: string) => (
	<Box sx={{ minWidth: 0 }}>
		<Box sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{first}</Box>
		<Box sx={{ fontSize: 12, color: DESK.muted }}>{second}</Box>
	</Box>
)

const COLUMNS: DataColumn<ContactMessageItem>[] = [
	{ key: 'name', header: 'From', sortKey: 'name', render: (row) => two(row.name, row.role) },
	{ key: 'topic', header: 'Topic', sortKey: 'topic', render: (row) => row.topic },
	{
		key: 'received',
		header: 'Received',
		sortKey: 'received',
		render: (row) => (row.received_at ? two(dayText(row.received_at), clockText(row.received_at.slice(11))) : '—'),
	},
	{
		key: 'status',
		header: 'Status',
		sortKey: 'status',
		render: (row) => <StatusPill {...statusOf(row.status)} size="md" />,
	},
	{
		key: 'replied',
		header: 'Replied',
		sortKey: 'replied',
		render: (row) =>
			row.replied_at ? (
				two(whenText(row.replied_at), row.replied_by ?? 'An admin')
			) : (
				<Box sx={{ color: DESK.muted }}>—</Box>
			),
	},
]

export default function ContactMessagesPage() {
	const list = useAdminList<ContactMessageItem>(fetchPage)
	const [stats, setStats] = useState<ContactMessageStats | null>(null)
	const [openId, setOpenId] = useState<string | null>(null)
	const [version, setVersion] = useState(0)
	const { reload } = list

	// a message was marked replied or taken back: the list and the counts are read again
	const changed = useCallback(() => {
		reload()
		setVersion((v) => v + 1)
	}, [reload])

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await getContactMessageStats()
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

	const range = rangeFrom(
		{
			...(list.filter('period') ? { period: list.filter('period') } : {}),
			from: list.filter('from'),
			to: list.filter('to'),
		},
		'all'
	)
	const status = list.filter('status')
	const toggleStatus = (value: string) => list.setFilter('status', status === value ? '' : value)

	return (
		<>
			<PeopleList
				title="Contact messages"
				subtitle="What people wrote on the Contact us page. Open one to read it, reply by email, then mark it replied."
				tiles={
					<>
						<StatTile
							label="Needs a reply"
							value={stats?.waiting ?? '—'}
							note={
								stats?.oldest_waiting_at
									? `Oldest from ${dayText(stats.oldest_waiting_at)}`
									: stats
										? 'All answered'
										: undefined
							}
							noteColor={stats?.waiting ? DESK.danger : undefined}
							selected={status === 'open'}
							onClick={() => toggleStatus('open')}
						/>
						<StatTile
							label="Replied"
							value={stats?.replied ?? '—'}
							selected={status === 'replied'}
							onClick={() => toggleStatus('replied')}
						/>
						<StatTile label="All messages" value={stats?.total ?? '—'} />
					</>
				}
				list={list}
				rowKey={(row) => row.id}
				columns={COLUMNS}
				optionalColumns={[
					{ key: 'topic', label: 'Topic' },
					{ key: 'replied', label: 'Replied' },
				]}
				searchPlaceholder="Name, email or message ID"
				filters={[
					{
						key: 'status',
						label: 'Status',
						options: [
							{ value: '', label: 'Any status' },
							{ value: 'open', label: 'Needs reply' },
							{ value: 'replied', label: 'Replied' },
						],
					},
					{
						key: 'topic',
						label: 'Topic',
						options: [{ value: '', label: 'Any topic' }, ...TOPICS.map((t) => ({ value: t, label: t }))],
					},
					{
						key: 'role',
						label: 'Sender',
						options: [{ value: '', label: 'Anyone' }, ...ROLES.map((r) => ({ value: r, label: r }))],
					},
				]}
				date={{
					control: (
						<DateRangeFilter
							value={range}
							emptyText="Date"
							onApply={(next) => list.setFilters(rangeParams(next, 'all'))}
						/>
					),
					chip: range.preset === 'all' ? null : `Date: ${rangeText(range)}`,
					clear: rangeParams(rangeOf('all'), 'all'),
				}}
				sortNames={{
					name: ['name, Z to A', 'name, A to Z'],
					topic: ['topic, Z to A', 'topic, A to Z'],
					received: ['Received, latest first', 'Received, oldest first'],
					status: ['Replied first', 'Needs reply first'],
					replied: ['Replied, latest first', 'Replied, oldest first'],
				}}
				defaultSort="status"
				defaultOrder="asc"
				emptyText="No messages match."
				rowTint={(row) => (row.status === 'OPEN' ? '#FFF8F6' : undefined)}
				onOpen={(row) => setOpenId(row.id)}
			/>
			<ContactMessagePanel id={openId} onClose={() => setOpenId(null)} onChanged={changed} />
		</>
	)
}
