# Reaction Cam trong Meetly: kế hoạch triển khai

Làm cử chỉ → meme như một hiệu ứng camera của Meetly. Nguồn: bản kế hoạch "Reaction Cam (React + C#)" và một video mẫu.

## Khác gì so với bản gốc

| Bản gốc (đưa vào Google Meet) | Trong Meetly | Lý do |
|---|---|---|
| Trang `/output`, OBS Window Capture, camera ảo | Vẽ thẳng vào luồng camera trước khi gửi | Meetly tự là phòng họp, không cần OBS |
| API .NET 10, SQLite, trang `/library` | Cấu hình và ảnh meme lưu trong trình duyệt | Mỗi người dùng meme của mình, không cần máy chủ |
| Một người, một máy | Cả phòng cùng thấy | Meme nằm sẵn trong hình gửi đi |

Giữ nguyên từ bản gốc: nhận diện chạy trên máy, luật là hàm thuần, chống nhấp nháy (bật sau 200 ms, tắt sau 400 ms, giữ khung mặt 500 ms), khoảng cách chia cho bề rộng mặt.

## Cử chỉ

Ngưỡng là giá trị khởi đầu, canh lại bằng HUD. Thứ tự là ưu tiên.

| Cử chỉ | Điều kiện | Ghi chú |
|---|---|---|
| Thả tim | 2 tay, hai ngón cái chạm và hai ngón trỏ chạm | |
| Ôm đầu | 2 tay ở hai bên nửa trên khuôn mặt | Tay sau gáy bị khuất, dễ hụt |
| Che miệng | Ít nhất 1 tay đè lên vùng miệng | |
| Giơ bàn tay | `Open_Palm`, ngoài khung mặt | Có thể kiêm "giơ tay" của phòng |
| Chỉ vào camera | Ngón trỏ duỗi và hướng về ống kính | Có trong video mẫu, chưa có trong bản gốc |
| Ngạc nhiên | `jawOpen` > 0.5, không có tay gần mặt | |

## Cấu trúc

```
web/src/features/reaction-cam/
  model/   rules.ts (features, config) => key | null, debounce.ts, settings.ts
  lib/     detectors.ts (Face Landmarker, Gesture Recognizer), transformer.ts
  ui/      bật/tắt, chọn ảnh cho từng cử chỉ, HUD
```

`transformer.ts` mở rộng `VideoTransformer` của `@livekit/track-processors` 0.9.1. Mỗi track chỉ gắn được một processor, nên nó phải làm luôn phần làm mờ và nền ảo đang có, rồi mới vẽ meme lên trên.

Model và WASM tự host trong `web/public/mediapipe/` như phần nền ảo, và chỉ tải khi người dùng bật tính năng.

## Giai đoạn

| # | Việc | Đạt khi |
|---|---|---|
| 0 | Thử: transformer tự viết vẽ một ảnh bám mặt, chạy chung với làm mờ nền; đo FPS | Từ 20 FPS trên máy đang dùng; người bên kia thấy meme; chuyển sang tab khác 5 phút hình không đứng |
| 1 | Ngạc nhiên, HUD, chống nhấp nháy | Há miệng thì meme hiện và bám đúng mặt |
| 2 | Các cử chỉ tay, ưu tiên, unit test luật bằng điểm mốc ghi lại | Mỗi cử chỉ làm 10 lần, đúng ít nhất 8 |
| 3 | Bảng cài đặt: bật/tắt từng cử chỉ, đổi ảnh, phím 1-6 để bắn meme tay | Đổi ảnh có hiệu lực ngay, tải lại trang vẫn còn |
| 4 | Lỗi tải model, máy yếu thì tự tắt, thử trên điện thoại | Họp thử 2 người trong 30 phút không lỗi |

Giai đoạn 0 quyết định có làm tiếp hay không.

## Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Ba model (tách nền, mặt, tay) chạy cùng lúc làm tụt FPS | Nhận diện khoảng 10 lần mỗi giây, mặt và tay luân phiên; vẽ vẫn 30 FPS |
| Tab bị ẩn thì trình duyệt giảm tốc | Đo ở giai đoạn 0 |
| Tay che mất mặt | Giữ khung mặt cuối, ưu tiên luật tay |
| Ảnh meme có bản quyền hoặc hình người thật | Repo công khai: chỉ kèm ảnh tự vẽ hoặc emoji MIT đang có; người dùng tự tải ảnh của họ |
| Meme bật ngoài ý muốn giữa buổi họp nghiêm túc | Mặc định tắt, có phím tắt để tắt nhanh |

## Ngoài phạm vi

Đưa hình sang Google Meet, lè lưỡi, cử chỉ dùng khuỷu tay, đồng bộ meme giữa các máy.

## Tình trạng (2026-12-23)

Đã làm: xử lý hình ghép với thay nền, đủ 6 luật, chống nhấp nháy, cài đặt (bật tắt từng cử chỉ, đổi ảnh, phím 1–6 và 0, chỉ số nhận diện).

Đã đo bằng Chrome trên máy này, camera giả phát đoạn cắt từ video mẫu (640x360): 26–31 FPS, người kia thấy meme, che miệng nhận đúng.

Chưa kiểm bằng người thật: ôm đầu, thả tim, giơ tay, chỉ vào camera, ngạc nhiên; 5 phút ở tab khác; điện thoại; tiêu chí 8/10.

Thêm sau đó: chữ T (tạm dừng), chắp tay lạy, che mắt, thích, không thích, chữ V (12 cử chỉ; phím 1–9, bấm vào hình để thử). Chắp tay có đường dự phòng khi model chỉ thấy một tay.
