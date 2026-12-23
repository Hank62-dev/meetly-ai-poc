import { toast } from '@/shared/lib/toast'
import { Check, Link2 } from '@/shared/ui/icons'
import { useEffect, useState } from 'react'

export function InviteButton({ room }: { room: string }) {
  const [copied, setCopied] = useState(false)
  const [blocked, setBlocked] = useState('')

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
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('Đã sao chép liên kết mời')
      setBlocked('')
    } catch {
      setBlocked(url)
    }
  }

  return (
    <div className="invite-wrap">
      <button type="button" className="btn btn-outline invite" onClick={invite} title="Sao chép liên kết mời">
        {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
        <span className="room-code">{room}</span>
        <span className="sr-only">Sao chép liên kết mời</span>
      </button>
      {blocked && (
        <div className="card invite-fallback" role="alert">
          <p>Trình duyệt không cho sao chép. Bạn chép liên kết này nhé.</p>
          <input readOnly value={blocked} aria-label="Liên kết mời" onFocus={(e) => e.target.select()} autoFocus />
          <button type="button" className="btn btn-ghost" onClick={() => setBlocked('')}>Đóng</button>
        </div>
      )}
    </div>
  )
}
