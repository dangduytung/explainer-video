# Dựng video ngắn tiếng Việt cho Facebook và YouTube

## Chọn nhịp kể cho từng tập

Ưu tiên bản dọc cho Facebook Reels và YouTube Shorts, đồng thời giữ bố cục ngang cho YouTube. Khi chưa có yêu cầu thời lượng cụ thể, hãy để câu chuyện quyết định độ dài video ngắn. Tổng thời lượng mỗi tập bằng tổng thời gian cần cho từng cảnh sau khi căn lời thoại và chuyển động.

- Mở bằng một câu hỏi gần gũi hoặc một hình ảnh gây tò mò. Cuối video cần trả lời được điều đã gợi ra.
- Dùng từng cảnh để bổ sung một ý, một khám phá hoặc một cảm xúc. Cắt phần lặp lại và giữ đủ lâu để người xem kịp nhận ra chi tiết quan trọng.
- Nghe giọng đọc ở tốc độ tự nhiên rồi căn chuyển động, nhãn và phụ đề. Khi cần theo dõi nhiều chi tiết, giãn nhịp hoặc cho từng nhãn hiện lần lượt.
- Xem thử ở kích thước điện thoại cả khi bật và tắt tiếng. Khi có số liệu sau đăng, đối chiếu đoạn người xem rời đi hoặc xem lại với nội dung và nhịp của cảnh đó.

## Các tập đã dựng

