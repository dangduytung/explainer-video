import { timeline } from "../timeline.mjs";

const shots = [
  {
    shot: "send",
    title: "Gửi bằng Wi-Fi",
    seconds: 3,
    lines: ["Gửi bằng Wi-Fi, sao tin nhắn", "lại lặn xuống biển?"],
    spoken: "Gửi bằng quai phai, sao tin nhắn lại lặn xuống biển?",
    seed: 307,
  },
  {
    shot: "wifi",
    title: "Chặng đầu",
    seconds: 2.8,
    leadIn: 0.12,
    subtitleOut: 0.32,
    lines: ["Wi-Fi chỉ đưa tin", "đến bộ phát."],
    spoken: "Quai phai chỉ đưa tin đến bộ phát.",
    seed: 308,
  },
  {
    shot: "district",
    title: "Dưới lòng đường",
    seconds: 4.5,
    leadIn: 0.7,
    subtitleOut: 0.84,
    lines: ["Tín hiệu theo cáp ngầm", "dưới phố ra bờ biển."],
    seed: 314,
  },
  {
    shot: "cutaway",
    title: "Cáp quang biển",
    seconds: 4,
    leadIn: 0.22,
    subtitleOut: 0.91,
    lines: ["Còn để vượt biển,", "tin đi qua cáp quang."],
    seed: 309,
  },
  {
    shot: "fiber",
    title: "Xung sáng",
    seconds: 3.5,
    subtitleOut: 0.26,
    lines: ["Trong sợi thủy tinh, tin nhắn", "đi dưới dạng xung sáng."],
    seed: 310,
  },
  {
    shot: "boost",
    title: "Bộ khuếch đại",
    seconds: 3.5,
    leadIn: 0.3,
    subtitleOut: 0.54,
    lines: ["Tín hiệu yếu dần?", "Đã có bộ khuếch đại."],
    seed: 311,
  },
  {
    shot: "atlas",
    title: "Vượt Đại Tây Dương",
    seconds: 3.5,
    leadIn: 0.54,
    subtitleOut: 0.46,
    lines: ["Vượt hàng nghìn cây số", "trong chớp mắt…"],
    seed: 312,
  },
  {
    shot: "receive",
    title: "Tin nhắn đến",
    seconds: 4.1,
    lines: ["Chỉ để gửi hai chữ…", "“Mẹ ơi!”"],
    spoken: "Chỉ để gửi hai chữ... Mẹ ơi!",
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
  at("boost", 0.03, "sub_drop", 0.2),
  during("boost", 0.62, "chime", 0.21),
  at("atlas", -0.33, "whoosh", 0.15),
  during("atlas", 0.24, "data_tick", 0.12),
  during("atlas", 0.78, "data_tick", 0.12),
  at("receive", 0.1, "pop", 0.21),
  at("receive", 2.09, "pop", 0.17),
];

// Clear the spoken caption as the reply arrives on the screen.
shotsByName.receive.subtitle.end = shotsByName.receive.start + 2.03;
export default film;
