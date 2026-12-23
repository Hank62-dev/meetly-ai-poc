import { LayoutGrid, X } from '@/shared/ui/icons'
import { MODES, TILE_LIMITS, type LayoutPrefs } from '../model/useLayoutPrefs'

export function LayoutButton({ prefs, onChange }: { prefs: LayoutPrefs; onChange: (patch: Partial<LayoutPrefs>) => void }) {
  return (
    <>
      <button type="button" className="btn btn-ghost btn-icon" popoverTarget="layout" aria-label="Đổi bố cục" title="Đổi bố cục">
        <LayoutGrid aria-hidden="true" />
      </button>
      <div id="layout" popover="auto" className="card popover layout-menu">
        <header>
          <h2>Bố cục</h2>
          <button type="button" className="btn btn-ghost btn-icon" popoverTarget="layout" popoverTargetAction="hide" aria-label="Đóng">
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="choices modes">
          {MODES.map(({ id, label }) => (
            <button key={id} type="button" className="choice" aria-pressed={prefs.mode === id} onClick={() => onChange({ mode: id })}>
              <i className={`mini mini-${id}`} aria-hidden="true"><b /><b /><b /><b /></i>
              {label}
            </button>
          ))}
        </div>
        <fieldset>
          <legend>Số ô tối đa trong lưới</legend>
          <div className="choices limits">
            {TILE_LIMITS.map((limit) => (
              <button key={limit} type="button" className="choice" aria-pressed={prefs.maxTiles === limit} onClick={() => onChange({ maxTiles: limit })}>
                {limit}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={prefs.mirror} onChange={(e) => onChange({ mirror: e.target.checked })} />
          Lật gương hình của tôi
        </label>
        <label className="check">
          <input type="checkbox" checked={prefs.hideSelf} onChange={(e) => onChange({ hideSelf: e.target.checked })} />
          Ẩn ô của tôi
        </label>
        <label className="check">
          <input type="checkbox" checked={prefs.fit} onChange={(e) => onChange({ fit: e.target.checked })} />
          Hiện trọn khung hình, không cắt
        </label>
        <p className="muted">Bấm ghim trên một ô (hoặc bấm đúp vào ô) để đưa lên lớn.</p>
      </div>
    </>
  )
}
