import { lazy, Suspense } from 'react'
import { Center, ChakraProvider, Spinner, defaultSystem } from '@chakra-ui/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/layout/ProtectedRoute'

// Each page is its own chunk, so a customer opening a feedback link downloads only that page.
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const FormsListPage = lazy(() => import('./pages/FormsListPage'))
const FormCreatePage = lazy(() => import('./pages/FormCreatePage'))
const FormDetailPage = lazy(() => import('./pages/FormDetailPage'))
const FormEditPage = lazy(() => import('./pages/FormEditPage'))
const PublicFormPage = lazy(() => import('./pages/PublicFormPage'))
const ThankYouPage = lazy(() => import('./pages/ThankYouPage'))
const ResponsesInboxPage = lazy(() => import('./pages/ResponsesInboxPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

export default function App() {
  return (
    <ChakraProvider value={defaultSystem}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <Center minH="100vh">
                <Spinner />
              </Center>
            }
          >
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
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ChakraProvider>
  )
}
