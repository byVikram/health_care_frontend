// The service drawer's form: what is typed, what is wrong with it, what changed and what to send.
import type { Service, ServiceInput, SubCategory } from './types'

export interface ServiceForm {
	category_id: string
	label: string
	price: string
	mrp: string
	duration_mins: string
	about_service: string
	included: string
	image_url: string
	is_active: boolean
}

export const money = (value: number) => `₹${value.toLocaleString('en-IN')}`

export const formOf = (service: Service | null, categoryId: string): ServiceForm => ({
	category_id: service?.category_id ?? categoryId,
	label: service?.label ?? '',
	price: service ? String(service.price) : '',
	mrp: service?.mrp ? String(service.mrp) : '',
	duration_mins: String(service?.duration_mins ?? 30),
	about_service: service?.about_service ?? '',
	included: (service?.whats_included ?? []).join('\n'),
	image_url: service?.image_url ?? '',
	is_active: service?.is_active ?? true,
})

export const problemWith = (form: ServiceForm): string | null => {
	if (!form.label.trim()) return 'Enter the service name.'
	if (!form.category_id) return 'Choose a sub-category.'
	if (!(Number(form.price) > 0)) return 'Enter the price the patient pays.'
	if (form.mrp.trim() && !(Number(form.mrp) > Number(form.price)))
		return 'The list price should be higher than the price.'
	const minutes = Number(form.duration_mins)
	if (!Number.isInteger(minutes) || minutes < 5 || minutes > 720) return 'Duration is between 5 and 720 minutes.'
	return null
}

const linesOf = (text: string) =>
	text
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)

export const inputOf = (form: ServiceForm, service: Service | null): ServiceInput => ({
	category_id: form.category_id,
	label: form.label.trim(),
	price: Number(form.price),
	mrp: form.mrp.trim() ? Number(form.mrp) : null,
	duration_mins: Number(form.duration_mins),
	about_service: form.about_service.trim(),
	whats_included: linesOf(form.included),
	...(form.image_url !== (service?.image_url ?? '') ? { image_url: form.image_url } : {}),
	is_active: form.is_active,
})

export interface Change {
	field: string
	/** Empty for a new service. */
	from: string
	to: string
}

/** What the confirmation window lists before anything is saved. */
export const changesOf = (form: ServiceForm, service: Service | null, groups: SubCategory[]): Change[] => {
	const nameOf = (id: string | null) => groups.find((g) => g.id === id)?.label ?? '—'
	const rows = (values: ServiceForm): [string, string][] => [
		['Name', values.label.trim()],
		['Sub-category', nameOf(values.category_id)],
		['Price', money(Number(values.price))],
		['List price', values.mrp.trim() ? money(Number(values.mrp)) : 'None'],
		['Duration', `${values.duration_mins} min`],
		['Description', values.about_service.trim() || 'None'],
		['What’s included', linesOf(values.included).join(', ') || 'None'],
		['Image', values.image_url ? values.image_url.split('/').pop()! : 'None'],
		['Patients can see it', values.is_active ? 'Yes' : 'No'],
	]
	const after = rows(form)
	if (!service) return after.filter(([, to]) => to !== 'None').map(([field, to]) => ({ field, from: '', to }))
	const before = rows(formOf(service, form.category_id))
	return after
		.map(([field, to], i) => ({ field, from: before[i][1], to }))
		.filter((change) => change.from !== change.to)
}

/** What saving will mean for patients, said in the confirmation window. */
export const notesOf = (
	form: ServiceForm,
	service: Service | null,
	groups: SubCategory[],
	categoryVisible: boolean
): string[] => {
	if (!service) {
		if (!form.is_active) return ['It stays hidden from patients until you turn it on.']
		return categoryVisible
			? ['Patients can book it as soon as you add it.']
			: ['It stays hidden from patients until its category is visible.']
	}
	const notes: string[] = []
	if (Number(form.price) !== service.price) {
		notes.push('The new price applies to new bookings only. Existing bookings keep the price they were booked at.')
	}
	if (form.category_id !== service.category_id) {
		const name = groups.find((g) => g.id === form.category_id)?.label
		notes.push(`Patients will find it under ${name} from now on.`)
	}
	if (service.is_active && !form.is_active) {
		notes.push('Patients can’t book it until you turn it back on. Existing bookings still go ahead.')
		if (service.package_count) notes.push(packagesNote(service.package_count))
	}
	return notes
}

export const packagesNote = (count: number) =>
	count === 1
		? 'The package that includes it is hidden too.'
		: `The ${count} packages that include it are hidden too.`
