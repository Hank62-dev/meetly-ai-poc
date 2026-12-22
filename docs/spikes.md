# Kết quả Giai đoạn 0

## S3. Dịch bằng Gemini (2026-12-22)

30 câu trong `bench/sentences.json`, gọi lần lượt, cách nhau 4,5 s, thinking `minimal`, mỗi model chạy một lượt.

| Model | Lỗi | p50 | p95 | Chậm nhất |
|---|---|---|---|---|
| gemini-3.5-flash-lite | 4/30 (503 quá tải) | 1358 ms | 5684 ms | 7416 ms |
| gemini-3.1-flash-lite | 0/30 | 795 ms | 2782 ms | 12000 ms |

- Đọc qua các bản dịch: nghĩa đúng, thuật ngữ kỹ thuật được giữ. Chưa chấm điểm bởi người thứ hai.
- Đề xuất: `3.1-flash-lite` làm model chính, `3.5-flash-lite` dự phòng. Mới có một lượt, hai model chạy ở hai thời điểm khác nhau.
- p95 của cả hai đã vượt ngưỡng 2,5 s, chưa tính STT. Cần timeout khoảng 3 s rồi chuyển model dự phòng, và đo lại.

### Gemma 4 (30 RPM, 14,4K RPD)

Gọi thử 2 câu mỗi model: 26B mất 1,5 s và 24 s; 31B mất 44 s và một lần 503. Quá chậm cho phụ đề trực tiếp, không dùng.

## S1. STT: chưa có kết quả

- Script đã chạy thử với 2 đoạn giọng máy tiếng Anh. Chỉ để kiểm tra script, không dùng để so sánh STT.
- Soniox: key được chấp nhận nhưng nhận dạng trả 402 (tài khoản hết số dư).
- Soniox qua LiveKit Inference (`soniox-livekit`) chạy được bằng key LiveKit.
- Khi đọc WER lưu ý: STT có thể viết số bằng chữ số ("3" thay cho "three") và bị tính là lỗi.
- Còn thiếu: thu âm giọng thật.

Chạy trong thư mục `bench/`:

```
pnpm record   # mở http://localhost:5180, đọc 30 câu
pnpm stt      # đo WER và độ trễ, ghi ra out/stt.json
```

### Thử nhanh bằng giọng thật (2026-12-22)

Người dùng thử trực tiếp trong phòng họp, không có file thu âm và không có số đo: Deepgram `nova-3 multi` sai nhiều; Soniox (`stt-rt-v6` qua LiveKit Inference) đúng hết ở lần thử. Tạm chọn Soniox (`STT_PROVIDER=soniox`). WER và độ trễ vẫn cần đo bằng 30 câu.

## S2. Nghe nhiều người trên Node: chưa làm

## S4. Gemini Live Translate (2026-12-22)

Nhận âm thanh, trả bản dịch và cả transcript gốc, không cần bước STT riêng. Chạy: `pnpm live <model> <vi|en> <file.wav...>` trong `bench/`.

4 câu giọng máy (Gemini TTS cho tiếng Việt và câu trộn, giọng Windows cho tiếng Anh):

| Model | Chữ dịch đầu tiên, từ lúc bắt đầu nói | Dịch xong, sau khi dứt lời |
|---|---|---|
| gemini-4-live-translate | 1,6 – 1,8 s | 1,2 – 2,5 s |
| gemini-3.5-live-translate-preview | 2,9 – 3,3 s | 1,3 – 2,0 s |

- Cả 4 câu đều được dịch đủ ý. Câu trộn: bản 3.5 tự nhiên hơn ("Can you review this pull request"), bản 4 sai ngôi ("You review my pull request").
- Chữ hiện dần trong lúc người ta còn đang nói.
- Mẫu quá nhỏ và là giọng máy, chưa kết luận được về chất lượng.

Ràng buộc (theo tài liệu và AI Studio):

- Chỉ có ở API `v1beta`; `@google/genai` 3.12.0 mặc định gọi `v1` và nhận 404.
- Mỗi phiên một ngôn ngữ đích. Cần một phiên cho mỗi cặp (người nói, ngôn ngữ đích).
- Phiên tối đa 60 phút; im lặng hoàn toàn (không gửi gì) 120 s thì bị ngắt. Agent phải tự nối lại.
- Free tier không giới hạn số lần, có giới hạn token/phút (20K). Ước tính khoảng 6 phiên cùng lúc, chưa kiểm chứng.
- Trả phí khoảng 0,037 USD mỗi phút mỗi phiên (~2,2 USD/giờ), đắt hơn nhiều so với STT cộng dịch chữ.

Nguồn: https://aistudio.google.com/docs/live-api/live-translate
