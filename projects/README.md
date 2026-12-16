# Dựng lại hai video tiếng Việt

Chạy lệnh từ thư mục gốc của repo. Làm theo [hướng dẫn cài trên Windows](../docs/ARCHITECTURE.md#windows-setup) để cài gói Node, Python và FFmpeg. Phần thu lời dùng VieNeu trong `.venv`. Chạy bước `--setup` một lần để tải mô hình, sau đó có thể thu ngoại tuyến.

| Tập | Mã nguồn | Thời lượng | Giọng đã căn nhịp |
| --- | --- | --- | --- |
| 001 | [Tin nhắn vượt Đại Tây Dương](001-tin-nhan-vuot-dai-duong/) | 24 giây | Hải Đăng, Quỳnh Anh |
| 002 | [Vì sao mưa giữa biển không mặn?](002-bien-va-mua/) | 54 giây | Hải Đăng |

## Xem thử và kiểm tra

Chạy `npm.cmd run serve` rồi mở [tập 1](http://127.0.0.1:4173/projects/001-tin-nhan-vuot-dai-duong/index.html) hoặc [tập 2](http://127.0.0.1:4173/projects/002-bien-va-mua/index.html). Trang này xem trước phần hình. Thêm `?aspect=9:16` để xem bản dọc.

```powershell
node core/render/readcheck.mjs projects/001-tin-nhan-vuot-dai-duong --aspect both
node core/render/readcheck.mjs projects/002-bien-va-mua --aspect both
```

## Thu lời và xuất MP4

Mỗi lệnh sau tạo `mix.wav` và `captions.srt` trong `out/<thư mục tập>/<giọng>/`. Chạy lại sẽ thay bản âm thanh và phụ đề của giọng đó.

```powershell
node projects/audio.mjs 001
node projects/audio.mjs 001 quynh-anh
node projects/audio.mjs 002
```

Chọn tập và giọng đã thu ở trên. Ví dụ này dựng cả hai tỷ lệ cho tập 2.

```powershell
$episode = "002-bien-va-mua"
$voice = "hai-dang"
$dest = "out/$episode/$voice"
node core/render/render-video.mjs "projects/$episode" --aspect 9:16 --audio "$dest/mix.wav" --out "$dest/doc.mp4"
node core/render/render-video.mjs "projects/$episode" --aspect 16:9 --audio "$dest/mix.wav" --out "$dest/ngang.mp4"
```

Để dựng tập 1, đặt `$episode` thành `"001-tin-nhan-vuot-dai-duong"`. Đặt `$voice` thành `"quynh-anh"` nếu muốn dùng giọng nữ.

## Chỉnh nội dung

Mỗi tập có một `timeline.mjs`. Trường `lines` chia phụ đề thành hai dòng cho màn hình dọc. Trường `spoken` cho phép đọc số và đơn vị thành chữ. Mốc cắt cảnh tính từ `seconds` ở 30 khung hình mỗi giây. Nếu câu dài quá cảnh, lệnh thu sẽ báo số cảnh để bạn rút ngắn câu hoặc tăng `tempo`. Sau khi sửa, thu lại và kiểm tra cả hai tỷ lệ.

Tập 1 chuyển thể từ mẫu [3d-globe-network](../styles/3d-globe-network/demo/index.html). Dữ liệu bờ biển lấy từ [Natural Earth](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) thuộc phạm vi công cộng. Tập 2 có phần dựng 3D trong `studio/` và tiếng sóng, mưa trong `shore.mjs`. Các tệp dựng tạm, mô hình giọng đọc và video xuất ra nằm ngoài Git.
