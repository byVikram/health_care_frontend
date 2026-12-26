// src/features/dashboard/careImages.ts
//
// The pictures of the landing page's "Find a doctor" cards: a photo per speciality, an illustration per symptom. The backend sends no
// The server's own picture (`image_url`, a CDN link) is used when the row has one. Otherwise the picture is picked from the wording of
// the label / icon_key (the same pictures the All specialities and symptoms pages use). Nothing matching gives undefined and the card
// keeps its icon.
import { HOME_SYMPTOM_ICONS } from './symptomCardData'
import cardiologist from '../../assets/specialties/cardiologist.webp'
import dentist from '../../assets/specialties/dentist.webp'
import dermatologist from '../../assets/specialties/dermatologist.webp'
import endocrinologist from '../../assets/specialties/endocrinologist.webp'
import ent from '../../assets/specialties/ent.webp'
import gastroenterologist from '../../assets/specialties/gastroenterologist.webp'
import gynocologist from '../../assets/specialties/gynocologist.webp'
import nephrologist from '../../assets/specialties/nephrologist.webp'
import neurologist from '../../assets/specialties/neurologist.webp'
import nutrition from '../../assets/specialties/nutrition.webp'
import oncologist from '../../assets/specialties/oncologist.webp'
import ophthalmologist from '../../assets/specialties/ophthalmologist.webp'
import orthopedics from '../../assets/specialties/orthopedics.webp'
import pediatrician from '../../assets/specialties/pediatrician.webp'
import physiotherapist from '../../assets/specialties/physiotherapist.webp'
import psychiatrist from '../../assets/specialties/psychiatrist.webp'
import pulmonologist from '../../assets/specialties/pulmonologist.webp'
import rheumatologist from '../../assets/specialties/rheumatologist.webp'
import urologist from '../../assets/specialties/urologist.webp'

const SPECIALITY_PICTURES: [RegExp, string][] = [
	[/cardio|heart/, cardiologist],
	[/dent|tooth|teeth/, dentist],
	[/derma|skin|hair/, dermatologist],
	[/endocr|diabet|thyroid/, endocrinologist],
	[/\bent\b|ear|nose|throat/, ent],
	[/gastro|digest|stomach/, gastroenterologist],
	[/gyn|obstet|women/, gynocologist],
	[/nephro|kidney/, nephrologist],
	[/neuro|brain/, neurologist],
	[/nutrition|diet/, nutrition],
	[/onco|cancer/, oncologist],
	[/ophthal|eye/, ophthalmologist],
	[/ortho|bone|joint/, orthopedics],
	[/pedia|paedia|child/, pediatrician],
	[/physio/, physiotherapist],
	[/psych|mental/, psychiatrist],
	[/pulmo|lung|respir/, pulmonologist],
	[/rheum/, rheumatologist],
	[/uro/, urologist],
]

export function specialityPicture(label: string, iconKey?: string | null, imageUrl?: string | null): string | undefined {
	if (imageUrl) return imageUrl
	const text = `${label} ${iconKey ?? ''}`.toLowerCase()
	return SPECIALITY_PICTURES.find(([pattern]) => pattern.test(text))?.[1]
}

const SYMPTOM_BY_WORDS: [RegExp, string][] = [
	[/acne|pimple|skin/, 'acne'],
	[/child|baby/, 'child'],
	[/cough|cold|fever/, 'cough'],
	[/depress|anxiety/, 'depression'],
	[/pregnan|period/, 'pregnancy'],
	[/performance|bed/, 'performance'],
]

export function symptomPicture(label: string, iconKey?: string | null, imageUrl?: string | null): string | undefined {
	if (imageUrl) return imageUrl
	const own = iconKey ? HOME_SYMPTOM_ICONS[iconKey] : undefined
	if (own) return own
	const text = label.toLowerCase()
	const key = SYMPTOM_BY_WORDS.find(([pattern]) => pattern.test(text))?.[1]
	return key ? HOME_SYMPTOM_ICONS[key] : undefined
}
