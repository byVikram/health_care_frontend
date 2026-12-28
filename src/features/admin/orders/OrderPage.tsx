// src/features/admin/orders/OrderPage.tsx
//
// One lab or medicine order: its progress, how many tests or medicines and the bill, what happened, and support's actions.
// Counts only: no names of tests or medicines, no report or prescription files.
import { Box } from '@mui/material'
import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import ReasonDialog from '../../../components/common/Modal/ReasonDialog'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../styles/deskTokens'
import { rupees } from '../shared/people/peopleFormat'
import { SectionCard } from '../shared/people/RecordParts'
import RecordShell from '../shared/people/RecordShell'
import RecordStates from '../shared/people/RecordStates'
import { useRecord } from '../shared/people/useRecord'
import { countsText, KIND_PAGE, paymentText, prescriptionText, stampText, statusOf, TYPE_LABEL } from './orderFormat'
import OrderProgress from './OrderProgress'
import { cancelOrder, getOrder, refreshOrder } from './ordersService'
import OrderSide from './OrderSide'
import type { OrderDetail, OrderKind } from './types'

type Tab = 'overview' | 'items' | 'activity'

const fetchLab = (id: string) => getOrder('lab', id)
const fetchPharmacy = (id: string) => getOrder('pharmacy', id)

const CANCEL_REASONS: Record<string, string> = {
	'Patient asked to cancel': 'patient_asked',
	'The partner cannot fulfil it': 'partner_cannot',
	'Ordered by mistake or twice': 'ordered_by_mistake',
	'Problem in the app': 'app_problem',
	'Other reason': 'other',
}

const SOURCE: Record<string, string> = {
	webhook: 'Sent by the partner',
	sync: 'Fetched from the partner',
	api: 'In the app',
}

const LINE = { display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: 14 } as const

function Bill({ kind, order }: { kind: OrderKind; order: OrderDetail }) {
	const rows = [
		...(order.bill
			? [
					{ label: 'Items', value: order.bill.items },
					{ label: 'Delivery', value: order.bill.delivery },
					{ label: 'Discount', value: order.bill.discount ? -order.bill.discount : null },
				]
			: []),
	].filter((row) => row.value !== null)
	return (
		<Box
			sx={{
				alignSelf: 'flex-end',
				width: 'min(100%, 260px)',
				display: 'flex',
				flexDirection: 'column',
				gap: '4px',
			}}
		>
			{rows.map((row) => (
				<Box key={row.label} sx={LINE}>
					<Box sx={{ color: DESK.muted }}>{row.label}</Box>
					<div>{rupees(row.value)}</div>
				</Box>
			))}
			<Box sx={{ ...LINE, fontWeight: 800 }}>
				<div>{paymentText(kind, order.payment_status)}</div>
				<div>{rupees(order.amount)}</div>
			</Box>
		</Box>
	)
}

function Items({ kind, order }: { kind: OrderKind; order: OrderDetail }) {
	const lab = kind === 'lab'
	return (
		<SectionCard title={lab ? 'Tests' : 'Items'} aside={countsText(kind, order)}>
			{!lab && (
				<Box sx={{ fontSize: 14 }}>
					{order.counts.units} units · {prescriptionText(order)}
				</Box>
			)}
			<Box sx={{ fontSize: 13, color: DESK.muted }}>
				{lab ? 'Test names and report files' : 'Medicine names and prescription files'} are not shown in the
				admin console.
			</Box>
			<Bill kind={kind} order={order} />
		</SectionCard>
	)
}

/** "SAMPLE_COLLECTED" -> "Sample collected". */
const words = (status: string | null) => {
	const text = (status ?? 'update').replace(/_/g, ' ').toLowerCase()
	return text.charAt(0).toUpperCase() + text.slice(1)
}

function Activity({ order }: { order: OrderDetail }) {
	return (
		<SectionCard title="Activity" aside="Newest first">
			{order.activity.length === 0 && <Box sx={{ fontSize: 14, color: DESK.muted }}>Nothing recorded yet.</Box>}
			{order.activity.map((entry, i) => (
				<Box key={`${entry.at}-${i}`} sx={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: 13 }}>
					<Box sx={{ width: 140, color: DESK.muted }}>{stampText(entry.at)}</Box>
					<Box sx={{ flex: 1, minWidth: 180 }}>
						<b>{words(entry.status)}</b> · {SOURCE[entry.source] ?? entry.source}
					</Box>
				</Box>
			))}
		</SectionCard>
	)
}

