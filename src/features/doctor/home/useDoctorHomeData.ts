// src/features/doctor/home/useDoctorHomeData.ts
//
// Everything the Doctor Dashboard V2 reads about the doctor's day, in one hook: the clinics, today's appointments (for every clinic and
// video; the page narrows them by the chosen clinic in the browser, so switching never refetches), the booking requests waiting and the
// open public questions. Each part fails on its own: one broken call never blanks the rest. `refresh()` reads everything again.
import { useCallback, useEffect, useState } from 'react'
import type { Appointment } from '../../../types/appointment'
import type { Referral } from '../../../types/referral'
import {
	getAllAppointments,
	getMyClinics,
	getReferralsByAppointment,
	type DoctorClinic,
} from '../../schedule/scheduleService'
import { isRequestLike } from '../../schedule/scheduleUtils'
import { getDoctorStatus, type DoctorStatusResponse } from '../doctorService'
import { getOpenQuestions, type OpenQuestions } from './homeService'

export interface DoctorHomeData {
	clinics: DoctorClinic[]
	/** Today's appointments; null until they are read. */
	todayRows: Appointment[] | null
	todayFailed: boolean
	/** The doctor's standing referrals by appointment (null: could not be read). */
	referred: Record<string, Referral> | null
	/** Booking requests waiting (new requests and patients' reschedule requests). */
	requests: Appointment[]
	requestsLoaded: boolean
	requestsFailed: boolean
	questions: OpenQuestions | null
	questionsFailed: boolean
	status: DoctorStatusResponse['data'] | null
	refresh: () => void
	/** Shows a new status on one of today's appointments without reading anything again. */
	setAppointmentStatus: (id: string, label: string) => void
}

export default function useDoctorHomeData(todayIso: string): DoctorHomeData {
	const [refreshKey, setRefreshKey] = useState(0)
	const [clinics, setClinics] = useState<DoctorClinic[]>([])
	const [todayRows, setTodayRows] = useState<Appointment[] | null>(null)
	const [todayFailed, setTodayFailed] = useState(false)
	const [referred, setReferred] = useState<Record<string, Referral> | null>(null)
	const [requests, setRequests] = useState<Appointment[]>([])
	const [requestsLoaded, setRequestsLoaded] = useState(false)
	const [requestsFailed, setRequestsFailed] = useState(false)
	const [questions, setQuestions] = useState<OpenQuestions | null>(null)
	const [questionsFailed, setQuestionsFailed] = useState(false)
	const [status, setStatus] = useState<DoctorStatusResponse['data'] | null>(null)

	const refresh = useCallback(() => setRefreshKey((k) => k + 1), [])

	// An action just gave an appointment a new status: show it at once, no re-read (the row's chip and button follow from the status).
	const setAppointmentStatus = useCallback((id: string, label: string) => {
		setTodayRows(
			(rows) =>
				rows?.map((apt) =>
					apt.id === id
						? { ...apt, status: typeof apt.status === 'string' ? label : { ...apt.status, label } }
						: apt
				) ?? null
		)
	}, [])

	useEffect(() => {
		let cancelled = false
		const run = async () => {
			const [clinicsRes, todayRes, upcomingRes, referralsRes, questionsRes, statusRes] = await Promise.allSettled(
				[
					getMyClinics(),
					getAllAppointments({ appointment_date: todayIso }),
					getAllAppointments({ variant: 'upcoming' }),
					getReferralsByAppointment(),
					getOpenQuestions(3),
					getDoctorStatus(),
				]
			)
			if (cancelled) return

			if (clinicsRes.status === 'fulfilled') setClinics(clinicsRes.value)

			if (todayRes.status === 'fulfilled') {
				setTodayRows(todayRes.value)
				setTodayFailed(false)
			} else {
				// Keep what is on screen after a failed re-read; only a first read leaves the page in its error state.
				setTodayFailed(true)
			}

			const refs = referralsRes.status === 'fulfilled' ? referralsRes.value : null
			setReferred(refs)
			if (upcomingRes.status === 'fulfilled') {
				setRequests(upcomingRes.value.filter(isRequestLike).filter((a) => !refs?.[a.id]))
				setRequestsFailed(false)
			} else {
				setRequestsFailed(true)
			}
			setRequestsLoaded(true)

			if (questionsRes.status === 'fulfilled') {
				setQuestions(questionsRes.value)
				setQuestionsFailed(false)
			} else {
				setQuestionsFailed(true)
			}

			if (statusRes.status === 'fulfilled') setStatus(statusRes.value)
		}
		void run()
		return () => {
			cancelled = true
		}
	}, [todayIso, refreshKey])

	return {
		clinics,
		todayRows,
		todayFailed,
		referred,
		requests,
		requestsLoaded,
		requestsFailed,
		questions,
		questionsFailed,
		status,
		refresh,
		setAppointmentStatus,
	}
}
