// src/features/patient/personalValidation.ts
//
// The required fields of the patient's Personal details (the ones marked with *), checked before a save. The same rules as the app:
// name, gender and date of birth for everyone; the account holder's email too. A family member also needs the relationship, and
// their own mobile number is optional but must be a valid one when given (a family member has no email on this screen).
import dayjs from 'dayjs'
import type { PatientPersonal } from '../../types/patient'
import { isValidIndianMobile } from './familyMemberForm'

export type PersonalErrors = Partial<
	Record<'name' | 'relation' | 'gender' | 'date_of_birth' | 'email' | 'contact_number', string>
>

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const validatePersonal = (p: PatientPersonal, member: boolean, relation = ''): PersonalErrors => {
	const errors: PersonalErrors = {}
	if (!p.name?.trim()) errors.name = 'Full name is required'
	if (member && !relation) errors.relation = 'Choose how they are related to you'
	if (!p.gender) errors.gender = 'Gender is required'
	if (!p.date_of_birth) errors.date_of_birth = 'Date of birth is required'
	else if (dayjs(p.date_of_birth, 'YYYY-MM-DD').isAfter(dayjs()))
		errors.date_of_birth = 'Date of birth cannot be in the future'
	if (member && p.contact_number?.trim() && !isValidIndianMobile(p.contact_number))
		errors.contact_number = 'Enter a valid 10-digit mobile number'
	if (!member) {
		if (!p.email?.trim()) errors.email = 'Email is required'
		else if (!EMAIL_REGEX.test(p.email.trim())) errors.email = 'Enter a valid email address'
	}
	return errors
}
