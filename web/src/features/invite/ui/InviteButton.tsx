import { Check, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'

export function InviteButton({ room }: { room: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2500)
    return () => clearTimeout(timer)
  }, [copied])

  async function invite() {
    const url = window.location.href
    // Điện thoại: mở bảng chia sẻ để gửi thẳng qua Zalo, Messenger...
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: 'Họp trên Meetly', url }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
  }

  return (
    <button type="button" className="btn btn-outline invite" onClick={invite} title="Sao chép liên kết mời">
      {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
      <span className="room-code">{room}</span>
      <span className="sr-only" role="status">{copied ? 'Đã sao chép liên kết mời' : 'Sao chép liên kết mời'}</span>
    </button>
  )
}
