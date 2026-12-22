# Kế hoạch PoC: AI Meeting Agent

Cập nhật: 2026-12-22

## 1. Câu hỏi PoC phải trả lời

1. STT tiếng Việt, tiếng Anh và nói trộn có đủ chính xác để đọc hiểu không?
2. Độ trễ phụ đề và bản dịch có chấp nhận được không?
3. Một giờ họp tốn bao nhiêu, và free tier chịu được tới đâu?
4. Phần nào ghép được vào Meetly, phần nào phải làm lại?

### Tiêu chí quyết định (đề xuất, chỉnh trước khi đo)

| Chỉ số | Đạt |
|---|---|
| Dứt câu → phụ đề gốc (p95) | ≤ 1,5 s |
| Dứt câu → bản dịch (p95) | ≤ 2,5 s |
| Tỷ lệ lỗi từ (WER), câu một ngôn ngữ | ≤ 15% |
| WER, câu trộn Việt - Anh | ≤ 25% |
| Gán đúng người nói (mỗi người một mic, đeo tai nghe) | 100% |
| Họp 30 phút, 3 người | không crash, không mất câu do hết quota |

Trượt WER thì đổi STT. Trượt cả sau khi đổi thì dừng, chưa tích hợp.

## 2. Phạm vi

**Làm:** phòng họp audio/video, phụ đề trực tiếp, dịch Việt ↔ Anh theo từng người xem, tóm tắt theo yêu cầu và định kỳ, đo độ trễ và chi phí.

**Chưa làm:** đăng nhập, database, lịch sử cho người vào sau, ghi hình, giọng đọc bản dịch (TTS), ngôn ngữ thứ ba, deploy production.

## 3. Kiến trúc

```
web (React) ──HTTP: xin token──► api (.NET 8)
    │
    └──WebRTC──► LiveKit Cloud ◄──── agent (Node.js)
                                       ├── STT: một luồng cho mỗi người
                                       ├── Gemini: dịch
                                       └── Gemini: tóm tắt
```

### Khác với bản brainstorm

| Bản brainstorm | Kế hoạch này | Lý do |
|---|---|---|
| Next.js | Vite + .NET 8 | Khớp stack Meetly |
| `publishData` | Text streams, participant attributes, RPC | LiveKit khuyên dùng text streams cho transcript |
| Đợi dịch xong mới gửi | Gửi câu gốc ngay, bản dịch gửi sau theo `segmentId` | Phụ đề không phải chờ LLM |
| Một ngôn ngữ đích cho cả phòng | Mỗi người tự chọn | Yêu cầu đã chốt |
| `identity = username` | API sinh identity, tên chỉ để hiển thị | Trùng tên sẽ đá người trước khỏi phòng |
| Tóm tắt lại toàn bộ mỗi 60 s | Tóm tắt cộng dồn, chỉ khi có đủ câu mới | Tiết kiệm quota |
| `nova-2`, `vi` cố định | Đo `nova-3` (`vi`, `multi`) và Soniox | Có câu nói trộn |
| Cài Silero VAD nhưng không dùng | Đo chi phí trước, thêm sau nếu cần | Tránh làm thừa |

Lưu ý: Meetly hiện là app chốt lịch họp, **chưa có video call**. Tích hợp nghĩa là thêm cả phòng họp, không chỉ cắm agent vào.

## 4. Cấu trúc repo

```
meetly-ai-poc/
├── web/src/
│   ├── app/                 providers, router, styles
│   ├── pages/               home, room
│   ├── widgets/             video-stage, ai-panel
│   ├── features/            join-room, choose-language, request-summary
│   ├── entities/            transcript, summary
│   └── shared/              api, config, ui
├── api/
│   ├── src/Poc.Api/         Features/Token, Program.cs
│   └── tests/Poc.Api.Tests/
├── protocol/src/            kiểu dữ liệu chung của web và agent (Zod)
├── agent/src/
│   ├── domain/              segment, transcript log, quy tắc dịch/tóm tắt
│   ├── application/         ports (Stt, Translator, Summarizer, RoomPublisher), use-cases
│   ├── infrastructure/      livekit, stt, gemini, config (Zod)
│   └── main.ts
├── bench/                   script đo WER và độ trễ
└── docs/
```

