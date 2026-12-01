// src/features/doctor/detail/loadDoctorDetail.ts
//
// Loads a doctor's detail page data (GET /api/doctors/:id) with the distance from the person's position: the position cached for the
// session, else the browser's, else the default one (Bengaluru). Shared by the doctor detail page and the favourites view.
import { getBrowserPosition } from '../../../hooks/useCurrentLocation'
import { getDoctorById } from '../doctorService'

export async function loadDoctorDetail(id: string, signal?: AbortSignal) {
	const cachedLat = sessionStorage.getItem('user_lat')
	const cachedLon = sessionStorage.getItem('user_lon')
	let lat = cachedLat ? parseFloat(cachedLat) : undefined
	let lon = cachedLon ? parseFloat(cachedLon) : undefined

	if (lat === undefined || lon === undefined) {
		const here = await getBrowserPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 0 })
		// no position: the default one (Bengaluru)
		lat = here.coords?.latitude ?? 12.9716
		lon = here.coords?.longitude ?? 77.5946
		sessionStorage.setItem('user_lat', lat.toString())
		sessionStorage.setItem('user_lon', lon.toString())
	}

	return getDoctorById(id, lat, lon, signal)
}
