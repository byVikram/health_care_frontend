/** A "category" on the page is a home-care specialty; its sub-categories are the service categories. */
export interface CategorySummary {
	id: string
	label: string
	description: string
	/** Patients see it and can book from it. */
	is_active: boolean
	category_count: number
	service_count: number
	provider_count: number
}

export interface SubCategory {
	id: string
	label: string
	description: string
	/** The clinical group it sits under, where it has one. */
	group: string | null
	service_count: number
}

export interface Service {
	id: string
	category_id: string | null
	label: string
	price: number
	/** List price, shown struck through. */
	mrp: number | null
	duration_mins: number
	about_service: string
	whats_included: string[]
	image_url: string | null
	is_active: boolean
	/** How many bookings it is on; one that is on a booking cannot be deleted. */
	bookings: number
	package_count: number
}

export interface CategoryDetail extends CategorySummary {
	categories: SubCategory[]
	services: Service[]
}

export interface ServiceInput {
	category_id: string
	label: string
	price: number
	mrp: number | null
	duration_mins: number
	about_service: string
	whats_included: string[]
	/** Only sent when it changed ('' removes it). */
	image_url?: string
	is_active: boolean
}
