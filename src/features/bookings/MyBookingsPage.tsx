// src/features/bookings/MyBookingsPage.tsx
//
// The patient's "My bookings" (route ROUTES.BOOKINGS): every booking in one place, from GET /api/patients/me/bookings (the app's
// Bookings tab list): doctor appointments, home care, lab tests and pharmacy orders, the patient's own and their family members'.
// A category rail, a person filter, a search box, the list grouped by day (open bookings) or month (closed ones) and a sticky detail panel with the
// buttons that work on the web (see useBookingActions). A doctor who lands here is sent to the Schedule page.
import { Box } from '@mui/material'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import Breadcrumbs from '../../components/common/Breadcrumbs/Breadcrumbs'
import LabRescheduleDialog from '../lab/components/LabRescheduleDialog'
import { timeLabel } from '../booking/bookingFormat'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import PersonFilter, { ALL_PEOPLE } from '../../components/common/PersonFilter/PersonFilter'
import RailItem from '../../components/common/Rail/RailItem'
import ReasonDialog from '../../components/common/Modal/ReasonDialog'
import BookingSearchBox from './BookingSearchBox'
import SectionLabel from '../../components/common/SectionLabel/SectionLabel'
import RescheduleDrawer from '../doctor/search/components/RescheduleDrawer'
import { USER_ROLES } from '../../constants/constants'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useFamilyMembers } from '../../hooks/useFamilyMembers'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import BookingDetailPanel from './BookingDetailPanel'
import BookingListItem from './BookingListItem'
import { CATEGORY_RAIL, bookingKey, groupBookings, whenLabel } from './bookingListUtils'
import { getMyBookings } from './bookingsService'
import type { BookingItem, BookingsCategoryFilter, BookingsPage } from './bookingsTypes'
import { NursingRescheduleDialog } from '../nursing/components/NursingVisitDialogs'
import { SEARCH_CANCEL_REASONS } from '../nursing/nursingConstants'
import { orderPolicyOf } from '../nursing/nursingVisit'
import { CANCEL_REASONS, isNursing, useBookingActions } from './useBookingActions'
import NeedsYourAction, { type NeedsActionKind } from './NeedsYourAction'
import { getPendingReferrals } from '../../services/referralService'
import type { PendingReferral } from '../../types/referral'
import { getPrescriptionActions, type PrescriptionAction } from './prescriptionActionsService'
import { orderPrescribedLabTests, orderPrescribedMedicines } from './prescriptionOrders'

const PAGE_SIZE = 20

/** The icon of the card that shows what is being cancelled. */
const CANCEL_ICONS: Record<BookingItem['category'], string> = {
	doctor: DESK_ICONS.stethoscope,
	lab: DESK_ICONS.lab,
	ancillary: DESK_ICONS.homeCare,
	pharmacy: DESK_ICONS.pill,
}

const NEW_LINKS = [{ label: 'Find a doctor', to: ROUTES.DOCTORS.SEARCH }]

const CATEGORIES: BookingsCategoryFilter[] = ['all', 'doctor', 'ancillary', 'lab', 'pharmacy']
const categoryFromParam = (value: string | null): BookingsCategoryFilter | null =>
	CATEGORIES.find((entry) => entry === value) ?? null