`api` chỉ có một endpoint nên để một project, chia theo feature. Bốn project Clean Architecture là thừa ở quy mô này. `agent` chia tầng vì cần đổi nhà cung cấp STT/LLM và test không cần gọi API thật.

Dùng pnpm workspace cho `web`, `agent` và `protocol`.

## 5. Giao thức

Kiểu dữ liệu khai báo một chỗ, validate bằng Zod ở cả hai đầu. Mọi payload có `v: 1`.

| Kênh | Chiều | Nội dung |
|---|---|---|
| Text stream `ai.transcript` | agent → mọi người | `{v, segmentId, speakerIdentity, speakerName, text, lang, isFinal, spokenAt}` |
| Text stream `ai.translation` | agent → người đã chọn `lang` | `{v, segmentId, lang, text}` |
| Text stream `ai.summary` | agent → mọi người | `{v, generatedAt, keyPoints[], actionItems[{assignee, task}], upToSegmentId}` |
| Attribute `ai.translateTo` | client → cả phòng | `vi`, `en` hoặc `off` |
| RPC `ai.summarize` | client → agent | yêu cầu tóm tắt ngay |

- Token cần quyền cập nhật metadata của chính mình để đặt attribute.
- Người nói tên lấy từ participant, không lấy từ payload do client gửi.
- UI thay bản tạm (`isFinal: false`) bằng bản cuối cùng `segmentId`.

### Quy tắc dịch

- Chỉ dịch câu cuối (`isFinal`), bỏ qua câu quá ngắn.
- Không ai chọn ngôn ngữ cần dịch thì không gọi LLM.
- Một lần gọi cho mỗi cặp (câu, ngôn ngữ đích), không phải mỗi người xem.
- Ngôn ngữ gốc trùng đích thì bỏ qua. Câu trộn thì vẫn dịch.
- Bị rate limit: thử lại có backoff; quá hạn thì bỏ bản dịch và báo trên UI, không chặn phụ đề gốc.
- Câu nói là dữ liệu, không phải lệnh: tách khỏi system prompt và yêu cầu output JSON theo schema.

### Quota Gemini free tier (xem trong AI Studio ngày 2026-12-22)

| Model | RPM | TPM | RPD |
|---|---|---|---|
| gemini-3.5-flash-lite | 15 | 250K | 500 |
| gemini-3.1-flash-lite | 15 | 250K | 500 |
| gemini-3.8-flash | 5 | 250K | 20 |

Một giờ họp nói liên tục có thể ra vài trăm câu, tức là gần hoặc vượt 500 lần dịch một ngày và 15 lần một phút. Vì vậy:

- Dịch: model chính lỗi 429 hoặc 503 thì thử lại một lần rồi chuyển sang flash-lite còn lại.
- Vượt 15 câu/phút: gộp các câu đang chờ vào một lần gọi.
- Đếm số lần gọi trong ngày và báo trên UI khi sắp hết.
- Model chính `gemini-3.1-flash-lite`, dự phòng `gemini-3.5-flash-lite`.
- Phương án thay thế: Gemini Live Translate (xem spikes.md, S4). Giữ bộ dịch sau một interface; quyết định sau khi đo bằng giọng thật.
- Họp thật sự dài thì cần trả phí.

### Tóm tắt

- Định kỳ mỗi 3 phút nếu có ít nhất 8 câu mới, hoặc khi có người bấm nút.
- Đầu vào là tóm tắt trước cộng các câu mới.
- Bản định kỳ dùng flash-lite. Bản cuối dùng gemini-3.8-flash vì chỉ có 20 lần một ngày.
- Không chạy hai lần tóm tắt cùng lúc.
- Khi phòng đóng, không còn ai nhận dữ liệu: agent ghi bản cuối ra `agent/out/` (đã gitignore).

## 6. Các giai đoạn

Mỗi giai đoạn kết thúc bằng một thứ chạy được và vài commit nhỏ.

### Giai đoạn 0: Thử rủi ro trước

