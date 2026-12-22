// // src/App.tsx

// src/App.tsx
import AppRoutes from './routes/AppRoutes'

import ScrollToTop from './components/common/ScrollToTop'
import NoBackGuard from './components/common/NoBackGuard'
import AppToastContainer from './components/common/Toast/AppToastContainer'

export default function App() {
	return (
		<>
			<ScrollToTop />
			<NoBackGuard />

			<AppRoutes />

			<AppToastContainer />
		</>
	)
}
