import { createHashRouter, RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { ApplicationDetailPage } from '@/features/applications/ApplicationDetailPage'
import { ApplicationsPage } from '@/features/applications/ApplicationsPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { NewApplicationPage } from '@/features/new-application/NewApplicationPage'
import { NotFoundPage } from '@/components/layout/NotFoundPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { useMediaQuery } from '@/hooks/useMediaQuery'

// Hash routing keeps deep links working on any static host without server rewrites.
const router = createHashRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'applications', element: <ApplicationsPage /> },
      { path: 'applications/new', element: <NewApplicationPage /> },
      { path: 'applications/:id', element: <ApplicationDetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export default function App() {
  // On phones, bottom toasts would cover sheet actions, so they drop in from the top.
  const isPhone = useMediaQuery('(max-width: 639px)')
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Toaster
        position={isPhone ? 'top-center' : 'bottom-right'}
        closeButton
        toastOptions={{
          style: { fontFamily: 'var(--font-sans)', borderRadius: '8px', borderColor: '#e6e6e4' },
        }}
      />
    </MotionConfig>
  )
}