Việc bạn cần làm:
- [ ] Tạo project LiveKit Cloud, lấy URL, API key, secret.
- [ ] Tạo API key Deepgram và Gemini. Soniox là tùy chọn, kiểm tra điều kiện dùng thử.
- [ ] Xem giới hạn RPM/RPD của hai model tại https://aistudio.google.com/rate-limit và ghi vào `docs/spikes.md`.
- [ ] Thu âm 30 câu (10 Việt, 10 Anh, 10 trộn), có ít nhất 2 giọng, kèm transcript chuẩn. File để trong `recordings/`, không commit.

Spike:
- [ ] S1. Đo WER và độ trễ: `nova-3 vi`, `nova-3 multi`, Soniox.
- [ ] S2. Agent Node nghe 2 người cùng lúc. Thử (a) một `AgentSession` cho mỗi người với `participantIdentity`, (b) `stt.stream()` cho từng track. Xem thêm module `beta/translation` của `agents-js`.
- [ ] S3. Gemini dịch 30 câu: chất lượng, độ trễ, có chạm quota không.

**Xong khi:** `docs/spikes.md` có số đo, đã chọn STT và cách nghe. S1 trượt tiêu chí thì dừng lại bàn trước khi làm tiếp.

### Giai đoạn 1: Phòng họp chạy được

- [x] Khởi tạo pnpm workspace, web (Vite), api (.NET 8), lint, type check.
- [x] `POST /api/token {room, displayName}`: validate, sinh identity, token hết hạn sau 1 giờ, giới hạn tần suất, CORS chỉ cho web.
- [x] Trang vào phòng và trang họp bằng `@livekit/components-react`.
- [x] Test API token.

Đã kiểm tra bằng 2 trình duyệt với mic, camera giả. Còn thiếu: thử trên 2 thiết bị thật.

**Xong khi:** 2 thiết bị nghe và thấy nhau. Điện thoại cần HTTPS (tunnel) mới dùng được mic.

### Giai đoạn 2: Phụ đề trực tiếp

- [x] Đặt `agentName` và gọi agent đích danh (explicit dispatch): project LiveKit đang dùng chung với app khác.
- [x] Agent vào phòng, mở và đóng luồng STT khi người tham gia vào, rời, tắt mic.
- [x] Gửi `ai.transcript` (bản tạm và bản cuối).
- [x] `ai-panel` hiển thị, tự cuộn, có trạng thái "agent chưa vào phòng".
- [x] Unit test transcript log; test use case với STT giả.

Đã làm: STT theo từng track (S2 phương án b), Deepgram `nova-3 multi` với gợi ý `vi`, `en`. Đã kiểm tra bằng 2 trình duyệt, mic giả phát giọng tổng hợp: đúng tên khi nói đè, tắt mic và rời phòng đều đóng luồng STT. Chưa thử bằng giọng thật, chưa đo độ trễ.

**Xong khi:** 2 người nói đè nhau vẫn đúng tên; người rời phòng không để lại luồng STT mở.

### Giai đoạn 3: Dịch theo từng người

- [x] Bộ chọn ngôn ngữ ghi attribute `ai.translateTo`.
- [x] Use case dịch theo quy tắc ở mục 5, có hàng đợi và giới hạn tốc độ.
- [x] Unit test: không ai chọn thì 0 lần gọi; 3 người cùng chọn `en` thì 1 lần gọi mỗi câu.

Đã kiểm tra bằng 2 trình duyệt, giọng tổng hợp: mỗi người thấy đúng bản của mình. Chưa làm: đếm số lần gọi trong ngày và báo sắp hết quota (mục 5). Một số lần gọi Gemini quá 6 giây hoặc trả 503, khi đó bản dịch tới chậm; đo ở giai đoạn 5.

**Xong khi:** hai người chọn hai ngôn ngữ thấy đúng bản của mình.

### Giai đoạn 4: Tóm tắt

- [x] Use case tóm tắt cộng dồn, RPC, hẹn giờ, dọn timer khi job kết thúc.
- [x] UI hiển thị ý chính và việc cần làm, có nút tóm tắt ngay.
- [x] Ghi bản cuối ra file khi phòng đóng.

