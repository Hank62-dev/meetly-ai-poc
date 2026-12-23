import { Toaster as Sonner } from 'sonner'

/** Màu lấy theo biến của app nên tự đổi theo giao diện sáng, tối. */
export function Toaster() {
  return <Sonner position="top-center" closeButton offset="4.25rem" mobileOffset={{ top: '4.25rem' }} toastOptions={{ className: 'app-toast' }} />
}
