import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { HomePage } from '@/pages/home'

// Phần phòng họp nặng (LiveKit), chỉ tải khi vào phòng.
const RoomPage = lazy(() => import('@/pages/room').then((m) => ({ default: m.RoomPage })))

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/room/:room" element={<Suspense fallback={<p className="loading" role="status">Đang tải phòng họp…</p>}><RoomPage /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
