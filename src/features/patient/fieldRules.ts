// src/features/patient/fieldRules.ts
//
// Text rules shared by the patient forms (the same as the mobile app and the server): a place or medicine name needs a letter.

/** True when the text has at least one letter (any language), so `12` or `!!` is not a place or medicine name. */
export const hasLetter = (value: string) => /\p{L}/u.test(value)

/** Medicine name: letters, digits, spaces and . , - ( ) / % + ' & only, with at least one letter (not numbers only). */
export const medicineNameError = (value: string): string | null => {
	const v = value.trim()
	if (!v) return 'Enter the medicine name'
	if (!hasLetter(v)) return 'Medicine name must include letters, not only numbers'
	if (!/^[\p{L}\p{N} .,\-()/%+'&]+$/u.test(v)) return "Use only letters, numbers, spaces and . , - ( ) / % + ' &"
	return null
}
