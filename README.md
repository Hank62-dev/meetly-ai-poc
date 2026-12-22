# meetly-ai-poc

Phòng họp trực tuyến có trợ lý AI: phụ đề trực tiếp, dịch Việt ↔ Anh theo từng người và tóm tắt cuộc họp. Đây là bản thử nghiệm (PoC) để kiểm tra tính khả thi trước khi tích hợp vào [Meetly](https://meetly-soon.vercel.app).

**Dùng thử:** https://meetly-ai-poc.vercel.app (cần mã truy cập)

## Tính năng

- **Phòng họp:** video, audio, chat chữ, màn chờ để xem trước camera, mời bằng một liên kết. Giao diện sáng và tối.
- **Chủ tọa quyết định có trợ lý hay không:** người tạo phòng mời trợ lý vào hoặc ra.
- **Phụ đề tự chọn:** mặc định tắt, ai bật thì lời người đó mới được ghi.
- **Dịch:** mỗi người tự chọn đọc tiếng Việt, tiếng Anh hoặc không dịch.
- **Tóm tắt:** ý chính và việc cần làm, tự cập nhật hoặc bấm khi cần. Tải biên bản về dạng văn bản.
- **Đo đạc:** agent ghi độ trễ, số lần gọi Gemini, token, phút nhận dạng và phút agent.

Phím tắt trong phòng: `M` mic, `V` camera, `C` phụ đề cho lời mình, `B` ẩn hiện bảng bên, `T` đổi tab.

## Trạng thái

Giai đoạn 1–4 đã xong. Đang ở giai đoạn 5 (đo và kết luận): chưa có số đo độ chính xác của phụ đề và chưa thử buổi họp dài. Xem [kế hoạch](docs/PLAN.md) và [kết quả đo](docs/spikes.md).

## Kiến trúc

```
web (React) ──HTTP: tạo phòng, xin token, mời trợ lý──► api (.NET 8)
    │                                                     │
    └──WebRTC──► LiveKit Cloud ◄──── agent (Node.js) ◄────┘ (gọi qua LiveKit)
                                       ├── Soniox hoặc Deepgram: nhận dạng giọng nói
                                       └── Gemini: dịch và tóm tắt
```

| Thư mục | Nội dung |
|---|---|
| `web/` | React 19, Vite, TypeScript (Feature-Sliced Design) |
| `api/` | .NET 8: mã phòng, token LiveKit, mời trợ lý |
| `agent/` | Node.js 22, TypeScript, LiveKit Agents |
| `protocol/` | kiểu dữ liệu chung của web và agent (Zod) |
| `bench/` | script đo STT và dịch |

## Chạy ở máy

Cần Node.js 22, pnpm, .NET 8 SDK, một project LiveKit Cloud và key Gemini.

```
pnpm install
cp .env.example .env   # điền key
```

Ba terminal:

```
dotnet run --project api/src/Poc.Api   # http://localhost:5080
pnpm --filter web dev                  # http://localhost:5173
pnpm --filter agent dev                # trợ lý; đổi STT bằng STT_PROVIDER trong .env
```

Giữ `AGENT_NAME=meetly-poc-local` trong `.env` để không lẫn với agent trên cloud. Thiết bị khác (điện thoại) cần HTTPS mới dùng được mic.

Test: `dotnet test api`, `pnpm --filter agent test`, `pnpm --filter @poc/protocol test`.

## Deploy

- **Web:** Vercel (`vercel.json`), tự deploy khi push. Biến build `VITE_API_URL` trỏ tới API.
- **API:** Render (Blueprint `render.yaml`, gói free). Nhập `ACCESS_CODE` và ba biến `LIVEKIT_*` trên dashboard. Máy free ngủ sau 15 phút không có request, lần gọi đầu chờ khoảng một phút.
- **Agent:** LiveKit Cloud Agents, build từ `Dockerfile` ở gốc repo. Render free không đủ sức chạy agent (512 MB, 0,1 CPU).
  - Lần đầu: `lk cloud auth`, rồi `lk agent create --region ap-south --secrets-file <file>` (file chứa `GEMINI_*` và `STT_PROVIDER`; `LIVEKIT_*` được cấp sẵn).
  - Sau khi sửa code: `lk agent deploy`. Xem log và số đo: `lk agent logs` (dòng `METRICS`).
  - Phòng đang mở vẫn dùng agent cũ cho tới khi mọi người rời phòng.
  - Gói Build có 1.000 phút agent mỗi tháng và có thể mất 10-20 giây để agent vào phòng sau lúc rảnh.

## Lưu ý về dữ liệu

Khi bạn bật phụ đề, lời nói được gửi tới dịch vụ nhận dạng giọng nói và Gemini. Gemini free tier dùng nội dung gửi lên để cải thiện sản phẩm của Google, nên đừng dùng PoC này cho cuộc họp có thông tin nhạy cảm.