Chạy lệnh từ thư mục gốc của repo. Làm theo [hướng dẫn cài trên Windows](../docs/ARCHITECTURE.md#windows-setup) để cài Node, Python và FFmpeg. Nếu dùng VieNeu, chạy bước `--setup` một lần để tải mô hình vào máy.

| Tập | Mã nguồn | Thời lượng | Giọng đã căn nhịp |
| --- | --- | --- | --- |
| 001 | [Tin nhắn vượt Đại Tây Dương](001-tin-nhan-vuot-dai-duong/) | 28,9 giây | Voice Studio, tiếng Việt, 0,9× |
| 002 | [Vì sao mưa giữa biển không mặn?](002-bien-va-mua/) | 54 giây | Hải Đăng |

## Xem thử và kiểm tra

Chạy `npm.cmd run serve` rồi mở [tập 1](http://127.0.0.1:4173/projects/001-tin-nhan-vuot-dai-duong/index.html) hoặc [tập 2](http://127.0.0.1:4173/projects/002-bien-va-mua/index.html). Trang này xem trước phần hình. Thêm `?aspect=9:16` để xem bản dọc.

```powershell
node core/render/readcheck.mjs projects/001-tin-nhan-vuot-dai-duong --aspect both
node core/render/readcheck.mjs projects/002-bien-va-mua --aspect both
```

## Tập 001 · Wi-Fi dưới biển?

| Kênh | Video | Ảnh bìa | Kích thước |
| --- | --- | --- | --- |
| Facebook Reels và YouTube Shorts | `reels-shorts.mp4` | `reels-shorts.jpg` | 1080 × 1920 |
| YouTube ngang | `youtube.mp4` | `youtube.jpg` | 1920 × 1080 |

Hai bản có phụ đề trực tiếp trên hình. Bản dọc chừa khoảng trống ở đáy và cạnh phải cho giao diện phát. Bản ngang đặt lời thoại trên một dòng. Cả hai dành gần hai giây cuối để đọc trọn lời đáp “Mẹ đây!” trên điện thoại. Lệnh dựng ảnh bìa dùng cùng cảnh 3D qua chế độ `?cover=1`.

Từ giây 5,8 đến 10,3, máy quay lùi từ cửa sổ chung cư để lộ khu phố ven biển. Mặt đường nâng lên, lớp đất hạ xuống và tín hiệu đi theo cáp ngầm tới bờ biển. [Cảnh khu phố](001-tin-nhan-vuot-dai-duong/district.mjs) chuyển thể từ [mẫu #106](../styles/civic-infra-exploded/STYLE.md). Cảnh tiếp theo dành 4 giây để người xem phân biệt lớp giáp thép với sợi quang rồi mới đi sâu vào lõi cáp.

Tập 001 dùng giọng mặc định của Voice Studio qua `OMNIVOICE_PROFILE_ID`. Cần thêm `OMNIVOICE_URL` và `OMNIVOICE_API_KEY`. Nếu đã có ba biến này trong môi trường, bỏ tùy chọn `--env-file`. Ví dụ dùng Node 20.6+ với Flowkit ở thư mục bên cạnh và NumPy, SciPy đã cài trong `.venv`.

```powershell
$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
node --env-file=../flowkit/.env projects/audio.mjs 001
$episode = "001-tin-nhan-vuot-dai-duong"
$dest = "out/$episode/facebook-youtube/nhip-moi/voice-studio"
node core/render/render-video.mjs "projects/$episode" --aspect 9:16 --fps 30 --audio "$dest/mix.wav" --out "$dest/reels-shorts.mp4"
node core/render/render-video.mjs "projects/$episode" --aspect 16:9 --fps 30 --audio "$dest/mix.wav" --out "$dest/youtube.mp4"
node "projects/$episode/covers.mjs" "$dest"
```

Lệnh thu lấy các đoạn đã có ở `out/001-tin-nhan-vuot-dai-duong/wifi/voice-studio/takes` và chỉ gửi câu mới hoặc đã sửa tới máy chủ Voice Studio. Đổi giọng, tốc độ hay máy chủ cũng tạo bản thu mới. Khi chỉ chỉnh nhịp, lệnh dùng lại các bản thu. Các bản cũ được lưu riêng ở `wifi` (20 giây), `facebook-youtube/voice-studio` (21 giây) và `facebook-youtube/khu-pho/voice-studio` (24 giây).

Để thu ngoại tuyến, dùng `node projects/audio.mjs 001 hai-dang` hoặc `node projects/audio.mjs 001 quynh-anh` sau khi cài VieNeu. Thay `voice-studio` trong đường dẫn đích bằng tên giọng tương ứng.

## Tập 002 · Biển và mưa

```powershell
node projects/audio.mjs 002
$episode = "002-bien-va-mua"
$voice = "hai-dang"
$dest = "out/$episode/$voice"
node core/render/render-video.mjs "projects/$episode" --aspect 9:16 --audio "$dest/mix.wav" --out "$dest/doc.mp4"
node core/render/render-video.mjs "projects/$episode" --aspect 16:9 --audio "$dest/mix.wav" --out "$dest/ngang.mp4"
```

## Chỉnh nội dung

Mỗi tập có một `timeline.mjs`. Trường `lines` chia phụ đề thành hai dòng cho màn hình dọc. Trường `spoken` cho phép điều chỉnh phát âm riêng. Mốc cắt cảnh tính từ `seconds` ở 30 khung hình mỗi giây. Dùng `leadIn` để thêm khoảng chờ tính bằng giây cho cả giọng đọc và phụ đề đầu cảnh. Dùng `subtitleOut` để phụ đề biến mất trước khi cảnh kết thúc, chẳng hạn khi máy quay tiến sát vật thể. Nếu lời đọc vượt thời lượng cảnh, hãy tăng `seconds` hoặc chỉnh câu cho gọn hơn. Chạy lại lệnh âm thanh và kiểm tra cả hai tỷ lệ sau khi sửa.

Tập 001 minh họa [chặng Wi-Fi tới bộ phát](https://www.cisco.com/site/us/en/learn/topics/networking/what-is-a-wi-fi-network.html), [cấu tạo cáp quang biển](https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions) và [bộ khuếch đại quang](https://www.nec.com/en/global/techrep/journal/g10/n01/pdf/100104.pdf). Đường trên địa cầu minh họa hai thành phố, không thể hiện vị trí thực của tuyến cáp.

Tập 1 chuyển thể từ mẫu [3d-globe-network](../styles/3d-globe-network/demo/index.html). Dữ liệu bờ biển lấy từ [Natural Earth](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) thuộc phạm vi công cộng. Tập 2 có phần dựng 3D trong `studio/` và tiếng sóng, mưa trong `shore.mjs`. Các tệp dựng tạm, mô hình giọng đọc và video xuất ra nằm ngoài Git.