Đã làm: tóm tắt viết bằng tiếng Việt; người vào sau bấm nút để nhận bản gần nhất; bản tải về từ web gồm cả tóm tắt (agent trên cloud không giữ file). Đã thử với giọng tổng hợp vài chục giây, chưa thử buổi 15 phút. Model có thể trả 503 khi đông, và từng gán việc sai người trong một lần thử.

**Xong khi:** tóm tắt một buổi 15 phút không bịa người hay việc; phòng im lặng không phát sinh lần gọi nào.

### Giai đoạn 5: Đo và kết luận

- [x] Log mỗi câu: thời điểm dứt lời, STT trả về, dịch xong, UI nhận.
- [x] Đếm số lần gọi, token, phút STT, phút agent.
Cách đọc số đo: khi phòng đóng, agent ghi `agent/out/*.json` và một dòng log `METRICS {...}` (xem bản cloud bằng `lk agent logs`). Độ trễ tính từ lúc dứt lời; các mốc `*Shown` gồm cả chiều trình duyệt báo về.

- [ ] Chạy 4 kịch bản: nói đè, độ trễ, tắt dịch, im lặng và đóng phòng. Thêm: họp 30 phút 3 người, ngắt mạng rồi vào lại, agent khởi động lại giữa buổi.
- [ ] Viết `docs/result.md`: số đo, chi phí mỗi giờ họp, kết luận làm hay không, việc cần khi tích hợp.

Thêm sau kế hoạch: phụ đề mặc định tắt, mỗi người tự bật thì agent mới gửi lời họ tới STT (attribute `ai.captions`); chat chữ trong phòng (`lk.chat`, không dịch, không đưa vào tóm tắt).

Agent không tự vào phòng nữa: chủ tọa (người tạo phòng) mời vào hoặc ra qua `POST /api/agent`, kèm `hostKey` = HMAC của mã phòng do `POST /api/rooms` cấp. Phòng vào bằng mã tự gõ thì không có chủ tọa. Mỗi lần mời lại, bản tóm tắt bắt đầu từ đầu.

## 7. Rủi ro

| Rủi ro | Xử lý |
|---|---|
| STT kém với câu trộn | Đo ở S1, giữ STT sau một interface để đổi được |
| Quota Gemini free thấp, model trả 503 khi quá tải | Gộp câu, thử lại, model dự phòng; xem mục 5 |
| Tiếng loa lọt vào mic người khác làm sai người nói | Bật echo cancellation, đeo tai nghe khi đo |
| Cách nhiều `AgentSession` không chạy ổn trên Node | Dùng STT theo track (S2 phương án b) |
| Lộ key trên repo public | `.env` đã gitignore; key chỉ nằm ở api và agent, không vào web |
| Người lạ dùng ké quota | PoC chỉ chạy local; trước khi deploy phải thêm mã phòng |
| Nội dung họp bị dùng để huấn luyện (free tier) | Hiện thông báo trên UI, chỉ dùng dữ liệu thử |

Gói miễn phí LiveKit Cloud (Build) có 1.000 phút agent mỗi tháng và 5 phiên đồng thời. Deepgram tặng $200 credit. Kiểm tra lại trên trang giá trước khi đo.

## 8. Skill dùng khi triển khai

| Lúc | Skill |
|---|---|
| api, agent | `backend-clean-architecture`, `mattpocock-skills:tdd` |
| web | `fsd-react-nextjs`, `frontend-design`, sau đó `ui-design-review:ui-review` |
| Lỗi khó | `mattpocock-skills:diagnosing-bugs` |
| Cuối mỗi giai đoạn | `code-review` |
| Trước khi ghép Meetly | `security-review` |

## 9. Khi tích hợp vào Meetly (ngoài phạm vi PoC)

Lưu transcript vào PostgreSQL, chỉ host được bật/tắt AI, thông báo và xin đồng ý trước khi ghi nhận lời nói, đóng Docker cho agent, gắn phòng họp với event đã chốt lịch.

## 10. Nguồn

- https://docs.livekit.io/agents/build/text.md
- https://docs.livekit.io/agents/models/stt/
- https://github.com/livekit/agents/blob/main/examples/other/transcription/multi-user-transcriber.py
- https://developers.deepgram.com/docs/models-languages-overview
- https://livekit.com/pricing
- https://aistudio.google.com/docs/rate-limits
