import { toast } from '@/shared/lib/toast'
import { MicOff } from '@/shared/ui/icons'
import { moderate, type HostAccess } from '../api/moderate'

export function MuteAllButton({ access }: { access: HostAccess }) {
  return (
    <>
      <button
        type="button"
        className="btn btn-outline mute-all"
        onClick={() => { void moderate(access, 'mute-all').catch(() => toast.error('Chưa làm được. Đợi một lát rồi thử lại.')) }}
      >
        <MicOff aria-hidden="true" />
        Tắt mic mọi người
      </button>
    </>
  )
}