/** What support should know first: why it needs attention, or why it was cancelled. */
function Alert({ order }: { order: OrderDetail }) {
	const text = order.attention
		? `${order.attention}. Contact the partner and quote our reference.`
		: order.status === 'cancelled' || order.status === 'cancel_requested'
			? (order.cancel_reason ?? statusOf(order.status).label)
			: null
	if (!text) return null
	return (
		<Box
			sx={{
				bgcolor: DESK.warningSoft,
				color: DESK.warning,
				borderRadius: '10px',
				p: '10px 14px',
				fontSize: 13,
				fontWeight: 700,
			}}
		>
			{text}
		</Box>
	)
}

export default function OrderPage({ kind }: { kind: OrderKind }) {
	const page = KIND_PAGE[kind]
	const { id = '' } = useParams()
	const [params] = useSearchParams()
	const { record: order, error, reload } = useRecord(kind === 'lab' ? fetchLab : fetchPharmacy, id)
	const [cancelling, setCancelling] = useState(false)
	const [busy, setBusy] = useState(false)

	if (!order) return <RecordStates error={error} backTo={page.listRoute} />

	const view = params.get('view')
	const tab: Tab = view === 'items' || view === 'activity' ? view : 'overview'
	const state = statusOf(order.status)

	const act = async (call: () => Promise<{ message?: string }>) => {
		setBusy(true)
		try {
			const res = await call()
			toast.success(res.message)
			setCancelling(false)
			await reload()
		} catch {
			// the request layer has already shown the server's reason
		} finally {
			setBusy(false)
		}
	}

	return (
		<>
			<RecordShell<Tab>
				backTo={page.listRoute}
				name={order.code}
				initialsFrom={order.patient_name ?? order.code}
				chips={
					<>
						<StatusPill {...state} size="md" />
						<StatusPill label={TYPE_LABEL[order.order_type] ?? order.order_type} tone="quiet" size="md" />
					</>
				}
				facts={[
					order.patient_name,
					order.city,
					`Placed ${stampText(order.placed_at)}`,
					countsText(kind, order),
				]}
				aside={
					<Box sx={{ textAlign: 'right' }}>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>Amount</Box>
						<Box sx={{ fontSize: 18, fontWeight: 800 }}>{rupees(order.amount)}</Box>
					</Box>
				}
				tabs={[
					{ value: 'overview', label: 'Overview' },
					{ value: 'items', label: kind === 'lab' ? 'Tests & report' : 'Items & prescription' },
					{ value: 'activity', label: 'Activity' },
				]}
				tab={tab}
			>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' }}>
					<Box
						sx={{ flex: '999 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}
					>
						{tab === 'overview' && (
							<SectionCard
								title="Order progress"
								aside={order.partner ? `Status from ${order.partner}` : undefined}
							>
								{order.timeline.length > 0 ? (
									<OrderProgress order={order} />
								) : (
									<Box sx={{ fontSize: 14, color: DESK.muted }}>
										This order is {state.label.toLowerCase()}, so there are no further steps.
									</Box>
								)}
								<Alert order={order} />
							</SectionCard>
						)}
						{tab !== 'activity' && <Items kind={kind} order={order} />}
						{tab !== 'items' && <Activity order={order} />}
					</Box>
					<Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
						<OrderSide
							kind={kind}
							order={order}
							busy={busy}
							onRefresh={() => void act(() => refreshOrder(kind, order.id))}
							onCancel={() => setCancelling(true)}
						/>
					</Box>
				</Box>
			</RecordShell>

			<ReasonDialog
				open={cancelling}
				title="Cancel this order"
				sub={`${order.code} · ${countsText(kind, order)}`}
				reasons={Object.keys(CANCEL_REASONS)}
				reasonRequired
				help="The partner is told and the patient is notified. This can’t be undone."
				okLabel="Cancel it"
				cancelLabel="Keep as is"
				danger
				busy={busy}
				onClose={() => setCancelling(false)}
				onConfirm={(reason) => void act(() => cancelOrder(kind, order.id, CANCEL_REASONS[reason]))}
			/>
		</>
	)
}
