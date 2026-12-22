# meetly-ai-poc

PoC độc lập: phòng họp trực tuyến có AI agent tạo phụ đề trực tiếp, dịch Việt ↔ Anh theo lựa chọn của từng người và tóm tắt cuộc họp. Mục đích là kiểm tra tính khả thi trước khi tích hợp vào Meetly.

**Trạng thái:** đang làm Giai đoạn 0. Xem [kế hoạch](docs/PLAN.md) và [kết quả đo](docs/spikes.md).

```
pnpm install
cp .env.example .env   # điền key
cd bench && pnpm translate
```

| Phần | Công nghệ |
|---|---|
| `web/` | React 19, Vite, TypeScript (Feature-Sliced Design) |
| `api/` | .NET 8, cấp token LiveKit |
| `agent/` | Node.js 22, TypeScript, LiveKit Agents |
| Dịch vụ | LiveKit Cloud, Deepgram hoặc Soniox, Gemini |

> Gemini free tier dùng nội dung gửi lên để cải thiện sản phẩm của Google. Không dùng PoC này cho cuộc họp có thông tin nhạy cảm.
