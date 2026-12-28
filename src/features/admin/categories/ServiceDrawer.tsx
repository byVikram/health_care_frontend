// Add or edit one service. Nothing is saved until the changes have been read back and confirmed.
import { Box } from '@mui/material'
import { useState } from 'react'
import { toast } from 'react-toastify'
import ContentImageField from '../../../components/admin/ContentImageField'
import DeskButton from '../../../components/common/Button/DeskButton'
import AppDrawer from '../../../components/common/Drawer/AppDrawer'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import AppSwitch from '../../../components/common/Switch/AppSwitch'
import { DESK } from '../../../styles/deskTokens'
import { createService, deleteService, updateService } from './categoriesService'
import { Field, SelectInput, TextInput } from '../shared/fields'
import { changesOf, formOf, inputOf, notesOf, problemWith, type ServiceForm } from './serviceForm'
import type { CategoryDetail, Service } from './types'

interface Props {
	category: CategoryDetail
	/** Null when a new service is being added. */
	service: Service | null
	/** The sub-category a new service starts in. */
	groupId: string
	onClose: () => void
	onSaved: () => void
}

export default function ServiceDrawer({ category, service, groupId, onClose, onSaved }: Props) {
	const [form, setForm] = useState<ServiceForm>(() => formOf(service, groupId))
	const [asking, setAsking] = useState<'save' | 'delete' | null>(null)
	const [busy, setBusy] = useState(false)

	const set =
		<K extends keyof ServiceForm>(key: K) =>
		(value: ServiceForm[K]) =>
			setForm((current) => ({ ...current, [key]: value }))

	const changes = changesOf(form, service, category.categories)
	const deletable = !!service && !service.bookings && !service.package_count

	const review = () => {
		const problem = problemWith(form)
		if (problem) toast.warning(problem)
		else if (!changes.length) toast.info('Nothing has changed.')
		else setAsking('save')
	}

	const run = async (action: () => Promise<unknown>, done: string) => {
		setBusy(true)
		try {
			await action()
			toast.success(done)
			onSaved()
		} catch {
			// the request layer has already said why
			setAsking(null)
		} finally {
			setBusy(false)
		}
	}

	const save = () => {
		const input = inputOf(form, service)
		return run(
			() => (service ? updateService(service.id, input) : createService(input)),
			service ? `${input.label} saved` : `${input.label} added`
		)
	}

	return (
		<>
			<AppDrawer
				open
				onClose={onClose}
				width={460}
				title={service ? 'Edit service' : 'New service'}
				subtitle={category.label}
				onConfirm={review}
				confirmLabel={service ? 'Review changes' : 'Review and add'}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px', color: DESK.ink }}>
					<Field label="NAME *">
						<TextInput value={form.label} onChange={set('label')} maxLength={100} />
					</Field>
					<Field label="SUB-CATEGORY *">
						<SelectInput
							value={form.category_id}
							onChange={set('category_id')}
							options={category.categories.map((g) => ({ value: g.id, label: g.label }))}
						/>
					</Field>
					<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
						<Field label="PRICE (₹) *">
							<TextInput type="number" value={form.price} onChange={set('price')} />
						</Field>
						<Field label="LIST PRICE (₹)" hint="Shown struck through">
							<TextInput type="number" value={form.mrp} onChange={set('mrp')} />
						</Field>
						<Field label="DURATION (MIN) *">
							<TextInput type="number" value={form.duration_mins} onChange={set('duration_mins')} />
						</Field>
					</Box>
					<Field label="DESCRIPTION">
						<TextInput value={form.about_service} onChange={set('about_service')} rows={3} />
					</Field>
					<Field label="WHAT’S INCLUDED" hint="One on each line">
						<TextInput value={form.included} onChange={set('included')} rows={4} />
					</Field>
					<ContentImageField
						label="IMAGE"
						kind="services"
						value={form.image_url}
						disabled={busy}
						onChange={set('image_url')}
					/>
					<Box component="label" sx={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: 14 }}>
						<AppSwitch checked={form.is_active} onChange={(_, on) => set('is_active')(on)} />
						Patients can see and book it
					</Box>
					{service &&
						(deletable ? (
							<Box sx={{ alignSelf: 'flex-start' }}>
								<DeskButton
									label="Delete service"
									kind="secondary"
									onClick={() => setAsking('delete')}
								/>
							</Box>
						) : (
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								It can’t be deleted because it is on a booking or a package. Turn it off instead.
							</Box>
						))}
				</Box>
			</AppDrawer>

			<DeskDialog
				open={asking === 'save'}
				title={service ? 'Confirm changes' : 'Add this service?'}
				sub={form.label.trim()}
				okLabel={service ? 'Save changes' : 'Add service'}
				cancelLabel="Back"
				busy={busy}
				onClose={() => setAsking(null)}
				onOk={() => void save()}
			>
				<Box component="dl" sx={{ m: 0, display: 'flex', flexDirection: 'column', gap: '8px', fontSize: 14 }}>
					{changes.map((change) => (
						<Box key={change.field} sx={{ display: 'flex', gap: '12px' }}>
							<Box component="dt" sx={{ flex: '0 0 130px', color: DESK.muted }}>
								{change.field}
							</Box>
							<Box component="dd" sx={{ m: 0, minWidth: 0, overflowWrap: 'anywhere' }}>
								{change.from && (
									<Box component="span" sx={{ color: DESK.faint }}>
										{change.from} →{' '}
									</Box>
								)}
								<b>{change.to}</b>
							</Box>
						</Box>
					))}
				</Box>
				{notesOf(form, service, category.categories, category.is_active).map((note) => (
					<Box
						key={note}
						sx={{ p: '10px 12px', borderRadius: '10px', bgcolor: DESK.primarySoft, fontSize: 13 }}
					>
						{note}
					</Box>
				))}
			</DeskDialog>

			<DeskDialog
				open={asking === 'delete'}
				title="Delete this service?"
				body={`${service?.label} is removed for good. It has never been booked.`}
				okLabel="Delete"
				danger
				busy={busy}
				onClose={() => setAsking(null)}
				onOk={() => service && void run(() => deleteService(service.id), `${service.label} deleted`)}
			/>
		</>
	)
}
