// The app's one toast host: the tinted status card from the admin toast design (Components.html > "Admin toasts").
// Look is in CustomToastStyles.css. Call sites keep using toast.success / toast.error with just a message.

import { toast, ToastContainer, type CloseButtonProps } from 'react-toastify'
import '../../../CustomToastStyles.css'

const CLOSE_AFTER_MS = 4000
const ERROR_CLOSE_AFTER_MS = 8000

// Errors stay longer than the rest, but not until they are closed: with a limit of 3, errors that never close would hold back
// every later toast. A call can still pass its own autoClose.
const showError = toast.error
toast.error = (content, options) => showError(content, { autoClose: ERROR_CLOSE_AFTER_MS, ...options })

function CloseButton({ closeToast }: CloseButtonProps) {
	return (
		<button type="button" className="app-toast-close" onClick={closeToast} aria-label="Close notification">
			<svg
				width="16"
				height="16"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.2"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<path d="M6 6l12 12M18 6L6 18" />
			</svg>
		</button>
	)
}

export default function AppToastContainer() {
	return (
		<ToastContainer
			position="top-right"
			autoClose={CLOSE_AFTER_MS}
			limit={3}
			newestOnTop
			pauseOnHover
			icon={false}
			closeButton={CloseButton}
			toastClassName={(context) => `${context?.defaultClassName ?? 'Toastify__toast'} app-toast`}
			progressClassName="app-toast-progress"
			style={{ top: 72 }}
		/>
	)
}
