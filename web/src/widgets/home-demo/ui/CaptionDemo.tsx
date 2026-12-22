const LINES = [
  { name: 'Hằng', lang: 'vi', text: 'Chiều nay mình chốt phần báo cáo nhé.', translation: "Let's finalize the report this afternoon." },
  { name: 'Alex', lang: 'en', text: 'Sure, I will send the draft before four.', translation: 'Được, mình sẽ gửi bản nháp trước bốn giờ.' },
]

/** Thẻ minh hoạ: câu nói hiện ra, rồi bản dịch theo sau. */
export function CaptionDemo() {
  return (
    <figure className="demo card">
      <figcaption>
        <strong>Ví dụ: họp sprint</strong>
        <span className="live-dot">Phụ đề trực tiếp</span>
      </figcaption>
      <ul>
        {LINES.map((line, i) => (
          <li key={line.name} style={{ animationDelay: `${0.3 + i * 1.6}s` }}>
            <span className="avatar" aria-hidden="true">{line.name[0]}</span>
            <div>
              <p className="demo-name">{line.name}</p>
              <p lang={line.lang}>{line.text}</p>
              <p className="translation" lang={line.lang === 'vi' ? 'en' : 'vi'} style={{ animationDelay: `${1.1 + i * 1.6}s` }}>
                {line.translation}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </figure>
  )
}
