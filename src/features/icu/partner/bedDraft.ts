// The partner's bed numbers as the two beds pages use them: one number per bed type.
import type { BedType, MyIcuHospital } from '../../../services/icuService'
import { BED_TYPES } from '../icuFormat'

export const bedsOf = (hospital: MyIcuHospital): Record<BedType, number> =>
	Object.fromEntries(
		BED_TYPES.map((type) => [type, hospital.beds.find((bed) => bed.type === type)?.free ?? 0])
	) as Record<BedType, number>
