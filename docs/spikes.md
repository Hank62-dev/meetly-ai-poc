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

## S1. STT: chưa có kết quả

- Script đã chạy thử với 2 đoạn giọng máy tiếng Anh. Chỉ để kiểm tra script, không dùng để so sánh STT.
- Soniox: key được chấp nhận nhưng nhận dạng trả 402 (tài khoản hết số dư).
- Còn thiếu: thu âm giọng thật.

Chạy trong thư mục `bench/`:

```
pnpm record   # mở http://localhost:5180, đọc 30 câu
pnpm stt      # đo WER và độ trễ, ghi ra out/stt.json
```

## S2. Nghe nhiều người trên Node: chưa làm
