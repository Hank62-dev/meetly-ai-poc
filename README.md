<div align="center">

<img src="web/public/meetly-logo.png" alt="Logo Meetly" width="96" />

# Meetly AI Meeting

**Mỗi người một thứ tiếng, cùng một cuộc họp.**

Phòng họp video có trợ lý AI: phụ đề trực tiếp, dịch Việt ↔ Anh theo từng người<br />
và tóm tắt ý chính, việc cần làm.

[**Dùng thử**](https://meetly-ai-poc.vercel.app) · [Kế hoạch](docs/PLAN.md) · [Báo lỗi](https://github.com/Hank62-dev/meetly-ai-poc/issues)

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![.NET 8](https://img.shields.io/badge/.NET-8-512bd4?logo=dotnet&logoColor=white)
![LiveKit](https://img.shields.io/badge/LiveKit-Agents-1fd5f9?logo=webrtc&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8e75b2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)

<br />

<img src="docs/images/room.png" alt="Phòng họp với phụ đề trực tiếp và bản dịch tiếng Anh" width="860" />

</div>

---

> Đây là bản thử nghiệm (PoC) để kiểm tra tính khả thi trước khi đưa phòng họp AI vào [Meetly](https://meetly-soon.vercel.app). Dùng thử cần mã truy cập.

## Mục lục

- [Tính năng](#tính-năng)
- [Một buổi họp](#một-buổi-họp)
- [Công nghệ](#công-nghệ)
- [Kiến trúc](#kiến-trúc)
- [Bắt đầu](#bắt-đầu)
- [Cấu hình](#cấu-hình)
- [Lệnh](#lệnh)
- [Triển khai](#triển-khai)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Trạng thái và giới hạn](#trạng-thái-và-giới-hạn)

## Tính năng

| | |
|---|---|
| 🎥 **Phòng họp** | Video và audio, màn chờ xem trước camera, mời bằng một liên kết, viền sáng quanh người đang nói. Giao diện sáng và tối, dùng được trên điện thoại. |
| 👑 **Chủ phòng quyết định** | Người tạo phòng mời trợ lý vào hoặc ra (có thể đòi mã kích hoạt), tắt mic, camera, mời người ra, kết thúc cuộc họp. Mã phòng do server ký nên mã bịa không vào được. |
| 📌 **Ghim và bố cục** | Ghim tối đa 4 ô; lưới, thanh bên hoặc tiêu điểm; ẩn hay lật gương hình của mình. Điện thoại có bố cục riêng. |
| 💬 **Phụ đề tự chọn** | Mặc định tắt. Ai bật thì lời người đó mới được ghi, và cả phòng đọc được. |
| 🌏 **Dịch theo từng người** | Mỗi người tự chọn đọc tiếng Việt, tiếng Anh hoặc không dịch. Câu nói trộn hai thứ tiếng vẫn được xử lý. |
| ✨ **Tóm tắt** | Ý chính và việc cần làm kèm người phụ trách. Tự cập nhật trong lúc họp, hoặc bấm khi cần. |
| 🙋 **Chưa hiểu** | Bấm ở một câu phụ đề để trợ lý nói lại cho dễ hiểu. Người nói biết có người chưa hiểu, không biết là ai. |
| ✅ **Chốt việc** | Người được giao bấm nhận hoặc từ chối; biên bản ghi rõ. Rời phòng khi còn việc chưa chốt thì được nhắc. |
| 🕒 **Vào sau không mất gì** | Vào trễ hoặc tải lại trang vẫn thấy phụ đề, bản dịch và tóm tắt trước đó, khi trợ lý còn trong phòng. |
| 📝 **Chat và biên bản** | Chat chữ trong phòng. Tải tóm tắt và phụ đề về dạng văn bản. |
| 🖼️ **Nền và bộ lọc** | Làm mờ nền, nền ảo, ảnh tự chọn (xử lý ngay trên máy) và bộ lọc màu. |
| 🖥️ **Tương tác** | Chia sẻ màn hình, giơ tay, thả biểu tượng kèm pháo giấy. |
| 📅 **Họp ngay hoặc họp sau** | Tạo sẵn liên kết, hẹn giờ, thêm vào Google Calendar hoặc file `.ics`. Danh sách lưu trên trình duyệt. |
| 📊 **Đo đạc** | Agent ghi độ trễ, số lần gọi Gemini, token, phút nhận dạng và phút agent. |
| ⌨️ **Phím tắt** | `M` mic · `V` camera · `C` phụ đề cho lời mình · `H` giơ tay · `B` ẩn hiện bảng bên · `T` đổi tab |

<p align="center">
  <img src="docs/images/room-mobile.png" alt="Phòng họp trên điện thoại, giao diện tối" width="280" />
</p>

## Một buổi họp

1. **Tạo phòng**: bấm *Tạo phòng mới* rồi gửi liên kết cho mọi người. Bạn là chủ phòng.
2. **Vào phòng**: đặt tên, chọn bật mic và camera.
3. **Mời trợ lý**: chủ phòng bấm *Mời trợ lý vào phòng*.
4. **Bật phụ đề**: ai muốn lời mình được ghi thì bấm nút *Phụ đề*.
5. **Đọc theo ý mình**: chọn ngôn ngữ dịch ở bảng bên.
6. **Chốt lại**: bấm *Tóm tắt ngay* và tải biên bản.

<p align="center">
  <img src="docs/images/home.png" alt="Trang chủ" width="720" />
</p>

## Công nghệ

| Phần | Công nghệ |
|---|---|
| **Web** | React 19, Vite, TypeScript (Feature-Sliced Design), LiveKit Components |
| **API** | .NET 8 minimal API |
| **Agent** | Node.js 22, TypeScript, LiveKit Agents |
| **Giao thức** | Zod, dùng chung cho web và agent |
| **Giọng nói** | Soniox (qua LiveKit Inference) hoặc Deepgram |
| **AI** | Google Gemini để dịch và tóm tắt, tự chuyển model dự phòng khi lỗi |
| **Thời gian thực** | LiveKit Cloud (WebRTC) |

## Kiến trúc

```mermaid
flowchart LR
    Web["Web<br/>React + Vite"]
    API["API .NET 8<br/>mã phòng · token · mời trợ lý"]
    LK(("LiveKit Cloud"))
    Agent["Agent Node.js"]
    STT["Soniox / Deepgram"]
    LLM["Google Gemini"]

    Web -- HTTP --> API
    API -- gọi agent --> LK
    Web <-- WebRTC --> LK
    LK <--> Agent
    Agent -- giọng nói --> STT
    Agent -- dịch, tóm tắt --> LLM
```

- **Agent không tự vào phòng.** API chỉ gọi nó khi yêu cầu kèm đúng chìa khóa chủ phòng của phòng đó.
- **Phụ đề đi trước, bản dịch theo sau**, ghép với nhau theo mã câu, nên phụ đề không phải chờ Gemini.
- **Một câu chỉ dịch một lần cho mỗi ngôn ngữ**, dù bao nhiêu người cùng đọc.

## Bắt đầu

### Cần có

- [Node.js 22+](https://nodejs.org) và [pnpm](https://pnpm.io)
- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- Một project [LiveKit Cloud](https://cloud.livekit.io)
- Khóa [Gemini API](https://aistudio.google.com/apikey)

### 1. Cài đặt

```bash
git clone https://github.com/Hank62-dev/meetly-ai-poc.git
cd meetly-ai-poc
pnpm install
cp .env.example .env   # điền khóa LiveKit và Gemini
```

### 2. Chạy

Ba terminal:

```bash
dotnet run --project api/src/Poc.Api   # API, cổng 5080
pnpm --filter web dev                  # web, cổng 5173
pnpm --filter agent dev                # trợ lý
```

Mở **http://localhost:5173** và tạo phòng. Thiết bị khác (điện thoại) cần HTTPS mới dùng được mic.

## Cấu hình

Đặt trong `.env` ở gốc repo (xem `.env.example`):

| Biến | Mô tả |
|---|---|
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Project LiveKit. **Bắt buộc.** |
| `GEMINI_API_KEY` | Khóa Gemini. Thiếu thì tắt dịch và tóm tắt. |
| `STT_PROVIDER` | `deepgram` (mặc định) hoặc `soniox`. |
| `DEEPGRAM_API_KEY` | Cần khi dùng Deepgram. Soniox đi qua LiveKit nên không cần khóa riêng. |
| `GEMINI_TRANSLATE_MODEL`, `GEMINI_TRANSLATE_FALLBACK_MODEL` | Model dịch chính và dự phòng. |
| `GEMINI_SUMMARY_MODEL` | Model viết bản tóm tắt cuối. |
| `AGENT_NAME` | Đặt `meetly-poc-local` khi chạy ở máy, để không lẫn với agent trên cloud. |
| `ACCESS_CODE` | Mã truy cập của API. **Bắt buộc** khi chạy production. |
| `ASSISTANT_CODE` | Mã kích hoạt trợ lý, chủ phòng phải nhập khi mời. Để trống thì không hỏi. |

## Lệnh

| Lệnh | Mô tả |
|---|---|
| `dotnet test api` | Test API |
| `pnpm --filter agent test` | Test agent |
| `pnpm --filter @poc/protocol test` | Test giao thức |
| `pnpm -r typecheck` | Kiểm tra kiểu TypeScript |
| `pnpm --filter web lint` | Lint web |
| `pnpm --filter web build` | Build web |

Script đo STT và dịch nằm trong `bench/`.

## Triển khai

| Phần | Nền tảng | Ghi chú |
|---|---|---|
| Web | **Vercel** | Tự deploy khi push lên `main`. Đặt `VITE_API_URL` trỏ tới API. |
| API | **Render** | Blueprint `render.yaml`, gói free. Nhập `ACCESS_CODE`, `ASSISTANT_CODE` và `LIVEKIT_*` trên dashboard. Ngủ sau 15 phút, lần gọi đầu chờ khoảng một phút. |
| Agent | **LiveKit Cloud Agents** | Build từ `Dockerfile`. Gói Build có 1.000 phút mỗi tháng. |

Agent:

```bash
lk cloud auth
lk agent create --region ap-south --secrets-file <file>   # lần đầu; file chứa GEMINI_* và STT_PROVIDER
lk agent deploy                                           # sau khi sửa code
lk agent logs                                             # số đo nằm ở dòng METRICS
```

Phòng đang mở vẫn dùng agent cũ cho tới khi mọi người rời phòng.

## Cấu trúc thư mục

```text
meetly-ai-poc/
├── web/src/
│   ├── app/          # router, style
│   ├── pages/        # trang chủ, phòng họp
│   ├── widgets/      # header, khung video, bảng bên
│   ├── features/     # vào phòng, mời trợ lý, phụ đề, chat, tóm tắt...
│   ├── entities/     # phụ đề, tóm tắt
│   └── shared/       # cấu hình, tiện ích, UI
├── api/              # .NET 8: mã phòng, token, mời trợ lý
├── agent/src/
│   ├── domain/       # ghép câu, quy tắc dịch và tóm tắt
│   ├── application/  # phụ đề, hàng đợi dịch, tóm tắt, số đo
│   └── infrastructure/  # LiveKit, STT, Gemini
├── protocol/         # kiểu dữ liệu chung (Zod)
├── bench/            # script đo
└── docs/             # kế hoạch, kết quả đo, ảnh
```

## Trạng thái và giới hạn

- Giai đoạn 1–4 đã xong. Đang ở giai đoạn 5 (đo và kết luận): chưa đo độ chính xác của phụ đề và chưa thử buổi họp dài.
- Quyền chủ phòng lưu trên trình duyệt đã tạo phòng, chưa có đăng nhập.
- Không lưu lịch sử: người vào sau không thấy phụ đề và chat cũ.
- Lời nói của người bật phụ đề được gửi tới dịch vụ nhận dạng và Gemini. Gemini free tier dùng nội dung gửi lên để cải thiện sản phẩm của Google, nên đừng dùng cho cuộc họp có thông tin nhạy cảm.

<div align="center">

Dự án cá nhân. © 2026 Hank62-dev.

</div>
