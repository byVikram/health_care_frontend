// The signed-in partner's hospital, handed by IcuPartnerLayout to every partner page.
import { useOutletContext } from 'react-router-dom'
import type { MyIcuHospital } from '../../../services/icuService'

export type IcuPartnerContext = {
	hospital: MyIcuHospital
	/** Every save returns the hospital as it is now. */
	setHospital: (hospital: MyIcuHospital) => void
}

export const useIcuHospital = () => useOutletContext<IcuPartnerContext>()

export function listingState(hospital: MyIcuHospital): { label: string; live: boolean } {
	if (!hospital.is_complete) return { label: 'Finish your hospital details', live: false }
	if (hospital.verification_status === 'rejected') return { label: 'Application rejected', live: false }
	if (hospital.verification_status === 'changes_requested') return { label: 'Changes requested', live: false }
	if (hospital.verification_status !== 'approved') return { label: 'Waiting for verification', live: false }
	if (!hospital.is_listed) return { label: 'Add your free beds to go live', live: false }
	return { label: 'Listing live', live: true }
}
