// src/features/account/settingsConfig.ts
//
// What the Settings screen shows for each role: the same wording and groups as the app's Settings screen. The notification
// switches and the language only change on screen for now (nothing is saved: there is no server side for them yet),
// except the ICU care partner's "Bed update reminders".

export interface SettingsToggle {
	key: string
	title: string
	subtitle: string
	defaultOn: boolean
}

export interface SettingsConfig {
	toggles: SettingsToggle[]
	privacySubtitle: string
	/** The message of the delete-account window. An account is soft-deleted: nothing is erased, login is blocked. */
	deleteMessage: string
}

const DELETE_NOTE = 'Your records are kept for legal and medical reasons, but you won’t be able to log in again.'

export const SETTINGS_CONFIG: Record<'patient' | 'doctor' | 'icu', SettingsConfig> = {
	patient: {
		toggles: [
			{
				key: 'remind',
				title: 'Appointment & visit reminders',
				subtitle: 'Before doctor visits, home visits and lab pickups',
				defaultOn: true,
			},
			{
				key: 'reports',
				title: 'Reports ready',
				subtitle: 'When lab reports and prescriptions arrive',
				defaultOn: true,
			},
			{ key: 'tips', title: 'Health tips & articles', subtitle: 'Occasional wellness reads', defaultOn: false },
			{ key: 'offers', title: 'Offers', subtitle: 'Discounts on labs and consultations', defaultOn: false },
		],
		privacySubtitle: 'Who can see your health records',
		deleteMessage: `This closes your account and the family members you manage. ${DELETE_NOTE}`,
	},
	doctor: {
		toggles: [
			{
				key: 'requests',
				title: 'Appointment requests',
				subtitle: 'New bookings and reschedules',
				defaultOn: true,
			},
			{
				key: 'questions',
				title: 'Patient questions',
				subtitle: 'When patients ask you something',
				defaultOn: true,
			},
			{ key: 'news', title: 'Karolahealth updates', subtitle: 'New features and tips', defaultOn: false },
		],
		privacySubtitle: 'What patients can see on your profile',
		deleteMessage: `This closes your account and removes you from search. ${DELETE_NOTE}`,
	},
	icu: {
		toggles: [
			{
				key: 'reminders',
				title: 'Bed update reminders',
				subtitle: 'When your numbers are getting old',
				defaultOn: true,
			},
			{ key: 'news', title: 'Karolahealth updates', subtitle: 'New features and tips', defaultOn: false },
		],
		privacySubtitle: 'What families can see about your hospital',
		deleteMessage: `This closes your account and removes your hospital from Find ICU beds. ${DELETE_NOTE}`,
	},
}

export const LANGUAGE_CHOICES = ['English', 'हिन्दी', 'ಕನ್ನಡ', 'தமிழ்', 'മലയാളം']
