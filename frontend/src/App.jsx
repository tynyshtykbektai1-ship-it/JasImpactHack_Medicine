import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login.jsx'
import UserLayout from './pages/user/UserLayout.jsx'
import UserOverview from './pages/user/Overview.jsx'
import UserPredictions from './pages/user/Predictions.jsx'
import UserDocAnalysis from './pages/user/DocAnalysis.jsx'
import UserPlan from './pages/user/Plan.jsx'
import DoctorLayout from './pages/doctor/DoctorLayout.jsx'
import DoctorDashboard from './pages/doctor/DoctorDashboard.jsx'
import DoctorCase from './pages/doctor/DoctorCase.jsx'
import { getAuth } from './lib/storage.js'

function RequireRole({ role, children }) {
  const auth = getAuth()
  if (!auth?.role) {
    return <Navigate to="/login" replace />
  }
  if (auth.role !== role) {
    return <Navigate to="/login" replace />
  }
  return children
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/user"
          element={
            <RequireRole role="user">
              <UserLayout />
            </RequireRole>
          }
        >
          <Route index element={<UserOverview />} />
          <Route path="predictions" element={<UserPredictions />} />
          <Route path="documents" element={<UserDocAnalysis />} />
          <Route path="plan" element={<UserPlan />} />
        </Route>
        <Route
          path="/doctor"
          element={
            <RequireRole role="doctor">
              <DoctorLayout />
            </RequireRole>
          }
        >
          <Route index element={<DoctorDashboard />} />
          <Route path="case/:userId" element={<DoctorCase />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
