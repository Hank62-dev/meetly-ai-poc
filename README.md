# meetly-ai-poc

PoC độc lập: phòng họp trực tuyến có AI agent tạo phụ đề trực tiếp, dịch Việt ↔ Anh theo lựa chọn của từng người và tóm tắt cuộc họp. Mục đích là kiểm tra tính khả thi trước khi tích hợp vào Meetly.

**Trạng thái:** có phòng họp audio/video, phụ đề trực tiếp và dịch Việt ↔ Anh theo từng người (Giai đoạn 1–3); Giai đoạn 0 còn thiếu số đo STT. Xem [kế hoạch](docs/PLAN.md) và [kết quả đo](docs/spikes.md).

```
pnpm install
cp .env.example .env   # điền key
```

## Chạy phòng họp

Ba terminal:

```
dotnet run --project api/src/Poc.Api   # http://localhost:5080
pnpm --filter web dev                  # http://localhost:5173
pnpm --filter agent dev                # agent phụ đề; đổi STT bằng STT_PROVIDER trong .env
```

Test: `dotnet test api`, `pnpm --filter agent test`, `pnpm --filter @poc/protocol test`. API đọc `.env` ở gốc repo khi chạy Development.

Thiết bị khác (điện thoại) cần HTTPS mới dùng được mic. Token API chưa có mã phòng, đừng mở ra internet lâu.

## Đo đạc

Xem `bench/` (`pnpm record`, `pnpm stt`, `pnpm translate`, `pnpm live`).

| Phần | Công nghệ |
|---|---|
| `web/` | React 19, Vite, TypeScript (Feature-Sliced Design) |
| `api/` | .NET 8, cấp token LiveKit |
| `protocol/` | kiểu dữ liệu chung của web và agent (Zod) |
| `agent/` | Node.js 22, TypeScript, LiveKit Agents |
| Dịch vụ | LiveKit Cloud, Deepgram hoặc Soniox, Gemini |

> Gemini free tier dùng nội dung gửi lên để cải thiện sản phẩm của Google. Không dùng PoC này cho cuộc họp có thông tin nhạy cảm.