function PatientBookings() {
	const [searchParams] = useSearchParams()
	const navigate = useNavigate()
	const linkedId = searchParams.get('appointment_id') || searchParams.get('open_appointment_id')

	// A link can open the page on a category (?category=lab: the account menu's Lab Bookings row). An old ?when= is ignored.
	const linkedCategory = categoryFromParam(searchParams.get('category'))
	const [category, setCategory] = useState<BookingsCategoryFilter>(linkedCategory ?? 'all')
	// what is typed, and the text the whole list is filtered by (the server searches all bookings)
	const [query, setQuery] = useState('')
	const [applied, setApplied] = useState('')
	const { members } = useFamilyMembers()
	const [personId, setPersonId] = useState(ALL_PEOPLE)
	// "For Everyone": one person of the account narrows the list on the server (a person who is no longer on the account means everyone).
	const person = members.find((member) => member.id === personId) ?? null
	const patientId = person?.id
	const [items, setItems] = useState<BookingItem[]>([])
	const [counts, setCounts] = useState<Partial<BookingsPage['counts']>>({})
	const [page, setPage] = useState(1)
	const [pages, setPages] = useState(1)
	const [loading, setLoading] = useState(true)
	const [loadingMore, setLoadingMore] = useState(false)
	const [error, setError] = useState('')
	const [selectedKey, setSelectedKey] = useState<string | null>(null)
	const [reloadKey, setReloadKey] = useState(0)
	// Only the newest request may fill the page (a tab or category change while one is still on its way).
	const requestRef = useRef(0)
	// "Needs your action": what the doctor prescribed and is not ordered yet, and the row (`appointmentId:kind`) being turned into a cart.
	const [rxActions, setRxActions] = useState<PrescriptionAction[]>([])
	const [rxBusyKey, setRxBusyKey] = useState<string | null>(null)
	const rxRequestRef = useRef(0)
	// ...and the doctors who referred the patient (or a family member) to another doctor and are not booked yet.
	const [referrals, setReferrals] = useState<PendingReferral[]>([])
	const linkApplied = useRef<string | null>(null)

	// The page is already open and another link to it is followed (a different row of the account menu): take that category.
	useEffect(() => {
		if (linkedCategory) setCategory(linkedCategory)
	}, [linkedCategory])

	const reload = useCallback(() => setReloadKey((n) => n + 1), [])
	const actions = useBookingActions(reload)
	// "Reschedule instead" in the cancel window: the same move the booking's own Reschedule button starts (the server has the last word)
	const rescheduleOf = (item: BookingItem | null) => {
		if (!item) return undefined
		if (item.category === 'doctor') return () => actions.startReschedule(item)
		if (item.status.tone === 'done' || !item.starts_at) return undefined
		if (item.category === 'lab') return () => actions.startLabReschedule(item)
		if (isNursing(item)) return () => actions.startCareReschedule(item)
		return undefined
	}

	const load = useCallback(
		async (pageNo: number) => {
			const request = ++requestRef.current
			if (pageNo === 1) {
				setLoading(true)
				setError('')
			} else {
				setLoadingMore(true)
			}
			try {
				const res = await getMyBookings({ category, page: pageNo, limit: PAGE_SIZE, patientId, q: applied })
				if (request !== requestRef.current) return
				setItems((prev) => (pageNo === 1 ? res.items : [...prev, ...res.items]))
				setCounts(res.counts ?? {})
				setPage(res.page)
				setPages(res.pages)
			} catch {
				if (request !== requestRef.current) return
				if (pageNo === 1) setError('We could not load your bookings.')
				else toast.error('Could not load more bookings.')
			} finally {
				if (request === requestRef.current) {
					setLoading(false)
					setLoadingMore(false)
				}
			}
		},
		[category, patientId, applied]
	)

	useEffect(() => {
		void load(1)
	}, [load, reloadKey])

	// A failed read keeps what is shown (or nothing): the section is extra, the bookings below it do not wait for it. Only the newest
	// request writes (a slow older one must not bring back a row that was just ordered).
	const refreshRxActions = useCallback(async () => {
		const request = ++rxRequestRef.current
		try {
			const items = await getPrescriptionActions(patientId)
			if (request === rxRequestRef.current) setRxActions(items)
		} catch (error) {
			if (request === rxRequestRef.current) setRxActions([])
			console.warn('[My bookings] prescription actions failed', error)
		}
	}, [patientId])

	useEffect(() => {
		void refreshRxActions()
	}, [refreshRxActions, reloadKey])

	// The open referrals: a failed read shows no rows (and no toast), the bookings below do not wait for it. The list is for the whole
	// account; "For Everyone" narrows it to one person here.
	useEffect(() => {
		let active = true
		const run = async () => {
			try {
				const items = await getPendingReferrals()
				if (active) setReferrals(items)
			} catch {
				if (active) setReferrals([])
			}
		}
		void run()
		return () => {
			active = false
		}
	}, [reloadKey])
	const shownReferrals = patientId ? referrals.filter((r) => r.patient.id === patientId) : referrals

	// A click on a "Needs your action" row: this booking's prescription goes into the existing cart and the cart opens.
	const orderFromPrescription = async (action: PrescriptionAction, kind: NeedsActionKind) => {
		if (rxBusyKey) return
		setRxBusyKey(`${action.appointment_id}:${kind}`)
		try {
			const opened =
				kind === 'lab'
					? await orderPrescribedLabTests(navigate, action.appointment_id)
					: orderPrescribedMedicines()
			// Nothing left to order (it was booked since): drop the row.
			if (!opened && kind === 'lab') void refreshRxActions()
		} finally {
			setRxBusyKey(null)
		}
	}

	// A different account (or a family member's switch) was chosen: read the list again.
	useEffect(() => {
		window.addEventListener('auth-changed', reload)
		return () => window.removeEventListener('auth-changed', reload)
	}, [reload])

	const q = applied.trim()
	const visible = items
	const sections = useMemo(() => groupBookings(visible), [visible])

	// A link from a notification (?appointment_id=) picks that booking once it is on screen.
	useEffect(() => {
		if (!linkedId || linkApplied.current === linkedId) return
		const found = items.find((item) => item.target?.id === linkedId || item.id === linkedId)
		if (!found) return
		linkApplied.current = linkedId
		setSelectedKey(bookingKey(found))
	}, [items, linkedId])

	// The chosen booking, else the first one (a refresh keeps the choice while the booking is still in the list).
	const selected = visible.find((item) => bookingKey(item) === selectedKey) ?? visible[0] ?? null

	const emptyTitle = q
		? `No bookings match “${q}”`
		: person
			? `No bookings for ${person.name.split(' ')[0]}`
			: 'No bookings here'
	const emptySub = q
		? 'Try a doctor’s name, test or booking ID.'
		: 'Book a doctor, lab test or home visit to see it here.'

	return (
		<Box sx={{ bgcolor: DESK.page, minHeight: 'calc(100vh - 64px)', color: DESK.ink }}>
			<Box
				sx={{
					maxWidth: 1200,
					mx: 'auto',
					px: { xs: '16px', md: '24px', xl: 0 },
					pt: '24px',
					pb: '40px',
					display: 'flex',
					flexDirection: 'column',
					gap: '18px',
				}}
			>
				<Breadcrumbs items={[{ label: 'My bookings' }]} />

				<Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
					<Box sx={{ flexGrow: 1 }}>
						<Box
							component="h1"
							sx={{ m: 0, fontSize: 26, lineHeight: '32px', fontWeight: 800, letterSpacing: '-0.01em' }}
						>
							My bookings
						</Box>
					</Box>
					<PersonFilter
						people={members}
						value={person ? person.id : ALL_PEOPLE}
						onChange={(next) => {
							setPersonId(next)
							setSelectedKey(null)
						}}
					/>
					<BookingSearchBox
						value={query}
						onChange={setQuery}
						onApply={(text) => {
							setApplied(text)
							setSelectedKey(null)
						}}
						onPick={(item) => {
							// the list narrows to that booking (its id is unique) and it opens in the panel
							setQuery(item.title)
							setApplied(item.id)
							setSelectedKey(bookingKey(item))
						}}
						category={category}
						patientId={patientId}
						placeholder="Search doctor, test, medicine or ID"
					/>
				</Box>

				<Box
					sx={{
						display: 'flex',
						flexDirection: { xs: 'column', lg: 'row' },
						gap: '24px',
						alignItems: 'flex-start',
					}}
				>
					<Box
						component="aside"
						sx={{
							flexShrink: 0,
							width: { xs: '100%', lg: 220 },
							// stays in view while the list scrolls (same top as the detail panel)
							position: { xs: 'static', lg: 'sticky' },
							top: 88,
							display: 'flex',
							flexDirection: 'column',
							gap: '4px',
						}}
					>
						<Box
							component="span"
							sx={{
								p: '4px 10px 6px',
								fontSize: 11,
								fontWeight: 800,
								letterSpacing: '0.06em',
								color: DESK.muted,
							}}
						>
							CATEGORY
						</Box>
						{CATEGORY_RAIL.map((entry) => (
							<RailItem
								key={entry.id}
								label={entry.label}
								icon={entry.icon}
								tileBg={entry.tile.bg}
								tileInk={entry.tile.ink}
								selected={category === entry.id}
								count={counts[entry.id] ?? 0}
								onClick={() => {
									setCategory(entry.id)
									setSelectedKey(null)
								}}
							/>
						))}
						<Box
							sx={{
								mt: '14px',
								p: '14px',
								borderRadius: '14px',
								bgcolor: DESK.raised,
								border: `1px solid ${DESK.line}`,
								display: 'flex',
								flexDirection: 'column',
								gap: '8px',
							}}
						>
							<Box component="b" sx={{ fontSize: 14 }}>
								Book something new
							</Box>
							{NEW_LINKS.map((link) => (
								<Box
									key={link.label}
									component={Link}
									to={link.to}
									sx={{
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'space-between',
										fontSize: 13,
										fontWeight: 700,
										color: DESK.primary,
										textDecoration: 'none',
									}}
								>
									{link.label}
									<DeskIcon d={DESK_ICONS.chevronRight} size={14} strokeWidth={2.4} />
								</Box>
							))}
						</Box>
					</Box>

					<Box
						sx={{
							flexGrow: 1,
							minWidth: 0,
							width: '100%',
							display: 'flex',
							flexDirection: 'column',
							gap: '10px',
						}}
					>
						<NeedsYourAction
							actions={rxActions}
							category={category}
							busyKey={rxBusyKey}
							onOrder={(action, kind) => void orderFromPrescription(action, kind)}
							onViewRx={(action) =>
								navigate(
									ROUTES.PORTAL.APPOINTMENT_DETAIL.replace(':appointmentId', action.appointment_id)
								)
							}
							referrals={shownReferrals}
							onOpenReferral={(referral) =>
								navigate(
									`${ROUTES.DOCTORS.DETAIL.replace(':id', referral.referred_doctor.id)}?referral_id=${encodeURIComponent(referral.id)}`
								)
							}
						/>
						{loading ? (
							[0, 1, 2, 3].map((n) => (
								<AppSkeleton key={n} variant="rounded" height={76} sx={{ borderRadius: '14px' }} />
							))
						) : error ? (
							<Box
								sx={{
									p: '40px 20px',
									borderRadius: '14px',
									border: `1.5px dashed ${DESK.lineStrong}`,
									bgcolor: DESK.raised,
									textAlign: 'center',
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									gap: '10px',
								}}
							>
								<Box component="b" sx={{ fontSize: 15 }}>
									{error}
								</Box>
								<Box sx={{ width: 140 }}>
									<DeskButton label="Retry" kind="primary" size="md" onClick={() => void load(1)} />
								</Box>
							</Box>
						) : visible.length === 0 ? (
							<Box
								sx={{
									p: '40px 20px',
									borderRadius: '14px',
									border: `1.5px dashed ${DESK.lineStrong}`,
									bgcolor: DESK.raised,
									textAlign: 'center',
									display: 'flex',
									flexDirection: 'column',
									gap: '6px',
								}}
							>
								<Box component="b" sx={{ fontSize: 15 }}>
									{emptyTitle}
								</Box>
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									{emptySub}
								</Box>
							</Box>
						) : (
							<>
								{sections.map((section) => (
									<Box
										key={section.title}
										sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
									>
										<SectionLabel label={section.title} />
										{section.data.map((item) => (
											<BookingListItem
												key={bookingKey(item)}
												item={item}
												people={members}
												selected={selected ? bookingKey(selected) === bookingKey(item) : false}
												onSelect={() => setSelectedKey(bookingKey(item))}
											/>
										))}
									</Box>
								))}
								{page < pages && !q ? (
									<Box sx={{ alignSelf: 'center', width: 220, mt: '6px' }}>
										<DeskButton
											label="Show more bookings"
											kind="secondary"
											size="md"
											loading={loadingMore}
											onClick={() => void load(page + 1)}
										/>
									</Box>
								) : null}
							</>
						)}
					</Box>

					{!loading && !error && selected ? (
						<BookingDetailPanel item={selected} people={members} actions={actions.actionsFor(selected)} />
					) : null}
				</Box>
			</Box>

			<RescheduleDrawer {...actions.drawerProps} />
			{actions.labMove.order?.appointment_at ? (
				<LabRescheduleDialog
					orderId={actions.labMove.order.id}
					current={{
						date: actions.labMove.order.appointment_at.slice(0, 10),
						time: timeLabel(actions.labMove.order.appointment_at.slice(11, 16)),
					}}
					subtitle={
						actions.labMove.order.order_type === 'HOME_SAMPLE' ? 'Home sample collection' : 'Lab visit'
					}
					onClose={actions.labMove.close}
					onRescheduled={(api) => {
						toast.success(
							api.status === 'reschedule_requested' ? 'Reschedule requested' : 'Pickup rescheduled'
						)
						actions.labMove.done()
					}}
				/>
			) : null}
			{actions.careMove.ctx ? (
				<NursingRescheduleDialog
					open
					visit={actions.careMove.ctx.visit}
					visits={actions.careMove.ctx.order.visits ?? []}
					policy={orderPolicyOf(actions.careMove.ctx.order)}
					busy={actions.careMove.busy}
					onClose={actions.careMove.close}
					onConfirm={(date, time) => void actions.careMove.confirm(date, time)}
				/>
			) : null}
			<ReasonDialog
				key={actions.cancel.item ? bookingKey(actions.cancel.item) : 'closed'}
				open={!!actions.cancel.item}
				title="Cancel this booking?"
				summary={
					actions.cancel.item
						? {
								title: actions.cancel.item.title,
								detail: whenLabel(actions.cancel.item) || undefined,
								icon: CANCEL_ICONS[actions.cancel.item.category],
							}
						: undefined
				}
				body={
					actions.cancel.item?.category === 'ancillary'
						? 'Nothing is charged.'
						: actions.cancel.item?.category === 'lab'
							? 'Nothing has been charged.'
							: 'The doctor is told and the slot is released.'
				}
				reasons={actions.cancel.item?.category === 'ancillary' ? SEARCH_CANCEL_REASONS : CANCEL_REASONS}
				noteLabel="Anything else you would like to add (optional)"
				okLabel="Cancel booking"
				danger
				onReschedule={rescheduleOf(actions.cancel.item)}
				onClose={actions.cancel.close}
				onConfirm={actions.cancel.confirm}
			/>
		</Box>
	)
}

export default function MyBookingsPage() {
	const { role } = useAuth()
	if (role === USER_ROLES.DOCTOR) return <Navigate to={ROUTES.SCHEDULE} replace />
	return <PatientBookings />
}
