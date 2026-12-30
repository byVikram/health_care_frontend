// src/routes/AppRoutes.tsx
import { Routes, Route, Outlet, Navigate, useLocation } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import NotFoundPage from '../components/common/NotFoundPage'
import MainLayout from '../components/layout/MainLayout'
import SidebarLayout from '../components/layout/SidebarLayout'
import NavbarLayout from '../components/layout/NavbarLayout'
import { ROUTES } from '../constants/routes'
import { ADMIN_ROLES, USER_ROLES } from '../constants/constants'

import { useAuth } from '../hooks/useAuth'
import NotificationPermissionPopup from '../components/common/NotificationPermissionPopup'

// Static route components imports
import LoginPage from '../features/auth/LoginPage'
import RegisterPage from '../features/auth/RegisterPage'
import WelcomePage from '../features/auth/WelcomePage'
import DashboardPage from '../features/dashboard/DashboardPage'
import AllSpecialitiesPageV2 from '../features/dashboard/AllSpecialitiesPageV2'
import AllSymptomsPageV2 from '../features/dashboard/AllSymptomsPageV2'
import DashboardPageV2 from '../features/dashboard/DashboardPageV2'
import DoctorHomeV2Page from '../features/doctor/home/DoctorHomeV2Page'
import DoctorDetailPage from '../features/doctor/detail/DoctorDetailPage'
import DoctorSearchPage from '../features/doctor/search/DoctorSearchPage'
import PaymentPage from '../features/appointments/PaymentPage'
import AppointmentConfirmedPage from '../features/appointments/AppointmentConfirmedPage'
import ProfilePage from '../features/profile/ProfilePage'
import ConsultationPage from '../features/consultation/ConsultationPage'
import DoctorAccountDetailsPage from '../features/auth/DoctorAccountDetailsPage'
import PortalPage from '../features/portal/PortalPage'
import MyBookingsPage from '../features/bookings/MyBookingsPage'
import MedicalRecordsPage from '../features/medical-records/MedicalRecordsPage'
import SchedulePage from '../features/schedule/SchedulePage'
import LabBrowsePage from '../features/lab/LabBrowsePage'
import NursingBrowsePage from '../features/nursing/NursingBrowsePage'
import NursingSchedulePage from '../features/nursing/NursingSchedulePage'
import NursingMatchingPage from '../features/nursing/NursingMatchingPage'
import NursingBookedPage from '../features/nursing/NursingBookedPage'
import NursingOrderPage from '../features/nursing/NursingOrderPage'
import CareRoute from '../features/nursing/CareRoute'
import LabCartPage from '../features/lab/LabCartPage'
import LabReviewPage from '../features/lab/LabReviewPage'
import LabBookedPage from '../features/lab/LabBookedPage'
import LabOrderPage from '../features/lab/LabOrderPage'
import LabReportPage from '../features/lab/LabReportPage'
import PatientAppointmentDetailPage from '../features/patient/PatientAppointmentDetailPage'
import AllSpecialitiesPage from '../features/dashboard/AllSpecialitiesPage'
import AllSymptomsPage from '../features/dashboard/AllSymptomsPage'
import FavouriteDoctorsPage from '../features/doctor/favourites/FavouriteDoctorsPage'

