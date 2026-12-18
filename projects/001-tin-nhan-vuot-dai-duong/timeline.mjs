import { timeline } from "../timeline.mjs";

export const edition = "hai-chu";
export const replyAt = 2.02; // Seconds after we reach the receiving phone.
const lastShot = 4.1;

const shots = [
  {
    shot: "send",
    title: "Gửi bằng Wi-Fi",
    seconds: 3.9,
    lines: ["Gửi bằng Wi-Fi, sao hai chữ này", "lại lặn xuống biển?"],
    spoken: "Gửi bằng quai phai, sao hai chữ này lại lặn xuống biển?",
    seed: 307,
  },
  {
    shot: "wifi",
    title: "Chặng đầu",
    seconds: 2.8,
    leadIn: 0.12,
    subtitleOut: 0.55,
    lines: ["Wi-Fi chỉ đưa tin", "đến bộ phát."],
    spoken: "Quai phai chỉ đưa tin đến bộ phát.",
    seed: 308,
  },
  {
    shot: "district",
    title: "Dưới lòng đường",
    seconds: 4.5,
    leadIn: 0.4,
    subtitleOut: 0.84,
    lines: ["Tín hiệu theo cáp ngầm", "dưới phố ra bờ biển."],
    seed: 314,
  },
  {
    shot: "cutaway",
    title: "Cáp quang biển",
    seconds: 4.2,
    leadIn: 0.16,
    subtitleOut: 0.66,
    lines: ["Dưới lớp giáp thép là những", "sợi thủy tinh mảnh như tóc."],
    seed: 309,
  },
  {
    shot: "fiber",
    title: "Xung sáng",
    seconds: 3.8,
    subtitleOut: 0.26,
    lines: ["Hai chữ “Mẹ ơi!” được mã hóa", "thành những xung sáng."],
    spoken: "Hai chữ mẹ ơi, được mã hóa thành những xung sáng.",
    seed: 310,
  },
  {
    shot: "loss",
    title: "Tín hiệu yếu dần",
    seconds: 3.8,
    splitAt: 1.94,
    subtitleOut: 0.22,
    lines: ["Nhưng ánh sáng yếu dần.", "Sao vượt nổi đại dương?"],
    seed: 315,
  },
  {
    shot: "boost",
    title: "Bộ khuếch đại",
    seconds: 3.9,
    splitAt: 1.8,
    leadIn: 0.1,
    subtitleOut: 0.56,
    lines: ["Cứ qua một bộ khuếch đại,", "tín hiệu lại mạnh lên."],
    seed: 311,
  },
  {
    shot: "atlas",
    title: "Vượt Đại Tây Dương",
    seconds: 3.4,
    leadIn: 0.34,
    subtitleOut: 0.34,
    lines: ["Từ New York, tin nhắn", "đã tới Luân Đôn."],
    seed: 312,
  },
  {
    shot: "receive",
    title: "Tin nhắn đến",
    seconds: lastShot,
    leadIn: 0.15,
    subtitleOut: lastShot - replyAt,
    lines: ["Mẹ cũng nhắn lại", "hai chữ…"],
    spoken: "Mẹ cũng nhắn lại hai chữ.",
    seed: 313,
  },
];

const film = timeline({
  id: "tin-nhan-vuot-dai-duong",
  bgm: "bento_warm",
  mix: { gain: 0.16, fade: 0.52, temperature: 0.8, studioSpeed: 0.9, atlantic: true },
  subtitleIn: 0.05,
  shots,
  events: [],
});

// The foley follows the edits even when a voice take changes a shot's length.
export const shotsByName = Object.fromEntries(film.cues.map((cue) => [cue.shot, cue]));
// The cut lands on the second question. The chime lands as the answer fades in.
export const exitGlassAt = shotsByName.loss.splitAt / shotsByName.loss.seconds;
export const amplifyAt = (shotsByName.boost.splitAt + 0.09) / shotsByName.boost.seconds;
const at = (shot, seconds, sfx, gain) => ({ t: shotsByName[shot].start + seconds, sfx, gain });
const during = (shot, fraction, sfx, gain) => at(shot, shotsByName[shot].seconds * fraction, sfx, gain);
film.stage.events = [
  at("send", 0.14, "click", 0.25),
  at("send", 0.31, "pop", 0.22),
  at("send", 1.36, "sub_drop", 0.18),
  during("wifi", 0.14, "data_tick", 0.13),
  during("wifi", 0.54, "data_tick", 0.12),
  at("district", -0.19, "whoosh", 0.12),
  during("district", 0.15, "click", 0.13),
  during("district", 0.41, "sub_drop", 0.14),
  during("district", 0.49, "data_tick", 0.12),
  during("district", 0.74, "data_tick", 0.11),
  at("cutaway", -0.29, "whoosh", 0.14),
  during("cutaway", 0.16, "shutter", 0.11),
  during("cutaway", 0.34, "click", 0.17),
  during("cutaway", 0.53, "click", 0.14),
  at("fiber", -0.73, "riser", 0.064),
  during("fiber", 0.27, "data_tick", 0.12),
  during("fiber", 0.49, "data_tick", 0.12),
  during("fiber", 0.65, "data_tick", 0.11),
  during("loss", exitGlassAt, "sub_drop", 0.11),
  during("boost", amplifyAt, "chime", 0.19),
  at("atlas", -0.33, "whoosh", 0.15),
  during("atlas", 0.24, "data_tick", 0.12),
  during("atlas", 0.78, "data_tick", 0.12),
  at("receive", 0.1, "pop", 0.21),
  at("receive", replyAt + 0.07, "pop", 0.17),
];

export default film;
