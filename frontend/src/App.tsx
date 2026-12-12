import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ProfilePage from './pages/ProfilePage'
import FormsListPage from './pages/FormsListPage'
import FormCreatePage from './pages/FormCreatePage'
import FormDetailPage from './pages/FormDetailPage'
import FormEditPage from './pages/FormEditPage'
import PublicFormPage from './pages/PublicFormPage'
import ThankYouPage from './pages/ThankYouPage'
import ResponsesInboxPage from './pages/ResponsesInboxPage'
import DashboardPage from './pages/DashboardPage'
import SettingsPage from './pages/SettingsPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/f/:slug" element={<PublicFormPage />} />
            <Route path="/f/:slug/thanks" element={<ThankYouPage />} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/forms" element={<ProtectedRoute><FormsListPage /></ProtectedRoute>} />
            <Route path="/forms/new" element={<ProtectedRoute><FormCreatePage /></ProtectedRoute>} />
            <Route path="/forms/:id" element={<ProtectedRoute><FormDetailPage /></ProtectedRoute>} />
            <Route path="/forms/:id/edit" element={<ProtectedRoute><FormEditPage /></ProtectedRoute>} />
            <Route path="/forms/:id/responses" element={<ProtectedRoute><ResponsesInboxPage /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ChakraProvider>
  )
}