// Admin Portal Components
import AdminLoginPage from '../features/admin/auth/AdminLoginPage'
import AdminLayout from '../components/layout/AdminLayout'
import AdminProtectedRoute from './AdminProtectedRoute'
import AdminDashboardPage from '../features/admin/dashboard/DashboardPage'
import AdminVerificationsPage from '../features/admin/pages/AdminVerificationsPage'
import AdminVerificationReviewPage from '../features/admin/pages/AdminVerificationReviewPage'
import DoctorsPage from '../features/admin/doctors/DoctorsPage'
import DoctorRecordPage from '../features/admin/doctors/DoctorRecordPage'
import ProvidersPage from '../features/admin/providers/ProvidersPage'
import ProviderRecordPage from '../features/admin/providers/ProviderRecordPage'
import PatientsPage from '../features/admin/patients/PatientsPage'
import PatientRecordPage from '../features/admin/patients/PatientRecordPage'
import AdminAppointmentsPage from '../features/admin/appointments/AppointmentsPage'
import ActivityLogPage from '../features/admin/activity/ActivityLogPage'
import ContactMessagesPage from '../features/admin/contact/ContactMessagesPage'
import MyProfilePage from '../features/admin/profile/MyProfilePage'
import AdminSpecialitiesPage from '../features/admin/pages/AdminSpecialitiesPage'
import CategoriesPage from '../features/admin/categories/CategoriesPage'
import PostsPage from '../features/admin/posts/PostsPage'
import PostEditorPage from '../features/admin/posts/PostEditorPage'
import AdminCommentsPage from '../features/admin/moderation/CommentsPage'
import AdminReviewsPage from '../features/admin/moderation/ReviewsPage'
import AdEditorPage from '../features/admin/ads/AdEditorPage'
import AdsPage from '../features/admin/ads/AdsPage'
import AdminCommunitiesPage from '../features/admin/moderation/CommunitiesPage'
import AdminCommunityFormPage from '../features/admin/moderation/CommunityFormPage'
import AdminEventsPage from '../features/admin/pages/AdminEventsPage'
import AdminQAPage from '../features/admin/moderation/QuestionsPage'
import AdminsPage from '../features/admin/admins/AdminsPage'
import AdminAncillaryPage from '../features/admin/ancillary-visits/AncillaryVisitsPage'
import AdminOrdersPage from '../features/admin/orders/OrdersPage'
import AdminOrderPage from '../features/admin/orders/OrderPage'

import BlogListPage from '../features/portal/BlogListPage'
import BlogArticlePage from '../features/portal/BlogArticlePage'
import CommunityForumPage from '../features/portal/CommunityForumPage'
import EventDetailsPage from '../features/portal/EventDetailsPage'
import EventsListPage from '../features/portal/EventsListPage'
import ContactPage from '../features/contact/ContactPage'
import AboutPage from '../features/about/AboutPage'
import TermsOfUsePage from '../features/legal/TermsOfUsePage'
import PrivacyPolicyPage from '../features/legal/PrivacyPolicyPage'
import DataSecurityPage from '../features/legal/DataSecurityPage'
import HealthQuestionsPage from '../features/portal/HealthQuestionsPage'
import QuestionDetailPage from '../features/portal/QuestionDetailPage'

// ICU care
import IcuSearchPage from '../features/icu/patient/IcuSearchPage'
import IcuHospitalPage from '../features/icu/patient/IcuHospitalPage'
import IcuPartnerLayout from '../features/icu/partner/IcuPartnerLayout'
import IcuBedsPage from '../features/icu/partner/IcuBedsPage'
import IcuUpdatePage from '../features/icu/partner/IcuUpdatePage'
import IcuProfilePage from '../features/icu/partner/IcuProfilePage'

// Doctor Events
import DoctorEventListPage from '../features/doctor/events/DoctorEventListPage'
import DoctorEventFormPage from '../features/doctor/events/DoctorEventFormPage'

// '/' is the public / patient landing page. A signed-in doctor has their own
// dashboard in the portal, so reaching '/' (a stale history entry, a typed address) sends them there instead.
function HomeRoute() {
	const { accessToken, role } = useAuth()
	const hasOwnDashboard = !!accessToken && !!role && role !== USER_ROLES.PATIENT && !ADMIN_ROLES.includes(role)

	if (accessToken && role === USER_ROLES.ICU) {
		return <Navigate to={ROUTES.ICU.PARTNER_BEDS} replace />
	}
	if (hasOwnDashboard) {
		return <Navigate to={ROUTES.PORTAL.HOME} replace />
	}
	return <DashboardPage />
}

function PublicOrAuthenticatedLayout() {
	const { accessToken } = useAuth()
	const { pathname } = useLocation()

	if (accessToken) {
		return (
			<NavbarLayout showFooter={pathname !== ROUTES.DOCTORS.SEARCH}>
				<Outlet />
			</NavbarLayout>
		)
	}

	return (
		<MainLayout>
			<Outlet />
		</MainLayout>
	)
}

/** The old appointments address (bookmarks, old emails and notifications): on to the page that replaced it, keeping the query (?appointment_id=). */
function AppointmentsRedirect() {
	const { role } = useAuth()
	const { search } = useLocation()
	return <Navigate to={`${role === USER_ROLES.DOCTOR ? ROUTES.SCHEDULE : ROUTES.BOOKINGS}${search}`} replace />
}

