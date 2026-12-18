# Dựng video ngắn tiếng Việt cho Facebook và YouTube

## Chọn nhịp kể cho từng tập

Ưu tiên bản dọc cho Facebook Reels và YouTube Shorts, đồng thời giữ bố cục ngang cho YouTube. Khi chưa có yêu cầu thời lượng cụ thể, hãy để câu chuyện quyết định độ dài video ngắn. Tổng thời lượng mỗi tập bằng tổng thời gian cần cho từng cảnh sau khi căn lời thoại và chuyển động.

- Mở bằng một câu hỏi gần gũi hoặc một hình ảnh gây tò mò. Cuối video cần trả lời được điều đã gợi ra.
- Khi câu trả lời đến sớm, thử tìm trở ngại tiếp theo trên chính hành trình ấy. Trong tập 001, khi đã thấy tin nhắn đi bằng ánh sáng, người xem lại thấy ánh sáng yếu dần.
- Dùng từng cảnh để bổ sung một ý, một khám phá hoặc một cảm xúc. Cắt phần lặp lại và giữ đủ lâu để người xem kịp nhận ra chi tiết quan trọng.
- Giữ một điểm nhận diện khi đổi tỷ lệ, chẳng hạn xung sáng màu vàng từ sợi quang ra biển. Để người xem thấy cả trạng thái trước và sau khi thiết bị tác động lên nó.
- Nghe giọng đọc ở tốc độ tự nhiên rồi căn chuyển động, nhãn và phụ đề. Khi cần theo dõi nhiều chi tiết, giãn nhịp hoặc cho từng nhãn hiện lần lượt.
- Xem thử ở kích thước điện thoại cả khi bật và tắt tiếng. Khi có số liệu sau đăng, đối chiếu đoạn người xem rời đi hoặc xem lại với nội dung và nhịp của cảnh đó.

## Các tập đã dựng

