// src/utils/regex.ts
//
// Every pattern and small pure helper that decides whether text typed by a user is acceptable (email, mobile number, PIN code,
// names, medicine names, OTP digits). Forms import from here; each form keeps its own messages, except the ones repeated in several
// forms, which are exported below. Formatting, parsing and sanitising patterns stay next to the code that uses them.

// -- Email -------------------------------------------------------------------------------------------------------------------------

/** Something@something.something with no spaces and a single @ before the last dot part (profile, register and personal details). */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The looser variant of the contact form: no spaces, but `@` may appear more than once. Kept as it was, so nothing changes there. */
export const CONTACT_EMAIL_REGEX = /^\S+@\S+\.\S+$/

export const EMAIL_ERROR = 'Enter a valid email address'

/** Call with the text already trimmed when the form trims it. */
export const isValidEmail = (value: string) => EMAIL_REGEX.test(value)

/** The contact form's email check (see `CONTACT_EMAIL_REGEX`). */
export const isValidContactEmail = (value: string) => CONTACT_EMAIL_REGEX.test(value)

// -- Mobile number -----------------------------------------------------------------------------------------------------------------

/** Exactly 10 digits starting with 6-9 (login and register). */
export const MOBILE_10_REGEX = /^[6-9]\d{9}$/

/** 10 digits starting with 6-9, optionally with a 91 or +91 prefix (family members, addresses). Spaces and dashes are ignored. */
export const INDIAN_MOBILE_REGEX = /^(\+?91)?[6-9]\d{9}$/

/** Exactly 10 digits, any first digit (the contact page). */
export const TEN_DIGITS_REGEX = /^\d{10}$/

export const MOBILE_ERROR = 'Enter a valid 10-digit mobile number'

/** Login / register number: 10 digits starting with 6-9, nothing else. Call with the text already trimmed. */
export const isValidMobile = (value: string) => MOBILE_10_REGEX.test(value)

/** Indian mobile number with an optional country code; spaces and dashes are allowed. */
export const isValidIndianMobile = (value: string) => INDIAN_MOBILE_REGEX.test(value.replace(/[\s-]/g, ''))

/** Exactly 10 digits (any first digit). */
export const isTenDigits = (value: string) => TEN_DIGITS_REGEX.test(value)

// -- PIN code ----------------------------------------------------------------------------------------------------------------------

/** Six digits (a leading zero is accepted on purpose). */
export const PINCODE_REGEX = /^\d{6}$/

export const isValidPincode = (value: string) => PINCODE_REGEX.test(value)

// -- Names and places --------------------------------------------------------------------------------------------------------------

/** At least one letter (any language). */
export const LETTER_REGEX = /\p{L}/u

/** True when the text has at least one letter (any language), so `12` or `!!` is not a place or medicine name. */
export const hasLetter = (value: string) => LETTER_REGEX.test(value)

/** A person's full name needs at least 2 characters (family member form). */
export const MIN_NAME_LENGTH = 2

export const isValidName = (value: string) => value.trim().length >= MIN_NAME_LENGTH

/** Medicine name characters: letters, digits, spaces and . , - ( ) / % + ' & only. */
export const MEDICINE_NAME_REGEX = /^[\p{L}\p{N} .,\-()/%+'&]+$/u

/** Medicine name: letters, digits, spaces and . , - ( ) / % + ' & only, with at least one letter (not numbers only). */
export const medicineNameError = (value: string): string | null => {
	const v = value.trim()
	if (!v) return 'Enter the medicine name'
	if (!hasLetter(v)) return 'Medicine name must include letters, not only numbers'
	if (!MEDICINE_NAME_REGEX.test(v)) return "Use only letters, numbers, spaces and . , - ( ) / % + ' &"
	return null
}

// -- OTP ---------------------------------------------------------------------------------------------------------------------------

/** One OTP box: empty or a single digit. */
export const OTP_DIGIT_REGEX = /^\d?$/

export const isOtpDigit = (value: string) => OTP_DIGIT_REGEX.test(value)