/** /admin/ancillary/<booking> used to be a page of its own. */
function OldAncillaryLink() {
	const id = useLocation().pathname.split('/').pop() ?? ''
	return <Navigate to={`${ROUTES.ADMIN.ANCILLARY}?period=all&q=${encodeURIComponent(id)}`} replace />
}

function AuthenticatedNavbarLayout() {
	return (
		<NavbarLayout>
			<Outlet />
		</NavbarLayout>
	)
}

function SidebarProtectedLayout() {
	return (
		<SidebarLayout>
			<Outlet />
		</SidebarLayout>
	)
}

function LoggedInNavbarLayout() {
	return (
		<NavbarLayout>
			<Outlet />
		</NavbarLayout>
	)
}

export default function AppRoutes() {
	const { accessToken } = useAuth()
	const isAuthenticated = !!accessToken

	return (
		<>
			<NotificationPermissionPopup />
			<Routes>
				{/* Public routes */}
				<Route path={ROUTES.AUTH.LOGIN} element={<LoginPage />} />

				<Route path={ROUTES.AUTH.REGISTER} element={<RegisterPage />} />
				<Route path={ROUTES.DOCTOR_ACCOUNT_DETAILS} element={<DoctorAccountDetailsPage />} />
				<Route path={ROUTES.PUBLIC.WELCOME} element={<WelcomePage />} />
				<Route path={ROUTES.PUBLIC.WELCOME_DOCTOR} element={<WelcomePage role="doctor" />} />

				<Route element={<PublicOrAuthenticatedLayout />}>
					<Route path={ROUTES.ROOT} element={<HomeRoute />} />
					<Route path={ROUTES.HOME_V2} element={<DashboardPageV2 />} />
					<Route path={ROUTES.SPECIALITIES_V2} element={<AllSpecialitiesPageV2 />} />
					<Route path={ROUTES.SYMPTOMS_V2} element={<AllSymptomsPageV2 />} />
					{/* "View All" pages of the dashboard: open without logging in; picking a doctor is public too */}
					<Route path={ROUTES.SPECIALITIES} element={<AllSpecialitiesPage />} />
					<Route path={ROUTES.SYMPTOMS} element={<AllSymptomsPage />} />
					<Route path={ROUTES.PUBLIC.HEALTH_QUESTIONS} element={<HealthQuestionsPage />} />
					<Route path={ROUTES.PUBLIC.HEALTH_QUESTION_DETAIL} element={<QuestionDetailPage />} />
					<Route path={ROUTES.PUBLIC.ABOUT} element={<AboutPage />} />
					<Route path={ROUTES.PUBLIC.CONTACT} element={<ContactPage />} />
					<Route path={ROUTES.PUBLIC.TERMS} element={<TermsOfUsePage />} />
					<Route path={ROUTES.PUBLIC.PRIVACY} element={<PrivacyPolicyPage />} />
					<Route path={ROUTES.PUBLIC.DATA_SECURITY} element={<DataSecurityPage />} />
					<Route path={ROUTES.BLOGS.LIST} element={<BlogListPage />} />
					<Route path={ROUTES.BLOGS.DETAIL} element={<BlogArticlePage />} />
					<Route path={ROUTES.COMMUNITIES.LIST} element={<CommunityForumPage />} />
					{/* old links to a group or a post: communities are now links only */}
					<Route
						path={`${ROUTES.COMMUNITIES.LIST}/*`}
						element={<Navigate to={ROUTES.COMMUNITIES.LIST} replace />}
					/>
					{/* Doctors can be browsed without logging in; booking asks for login (DoctorDetailPage) */}
					<Route path={ROUTES.DOCTORS.SEARCH} element={<DoctorSearchPage />} />
					<Route path={ROUTES.DOCTORS.DETAIL} element={<DoctorDetailPage />} />
					{/* Lab tests and home care can be browsed without logging in; booking asks for login (LabBrowseCart, NursingBrowsePage) */}
					<Route path={ROUTES.LAB.HOME} element={<LabBrowsePage />} />
					<Route path={ROUTES.NURSING.HOME} element={<NursingBrowsePage />} />
					{/* ICU beds can be browsed without logging in, like the doctor search */}
					<Route path={ROUTES.ICU.HOME} element={<IcuSearchPage />} />
					<Route path={ROUTES.ICU.HOSPITAL} element={<IcuHospitalPage />} />
					<Route
						path={ROUTES.CARE.HOME}
						element={
							<CareRoute>
								<NursingBrowsePage />
							</CareRoute>
						}
					/>
				</Route>

				{/* Admin Login Route */}
				<Route path={ROUTES.ADMIN.LOGIN} element={<AdminLoginPage />} />

				{/* Admin Protected Routes */}
				<Route element={<AdminProtectedRoute />}>
					<Route element={<AdminLayout />}>
						<Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />
						<Route path={ROUTES.ADMIN.VERIFICATIONS} element={<AdminVerificationsPage />} />
						<Route path={ROUTES.ADMIN.VERIFICATION_REVIEW} element={<AdminVerificationReviewPage />} />
						<Route path={ROUTES.ADMIN.DOCTORS} element={<DoctorsPage />} />
						<Route path={ROUTES.ADMIN.DOCTOR} element={<DoctorRecordPage />} />
						<Route path={ROUTES.ADMIN.PROVIDERS} element={<ProvidersPage />} />
						<Route path={ROUTES.ADMIN.PROVIDER} element={<ProviderRecordPage />} />
						<Route path={ROUTES.ADMIN.PATIENTS} element={<PatientsPage />} />
						<Route path={ROUTES.ADMIN.PATIENT} element={<PatientRecordPage />} />
						<Route path={ROUTES.ADMIN.APPOINTMENTS} element={<AdminAppointmentsPage />} />
						<Route path={ROUTES.ADMIN.AUDITS} element={<ActivityLogPage />} />
						<Route path={ROUTES.ADMIN.CONTACT_MESSAGES} element={<ContactMessagesPage />} />
						<Route path={ROUTES.ADMIN.SPECIALITIES} element={<AdminSpecialitiesPage />} />
						<Route path={ROUTES.ADMIN.ANCILLARY_CATEGORIES} element={<CategoriesPage />} />
						<Route path={ROUTES.ADMIN.BLOGS} element={<PostsPage />} />
						<Route path={ROUTES.ADMIN.BLOG_CREATE} element={<PostEditorPage />} />
						<Route path={ROUTES.ADMIN.BLOG_EDIT} element={<PostEditorPage />} />
						<Route
							path={`${ROUTES.ADMIN.ARTICLES}/*`}
							element={<Navigate to={ROUTES.ADMIN.BLOGS} replace />}
						/>
						<Route path={ROUTES.ADMIN.COMMENTS} element={<AdminCommentsPage />} />
						<Route path={ROUTES.ADMIN.REVIEWS} element={<AdminReviewsPage />} />
						<Route path={ROUTES.ADMIN.ADS} element={<AdsPage />} />
						<Route path={ROUTES.ADMIN.AD_NEW} element={<AdEditorPage />} />
						<Route path={ROUTES.ADMIN.AD_EDIT} element={<AdEditorPage />} />
						<Route path={ROUTES.ADMIN.COMMUNITIES} element={<AdminCommunitiesPage />} />
						<Route path={ROUTES.ADMIN.COMMUNITY_NEW} element={<AdminCommunityFormPage />} />
						<Route path={ROUTES.ADMIN.COMMUNITY_EDIT} element={<AdminCommunityFormPage />} />
						<Route path={ROUTES.ADMIN.EVENTS} element={<AdminEventsPage />} />
						<Route path={ROUTES.ADMIN.QA} element={<AdminQAPage />} />
						<Route path={ROUTES.ADMIN.ADMINS} element={<AdminsPage />} />
						<Route path={ROUTES.ADMIN.PROFILE} element={<MyProfilePage />} />
						<Route path={ROUTES.ADMIN.ANCILLARY} element={<AdminAncillaryPage />} />
						<Route path={ROUTES.ADMIN.LAB_ORDERS} element={<AdminOrdersPage key="lab" kind="lab" />} />
						<Route path={ROUTES.ADMIN.LAB_ORDER} element={<AdminOrderPage key="lab-order" kind="lab" />} />
						<Route
							path={ROUTES.ADMIN.PHARMACY_ORDERS}
							element={<AdminOrdersPage key="pharmacy" kind="pharmacy" />}
						/>
						<Route
							path={ROUTES.ADMIN.PHARMACY_ORDER}
							element={<AdminOrderPage key="pharmacy-order" kind="pharmacy" />}
						/>
						{/* an old link to one booking's page: the visits list, filtered to it */}
						<Route path={ROUTES.ADMIN.ANCILLARY_DETAIL} element={<OldAncillaryLink />} />
					</Route>
				</Route>

				{/* The ICU care partner's own pages, in their own frame (it lets only a partner in) */}
				<Route element={<IcuPartnerLayout />}>
					<Route path={ROUTES.ICU.PARTNER_BEDS} element={<IcuBedsPage />} />
					<Route path={ROUTES.ICU.PARTNER_UPDATE} element={<IcuUpdatePage />} />
					<Route path={ROUTES.ICU.PARTNER_PROFILE} element={<IcuProfilePage />} />
				</Route>

				{/* Protected routes */}
				<Route element={<ProtectedRoute isAuthenticated={isAuthenticated} />}>
					<Route element={<AuthenticatedNavbarLayout />}>
						<Route path={ROUTES.PAYMENT} element={<PaymentPage />} />
						<Route path={ROUTES.APPOINTMENT_CONFIRMED} element={<AppointmentConfirmedPage />} />
					</Route>

					<Route element={<SidebarProtectedLayout />} />

					<Route element={<LoggedInNavbarLayout />}>
						<Route path={ROUTES.PORTAL.HOME} element={<PortalPage />} />
						<Route path={ROUTES.PORTAL.HOME_V2} element={<DoctorHomeV2Page />} />
						<Route path={ROUTES.APPOINTMENTS} element={<AppointmentsRedirect />} />
						<Route path={ROUTES.BOOKINGS} element={<MyBookingsPage />} />
						<Route path={ROUTES.MEDICAL_RECORDS} element={<MedicalRecordsPage />} />
						<Route path={ROUTES.LAB.CART} element={<LabCartPage />} />
						<Route path={ROUTES.LAB.REVIEW} element={<LabReviewPage />} />
						<Route path={ROUTES.LAB.BOOKED} element={<LabBookedPage />} />
						<Route path={ROUTES.LAB.ORDER} element={<LabOrderPage />} />
						<Route path={ROUTES.LAB.REPORT} element={<LabReportPage />} />
						<Route path={ROUTES.NURSING.SCHEDULE} element={<NursingSchedulePage />} />
						<Route path={ROUTES.NURSING.MATCHING} element={<NursingMatchingPage />} />
						<Route path={ROUTES.NURSING.BOOKED} element={<NursingBookedPage />} />
						<Route path={ROUTES.NURSING.ORDER} element={<NursingOrderPage />} />
						<Route
							path={ROUTES.CARE.SCHEDULE}
							element={
								<CareRoute>
									<NursingSchedulePage />
								</CareRoute>
							}
						/>
						<Route
							path={ROUTES.CARE.MATCHING}
							element={
								<CareRoute>
									<NursingMatchingPage />
								</CareRoute>
							}
						/>
						<Route
							path={ROUTES.CARE.BOOKED}
							element={
								<CareRoute>
									<NursingBookedPage />
								</CareRoute>
							}
						/>
						<Route
							path={ROUTES.CARE.ORDER}
							element={
								<CareRoute>
									<NursingOrderPage />
								</CareRoute>
							}
						/>
						<Route path={ROUTES.SCHEDULE} element={<SchedulePage />} />
						<Route path={ROUTES.PORTAL.APPOINTMENT_DETAIL} element={<PatientAppointmentDetailPage />} />
						<Route path={ROUTES.PORTAL.PROFILE} element={<ProfilePage />} />
						<Route path={ROUTES.PORTAL.CONSULTATION} element={<ConsultationPage />} />

						<Route path={ROUTES.PORTAL.FAVOURITES} element={<FavouriteDoctorsPage />} />

						{/* Doctor Events */}
						<Route path={ROUTES.DOCTOR.EVENTS} element={<DoctorEventListPage />} />
						<Route path={ROUTES.DOCTOR.EVENT_CREATE} element={<DoctorEventFormPage />} />
						<Route path={ROUTES.DOCTOR.EVENT_EDIT} element={<DoctorEventFormPage />} />

						<Route path={ROUTES.EVENTS.LIST} element={<EventsListPage />} />
						<Route path={ROUTES.EVENTS.DETAIL} element={<EventDetailsPage />} />
					</Route>
				</Route>

				<Route path="*" element={<NotFoundPage />} />
			</Routes>
		</>
	)
}
