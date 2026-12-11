// src/features/bookings/prescriptionOrders.ts
//
// What a click on a "Needs your action" row does (My bookings): fetch what the doctor prescribed for THAT booking, put it in the existing
// cart and open the cart page. Nothing is redesigned: the lab cart is LabCartPage fed by the same `labBooking` store the manual flow uses,
// so a patient who then edits, adds or removes tests, picks a lab and books does exactly what they would after adding them by hand.
// The same steps as the mobile app's prescriptionOrders.ts.
//
//   orderPrescribedLabTests    -> tests / packages go into the lab cart, then the cart page (ROUTES.LAB.CART) opens.
//   orderPrescribedMedicines   -> there is no medicine cart on the web (medicines go through LabStack and ordering is not built):
//                                 says so. When the medicine cart exists, this is the one place to fill it from `PrescribedMedicine[]`.

import { toast } from 'react-toastify'
import { ROUTES } from '../../constants/routes'
import { MAX_LAB_ITEMS, labBooking } from '../lab/labBookingStore'
import { toLabItem } from '../lab/labCatalogue'
import { fetchCatalogueItem } from '../lab/labService'
import { getPrescriptionAction } from './prescriptionActionsService'

const joinNames = (names: string[]) =>
	names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ')

/** Puts the booking's prescribed tests and packages in the lab cart and opens it. Resolves true when the cart was opened. */
export async function orderPrescribedLabTests(navigate: (to: string) => void, appointmentId: string): Promise<boolean> {
	let prescription
	try {
		// Fresh from the server: what is still to order, in case something was booked since the list was loaded.
		prescription = await getPrescriptionAction(appointmentId)
	} catch {
		toast.error('Couldn’t open your prescription. Please try again.')
		return false
	}

	const prescribed = prescription.lab.items
	if (prescribed.length === 0) {
		toast.info('The tests from this prescription are already booked.')
		return false
	}

	// The cart looks an item up by its id in the catalogue cache, so each one is read (and cached) before it is added.
	const loaded = await Promise.allSettled(
		prescribed.map(async (item) => {
			const detail = await fetchCatalogueItem(item.kind, item.lab_catalogue_item_id)
			return toLabItem(detail, detail).id
		})
	)
	const ids = loaded.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
	if (ids.length === 0) {
		toast.error('Couldn’t add the tests. Please check your connection and try again.')
		return false
	}

	// The cart is for one person: tests picked earlier for someone else, or an order already placed, are not carried into this one.
	const patientKey = prescription.patient?.public_id ?? 'self'
	const current = labBooking.get()
	if (current.order || (current.cart.length > 0 && current.patientKey !== patientKey)) labBooking.startOver()
	labBooking.set({ patientKey })

	// The cart holds at most MAX_LAB_ITEMS: what does not fit is named below (addItem alone would drop it with a generic toast).
	const fitting: string[] = []
	const overflowNames: string[] = []
	const failedNames: string[] = []
	prescribed.forEach((item, i) => {
		const result = loaded[i]
		if (result.status !== 'fulfilled') {
			failedNames.push(item.item_name)
			return
		}
		const inCart = labBooking.get().cart.includes(result.value) || fitting.includes(result.value)
		if (inCart) return
		if (labBooking.get().cart.length + fitting.length < MAX_LAB_ITEMS) fitting.push(result.value)
		else overflowNames.push(item.item_name)
	})
	fitting.forEach((id) => labBooking.addItem(id))

	const notAdded = [...failedNames, ...overflowNames, ...prescription.lab.not_available]
	if (notAdded.length > 0) {
		toast.info(
			`${notAdded.length === 1 ? '1 test' : `${notAdded.length} tests`} couldn’t be added (${joinNames(notAdded)}): add ${
				notAdded.length === 1 ? 'it' : 'them'
			} from the catalogue if you need.`
		)
	}
	navigate(ROUTES.LAB.CART)
	return true
}

/** Medicines: no cart page exists yet (see the top of this file). */
export function orderPrescribedMedicines(): boolean {
	toast.info('Medicine delivery is coming soon in your area.')
	return false
}
