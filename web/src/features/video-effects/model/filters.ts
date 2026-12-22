/** Màu thật nằm trong CSS theo data-filter, nên không tốn CPU để xử lý từng khung hình. */
export const FILTERS = [
  { id: '', label: 'Gốc' },
  { id: 'bright', label: 'Tươi sáng' },
  { id: 'warm', label: 'Ấm' },
  { id: 'cool', label: 'Lạnh' },
  { id: 'mono', label: 'Đen trắng' },
  { id: 'vintage', label: 'Hoài cổ' },
] as const