Chạy lệnh từ thư mục gốc của repo. Làm theo [hướng dẫn cài trên Windows](../docs/ARCHITECTURE.md#windows-setup) để cài Node, Python và FFmpeg. Nếu dùng VieNeu, chạy bước `--setup` một lần để tải mô hình vào máy.

| Tập | Mã nguồn | Thời lượng | Giọng đã căn nhịp |
| --- | --- | --- | --- |
| 001 | [Tin nhắn vượt Đại Tây Dương](001-tin-nhan-vuot-dai-duong/) | 34,4 giây | Adam Tốp Tốp qua Voice Studio, 0,9× |
| 002 | [Vì sao mưa giữa biển không mặn?](002-bien-va-mua/) | 54 giây | Hải Đăng |
| 003 | [Nếu Mặt Trăng tự quay, sao ta cứ thấy cùng một mặt?](003-mat-trang-tu-quay/) | 47,5 giây | Voice Studio, 0,9× |

## Xem thử và kiểm tra

Chạy `npm.cmd run serve` rồi mở [tập 1](http://127.0.0.1:4173/projects/001-tin-nhan-vuot-dai-duong/index.html), [tập 2](http://127.0.0.1:4173/projects/002-bien-va-mua/index.html) hoặc [tập 3](http://127.0.0.1:4173/projects/003-mat-trang-tu-quay/index.html). Trang này xem trước phần hình. Thêm `?aspect=9:16` để xem bản dọc.

```powershell
node core/render/readcheck.mjs projects/001-tin-nhan-vuot-dai-duong --aspect both
node core/render/readcheck.mjs projects/002-bien-va-mua --aspect both
node core/render/readcheck.mjs projects/003-mat-trang-tu-quay --aspect both
```

## Tập 001 · Wi-Fi dưới biển?

| Kênh | Video | Ảnh bìa | Kích thước |
| --- | --- | --- | --- |
| Facebook Reels và YouTube Shorts | `reels-shorts.mp4` | `reels-shorts.jpg` | 1080 × 1920 |
| YouTube ngang | `youtube.mp4` | `youtube.jpg` | 1920 × 1080 |

Hai bản có phụ đề trực tiếp trên hình. Bản dọc chừa khoảng trống ở đáy và cạnh phải cho giao diện phát. Bản ngang đặt lời thoại trên một dòng. Cả hai dành gần hai giây cuối để đọc trọn lời đáp “Mẹ đây!” trên điện thoại. Lệnh dựng ảnh bìa dùng cùng cảnh 3D qua chế độ `?cover=1`.

Từ giây 6,7 đến 11,2, máy quay lùi từ cửa sổ chung cư để lộ khu phố ven biển. Mặt đường nâng lên, lớp đất hạ xuống và tín hiệu đi theo cáp ngầm tới bờ biển. [Cảnh khu phố](001-tin-nhan-vuot-dai-duong/district.mjs) chuyển thể từ [mẫu #106](../styles/civic-infra-exploded/STYLE.md). Cảnh tiếp theo dành 4,2 giây để người xem phân biệt lớp giáp thép với sợi quang rồi mới đi sâu vào lõi cáp.

Từ giây 19,2 đến 26,9, một xung sáng yếu dần rồi đi qua bộ khuếch đại. Phụ đề chuyển sang câu “Sao vượt nổi đại dương?” khi máy quay rời lõi cáp. Đợi xung tới thiết bị mới hiện vế “tín hiệu lại mạnh lên.” Ở giây 32,32, phụ đề nhường chỗ cho câu trả lời của mẹ.

### Giọng của kênh

Dùng `projects/audio.mjs` để thu bằng Voice Studio. Lệnh `core/build-film.mjs --with-voice` dùng cấu hình TTS của trang xem trước. Tập 001 đã căn theo giọng **Adam Tốp Tốp** ở tốc độ **0,9×**. Tập 002 vẫn dùng Hải Đăng ngoại tuyến.

Nếu dùng chung máy chủ với FlowKit, tạo tệp `.env` tại thư mục gốc của repo này, thay `<ma-giong>` bằng mã hồ sơ của kênh. Tệp này được Git bỏ qua. Giữ khóa API bên ngoài thư mục mà máy chủ xem trước có thể phục vụ.

```dotenv
EXPLAINER_VOICE_ENV=../flowkit/.env
EXPLAINER_VOICE_PROFILE_ID=<ma-giong>
```

Lệnh thu đọc cặp `OMNIVOICE_URL` và `OMNIVOICE_API_KEY` từ môi trường chạy hoặc từ tệp được chỉ định. Đường dẫn tương đối tính từ gốc repo. Giọng ưu tiên theo thứ tự `EXPLAINER_VOICE_PROFILE_ID` trong môi trường chạy, cùng biến đó trong `.env` cục bộ, rồi `OMNIVOICE_PROFILE_ID` của dịch vụ. Có thể dùng riêng ba biến `OMNIVOICE_*` trong môi trường nếu không dùng FlowKit.

### Thu và dựng lại

Đã kiểm tra trên Node 24 với FFmpeg, NumPy và SciPy. Lệnh thu xuất `narration.wav` chỉ có lời đọc, `mix.wav` có cả nhạc và hiệu ứng, cùng `captions.srt`. Cả ba dùng chung mốc thời gian. Chạy lại sẽ thay các tệp cùng tên ở thư mục đích.

```powershell
$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
node projects/audio.mjs 001
$episode = "001-tin-nhan-vuot-dai-duong"
$dest = "out/$episode/facebook-youtube/hai-chu/voice-studio"
node core/render/render-video.mjs "projects/$episode" --aspect 9:16 --fps 30 --audio "$dest/mix.wav" --out "$dest/reels-shorts.mp4"
node core/render/render-video.mjs "projects/$episode" --aspect 16:9 --fps 30 --audio "$dest/mix.wav" --out "$dest/youtube.mp4"
node "projects/$episode/covers.mjs" "$dest"
```

Lệnh thu lấy các đoạn đã có ở `out/001-tin-nhan-vuot-dai-duong/wifi/voice-studio/takes` và chỉ gửi câu mới hoặc đã sửa tới máy chủ Voice Studio. Đổi giọng, tốc độ hay máy chủ cũng tạo bản thu mới. Khi chỉ chỉnh nhịp, lệnh dùng lại các bản thu. Các bản cũ được lưu riêng ở `wifi` (20 giây), `facebook-youtube/voice-studio` (21 giây), `facebook-youtube/khu-pho/voice-studio` (24 giây) và `facebook-youtube/nhip-moi/voice-studio` (30 giây).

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

## Tập 003 · Nếu Mặt Trăng tự quay, sao ta cứ thấy cùng một mặt?

Để thử hai cách chuyển động, hãy nhìn ngọn đèn vàng trên Mặt Trăng. Ở lần đầu, đèn giữ nguyên hướng trong không gian. Ở lần sau, đèn xoay nửa vòng khi Mặt Trăng đi được nửa quỹ đạo. Từ giây 41,7, máy quay nhìn ngược về Trái Đất từ bên cạnh ngọn đèn.

Tập này dùng [cấu hình Voice Studio của kênh](#giọng-của-kênh). Lệnh thu lưu các đoạn đọc trong `takes/` ở thư mục đích. Khi đổi nhạc hoặc dời mốc cắt cảnh, lệnh sẽ dùng lại những câu đã thu. Hai bản MP4 có phụ đề sẵn trên hình. Thư mục đích cũng có ảnh bìa JPG, phụ đề rời `captions.srt`, giọng đọc `narration.wav` và bản phối `mix.wav`.

```powershell
$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
$episode = "003-mat-trang-tu-quay"
$dest = "out/$episode/voice-studio"
node projects/audio.mjs 003
node core/render/readcheck.mjs "projects/$episode" --aspect both
node core/render/render-video.mjs "projects/$episode" --aspect 9:16 --fps 30 --audio "$dest/mix.wav" --out "$dest/reels-shorts.mp4"
node core/render/render-video.mjs "projects/$episode" --aspect 16:9 --fps 30 --audio "$dest/mix.wav" --out "$dest/youtube.mp4"
node "projects/$episode/covers.mjs"
```

### Mô hình và nguồn dữ liệu

Mốc 27,3 ngày là chu kỳ quỹ đạo so với các sao, cũng là thời gian Mặt Trăng tự quay một vòng. Từ trăng tròn đến trăng tròn là khoảng 29,5 ngày. Xem [NASA giải thích chuyển động tự quay](https://science.nasa.gov/moon/top-moon-questions/), [khóa thủy triều](https://science.nasa.gov/moon/tidal-locking/) và [dao động biểu kiến của Mặt Trăng](https://science.nasa.gov/moon/moon-phases/).

Đèn và phi hành gia là chi tiết giả tưởng. Mô hình dùng quỹ đạo tròn, phóng đại kích thước hai thiên thể so với khoảng cách và tăng tốc thời gian. Góc chiếu sáng, mây và tốc độ Trái Đất tự quay được chọn để nhìn rõ chuyển động. Ở cảnh khóa thủy triều, máy quay đi cùng đường nối hai tâm nên ta chỉ thấy phần quay nhanh hơn chuyển động quỹ đạo.

Hai tệp `lroc_color_2k.jpg` và `ldem_3_8bit.jpg` trong [maps](003-mat-trang-tu-quay/maps/) lấy từ [CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) của NASA Scientific Visualization Studio, Ernie Wright, LRO, LROC/Arizona State University và LOLA. Bản đồ `bluemarble-2048.png` lấy từ [Blue Marble](https://science.nasa.gov/svs/blue-marble-a-seamless-image-mosaic-of-the-earth-wms/) của NASA Scientific Visualization Studio, Eric Sokolowsky và nhóm MODIS.

## Chỉnh nội dung

Mỗi tập có một `timeline.mjs`. Trường `lines` chia phụ đề thành hai dòng cho màn hình dọc. Trường `spoken` cho phép điều chỉnh phát âm riêng. Mốc cắt cảnh tính từ `seconds` ở 30 khung hình mỗi giây. Dùng `leadIn` để thêm khoảng chờ tính bằng giây cho cả giọng đọc và phụ đề đầu cảnh. Dùng `subtitleOut` để phụ đề biến mất trước khi cảnh kết thúc, chẳng hạn khi máy quay tiến sát vật thể. Nếu lời đọc vượt thời lượng cảnh, hãy tăng `seconds` hoặc chỉnh câu cho gọn hơn. Chạy lại lệnh âm thanh và kiểm tra cả hai tỷ lệ sau khi sửa.

Để hiện lần lượt hai vế trong cùng một bản thu, đặt `splitAt` bằng số giây tính từ đầu cảnh đến lúc thay vế đầu bằng vế sau. Cảnh dùng tính năng này cần có đúng hai phần trong `lines`. Khi vẽ phụ đề, dùng `cue.captions` như trong [tập 001](001-tin-nhan-vuot-dai-duong/scene.mjs) để khớp với tệp SRT.

Tập 001 minh họa [chặng Wi-Fi tới bộ phát](https://www.cisco.com/site/us/en/learn/topics/networking/what-is-a-wi-fi-network.html), [cấu tạo cáp quang biển](https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions) và [bộ khuếch đại quang](https://in.nec.com/en_IN/case/cani/index.html). Đường trên địa cầu minh họa hai thành phố, không thể hiện vị trí thực của tuyến cáp.

Tập 1 chuyển thể từ mẫu [3d-globe-network](../styles/3d-globe-network/demo/index.html). Dữ liệu bờ biển lấy từ [Natural Earth](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) thuộc phạm vi công cộng. Tập 2 có phần dựng 3D trong `studio/` và tiếng sóng, mưa trong `shore.mjs`. Các tệp dựng tạm, mô hình giọng đọc và video xuất ra nằm ngoài Git.
