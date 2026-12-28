// src/features/admin/categories/CategoriesPage.tsx
//
// What patients can book at home: the categories on the left, and for the chosen one its visibility, its
// sub-categories and its services with their prices.
import { Box, Skeleton } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import AppSwitch from '../../../components/common/Switch/AppSwitch'
import DataTable, { type DataColumn } from '../../../components/common/Table/DataTable'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BUTTON, CAPS, CARD } from '../verification/consoleStyles'
import {
	deleteSubCategory,
	getCategory,
	listCategories,
	saveCategory,
	saveSubCategory,
	showCategory,
	updateService,
} from './categoriesService'
import NameDialog from './NameDialog'
import ServiceDrawer from './ServiceDrawer'
import { money, packagesNote } from './serviceForm'
import type { CategoryDetail, CategorySummary, Service, SubCategory } from './types'

const PLAIN = { ...BUTTON, height: 40, px: '14px', fontSize: 14, fontWeight: 700 }
const MAIN = { ...PLAIN, bgcolor: DESK.primary, borderColor: DESK.primary, color: DESK.raised }

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

type Editing =
	| { kind: 'category'; current: CategoryDetail | null }
	| { kind: 'group'; current: SubCategory | null }
	| { kind: 'service'; current: Service | null }

export default function CategoriesPage() {
	const [params, setParams] = useSearchParams()
	const [list, setList] = useState<CategorySummary[] | null>(null)
	const [detail, setDetail] = useState<CategoryDetail | null>(null)
	const [groupId, setGroupId] = useState('')
	const [editing, setEditing] = useState<Editing | null>(null)
	const [failed, setFailed] = useState(false)
	const [version, setVersion] = useState(0)

	const chosen = params.get('category') || list?.[0]?.id || ''
	const reload = useCallback(() => setVersion((v) => v + 1), [])

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const rows = await listCategories()
				if (!stale) setList(rows)
			} catch {
				if (!stale) setFailed(true)
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [version])

	useEffect(() => {
		if (!chosen) return
		let stale = false
		const load = async () => {
			try {
				const found = await getCategory(chosen)
				if (!stale) setDetail(found)
			} catch {
				if (!stale) setFailed(true)
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [chosen, version])

	const pick = (id: string) => {
		setGroupId('')
		setParams({ category: id }, { replace: true })
	}

	// the one on screen may still be the previous category while the chosen one loads
	const shown = detail && detail.id === chosen ? detail : null
	const group = shown?.categories.find((g) => g.id === groupId) ?? null
	const services = shown?.services.filter((s) => !group || s.category_id === group.id) ?? []

	const toggle = async (action: () => Promise<unknown>, done: string) => {
		try {
			await action()
			toast.success(done)
			reload()
		} catch {
			// the request layer has already said why
		}
	}

	const flipCategory = (category: CategoryDetail, on: boolean) =>
		toggle(
			() => showCategory(category.id, on),
			on
				? `${category.label} is visible to patients`
				: `${category.label} hidden from patients · Existing bookings still go ahead`
		)

	const flipService = (service: Service, on: boolean) =>
		toggle(
			() => updateService(service.id, { is_active: on }),
			on
				? `${service.label} is visible to patients`
				: `${service.label} hidden from patients · Existing bookings still go ahead${
						service.package_count ? `. ${packagesNote(service.package_count)}` : ''
					}`
		)

	const addService = () => {
		if (!shown?.categories.length) toast.info('Add a sub-category first: every service sits in one.')
		else setEditing({ kind: 'service', current: null })
	}

	const columns: DataColumn<Service>[] = [
		{
			key: 'service',
			header: 'SERVICE',
			render: (s) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700 }}>
					<Box
						aria-hidden="true"
						sx={{
							flexShrink: 0,
							width: 40,
							height: 30,
							borderRadius: '6px',
							overflow: 'hidden',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							fontSize: 13,
						}}
					>
						{s.image_url ? (
							<Box
								component="img"
								src={s.image_url}
								alt=""
								sx={{ width: 1, height: 1, objectFit: 'cover' }}
							/>
						) : (
							s.label.charAt(0)
						)}
					</Box>
					{s.label}
				</Box>
			),
		},
		{
			key: 'group',
			header: 'SUB-CATEGORY',
			render: (s) => shown?.categories.find((g) => g.id === s.category_id)?.label ?? '—',
		},
		{
			key: 'price',
			header: 'PRICE',
			render: (s) => (
				<Box sx={{ display: 'flex', flexDirection: 'column' }}>
					<b>{money(s.price)}</b>
					{s.mrp ? (
						<Box component="s" sx={{ fontSize: 12, color: DESK.faint }}>
							{money(s.mrp)}
						</Box>
					) : null}
				</Box>
			),
		},
		{ key: 'duration', header: 'DURATION', render: (s) => `${s.duration_mins} min` },
		{ key: 'bookings', header: 'BOOKINGS', render: (s) => s.bookings },
		{
			key: 'live',
			header: 'LIVE',
			render: (s) => (
				<AppSwitch
					checked={s.is_active}
					onChange={(_, on) => void flipService(s, on)}
					slotProps={{ input: { 'aria-label': `${s.label} live` } }}
				/>
			),
		},
		{
			key: 'edit',
			header: '',
			align: 'right',
			render: (s) => (
				<Box
					component="button"
					type="button"
					aria-label={`Edit ${s.label}`}
					title={`Edit ${s.label}`}
					onClick={() => setEditing({ kind: 'service', current: s })}
					sx={{ ...BUTTON, width: 34, height: 34 }}
				>
					<DeskIcon d={DESK_ICONS.edit} size={15} />
				</Box>
			),
		},
	]

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'flex-end',
					justifyContent: 'space-between',
					gap: 2,
				}}
			>
				<Box>
					<Box component="h1" sx={{ m: 0, fontSize: 26, lineHeight: '32px', fontWeight: 800 }}>
						Ancillary categories
					</Box>
					<Box component="p" sx={{ m: '4px 0 0', fontSize: 14, color: DESK.muted }}>
						Services patients can book at home and their prices.
					</Box>
				</Box>
				<Box
					component="button"
					type="button"
					onClick={() => setEditing({ kind: 'category', current: null })}
					sx={PLAIN}
				>
					Add category
				</Box>
			</Box>

			{failed && (
				<Box sx={{ ...CARD, p: '18px', fontSize: 14 }}>
					The catalogue could not be loaded.{' '}
					<Box
						component="button"
						type="button"
						onClick={() => {
							setFailed(false)
							reload()
						}}
						sx={{ ...PLAIN, height: 32 }}
					>
						Try again
					</Box>
				</Box>
			)}

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', md: '280px minmax(0, 1fr)' },
					gap: '16px',
					alignItems: 'start',
				}}
			>
				<Box
					component="nav"
					aria-label="Categories"
					sx={{ ...CARD, p: '8px', display: 'flex', flexDirection: 'column', gap: '2px' }}
				>
					{!list && <Skeleton height={220} />}
					{list?.map((c) => (
						<Box
							key={c.id}
							component="button"
							type="button"
							aria-current={c.id === chosen || undefined}
							onClick={() => pick(c.id)}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								p: '10px 12px',
								border: 0,
								borderRadius: '10px',
								bgcolor: c.id === chosen ? DESK.primarySoft : 'transparent',
								color: DESK.ink,
								font: 'inherit',
								textAlign: 'left',
								cursor: 'pointer',
							}}
						>
							<Box component="span" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
								<Box component="span" sx={{ fontSize: 14, fontWeight: 700 }}>
									{c.label}
								</Box>
								<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
									{count(c.category_count, 'group')} · {count(c.service_count, 'service')} ·{' '}
									{count(c.provider_count, 'provider')}
								</Box>
							</Box>
							<Box
								component="span"
								role="img"
								aria-label={c.is_active ? 'Visible to patients' : 'Hidden from patients'}
								sx={{
									flexShrink: 0,
									width: 8,
									height: 8,
									borderRadius: '50%',
									bgcolor: c.is_active ? DESK.success : DESK.fainter,
								}}
							/>
						</Box>
					))}
				</Box>

				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
					{!shown && !failed && <Skeleton variant="rounded" height={280} />}
					{shown && (
						<>
							<Box
								sx={{
									...CARD,
									p: '18px',
									display: 'flex',
									flexWrap: 'wrap',
									alignItems: 'center',
									gap: '12px',
								}}
							>
								<Box sx={{ flex: '1 1 240px' }}>
									<Box component="h2" sx={{ m: 0, fontSize: 20, fontWeight: 800 }}>
										{shown.label}
									</Box>
									<Box component="p" sx={{ m: '2px 0 0', fontSize: 13, color: DESK.muted }}>
										{shown.description || 'No description yet.'}
									</Box>
								</Box>
								<Box
									component="label"
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										fontSize: 13,
										fontWeight: 700,
										color: DESK.muted,
									}}
								>
									Visible to patients
									<AppSwitch
										checked={shown.is_active}
										onChange={(_, on) => void flipCategory(shown, on)}
									/>
								</Box>
								<Box
									component="button"
									type="button"
									onClick={() => setEditing({ kind: 'category', current: shown })}
									sx={PLAIN}
								>
									Edit
								</Box>
							</Box>

							<Box sx={{ ...CARD, p: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
								<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
									<Box sx={{ flex: '1 1 240px' }}>
										<Box component="h3" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
											Sub-categories
										</Box>
										<Box component="p" sx={{ m: '2px 0 0', fontSize: 13, color: DESK.muted }}>
											Patients browse services under these groups. Every service is in one.
										</Box>
									</Box>
									<Box
										component="button"
										type="button"
										onClick={() => setEditing({ kind: 'group', current: null })}
										sx={PLAIN}
									>
										Add sub-category
									</Box>
								</Box>
								<Box
									sx={{
										display: 'grid',
										gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
										gap: '10px',
									}}
								>
									{shown.categories.map((g) => (
										<Box
											key={g.id}
											component="button"
											type="button"
											aria-pressed={g.id === groupId}
											onClick={() => setGroupId(g.id === groupId ? '' : g.id)}
											sx={{
												display: 'flex',
												flexDirection: 'column',
												gap: '4px',
												p: '12px 14px',
												borderRadius: '12px',
												border: `1.5px solid ${g.id === groupId ? DESK.primary : DESK.line}`,
												bgcolor: g.id === groupId ? DESK.primaryTint : DESK.raised,
												color: DESK.ink,
												font: 'inherit',
												textAlign: 'left',
												cursor: 'pointer',
											}}
										>
											<Box
												component="span"
												sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}
											>
												<Box component="b" sx={{ fontSize: 14 }}>
													{g.label}
												</Box>
												<Box component="span" sx={{ ...CAPS, color: DESK.primary }}>
													{g.service_count}
												</Box>
											</Box>
											<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
												{g.description || g.group}
											</Box>
										</Box>
									))}
									{!shown.categories.length && (
										<Box sx={{ fontSize: 13, color: DESK.muted }}>
											None yet. Add one, then its services.
										</Box>
									)}
								</Box>
							</Box>

							<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
								<Box component="h3" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
									{group ? group.label : 'All services'}
								</Box>
								{group && (
									<>
										<Box
											component="button"
											type="button"
											onClick={() => setGroupId('')}
											sx={{ ...PLAIN, height: 30, fontSize: 13 }}
										>
											Show all services ×
										</Box>
										<Box
											component="button"
											type="button"
											onClick={() => setEditing({ kind: 'group', current: group })}
											sx={{ ...PLAIN, height: 30, fontSize: 13 }}
										>
											Edit sub-category
										</Box>
									</>
								)}
								<Box sx={{ flexGrow: 1 }} />
								<Box component="button" type="button" onClick={addService} sx={MAIN}>
									Add service
								</Box>
							</Box>
							<DataTable
								columns={columns}
								rows={services}
								rowKey={(s) => s.id}
								emptyText="No services here yet."
							/>
						</>
					)}
				</Box>
			</Box>

			{editing?.kind === 'category' && (
				<NameDialog
					title={editing.current ? 'Edit category' : 'Add category'}
					sub={editing.current ? undefined : 'It stays hidden from patients until you turn it on.'}
					okLabel={editing.current ? 'Save' : 'Add category'}
					label={editing.current?.label}
					description={editing.current?.description}
					maxDescription={300}
					onClose={() => setEditing(null)}
					onSave={async (input) => {
						const saved = await saveCategory(input, editing.current?.id)
						toast.success(editing.current ? 'Category saved' : `${saved.label} added`)
						pick(saved.id)
						reload()
					}}
				/>
			)}

			{editing?.kind === 'group' && shown && (
				<NameDialog
					title={editing.current ? 'Edit sub-category' : 'Add sub-category'}
					sub={shown.label}
					okLabel={editing.current ? 'Save' : 'Add sub-category'}
					label={editing.current?.label}
					description={editing.current?.description}
					maxDescription={200}
					onClose={() => setEditing(null)}
					onSave={async (input) => {
						await saveSubCategory(shown.id, input, editing.current?.id)
						toast.success(editing.current ? 'Sub-category saved' : `${input.label} added`)
						reload()
					}}
					onDelete={
						editing.current && !editing.current.service_count
							? async () => {
									await deleteSubCategory(editing.current!.id)
									toast.success('Sub-category deleted')
									setGroupId('')
									reload()
								}
							: undefined
					}
				/>
			)}

			{editing?.kind === 'service' && shown && (
				<ServiceDrawer
					category={shown}
					service={editing.current}
					groupId={group?.id ?? ''}
					onClose={() => setEditing(null)}
					onSaved={() => {
						setEditing(null)
						reload()
					}}
				/>
			)}
		</Box>
	)
}
