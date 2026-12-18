import { timeline } from "../timeline.mjs";

const shots = [
  {
    shot: "sky",
    title: "Một mặt quen thuộc",
    seconds: 3.9,
    lines: ["Nếu Mặt Trăng tự quay,", "sao ta cứ thấy cùng một mặt?"],
  },
  {
    shot: "lamp",
    title: "Một ngọn đèn giả tưởng",
    seconds: 3.5,
    leadIn: 0.16,
    subtitleOut: 0.48,
    lines: ["Tưởng tượng ta bật", "một ngọn đèn vàng ngay đây."],
  },
  {
    shot: "fixed",
    title: "Thử bỏ chuyển động tự quay",
    seconds: 4.1,
    leadIn: 0.12,
    lines: ["Giả sử Mặt Trăng đi quanh Trái Đất,", "nhưng không tự quay."],
    splitAt: 2.42,
  },
  {
    shot: "hidden",
    title: "Khuất sau Mặt Trăng",
    seconds: 4.1,
    lines: ["Chỉ sau nửa vòng,", "ngọn đèn đã khuất sau Mặt Trăng."],
    splitAt: 1.44,
  },
  {
    shot: "rewind",
    title: "Thử lại",
    seconds: 3.3,
    lines: ["Giờ thử lại,", "cho Mặt Trăng tự quay cùng lúc."],
    splitAt: 1.24,
  },
  {
    shot: "turn",
    title: "Hai nửa vòng",
    seconds: 4,
    leadIn: 0.16,
    lines: ["Đi nửa vòng quanh Trái Đất,", "nó cũng tự xoay nửa vòng."],
    splitAt: 1.75,
  },
  {
    shot: "visible",
    title: "Vẫn thấy đèn",
    seconds: 2,
    leadIn: 0.12,
    lines: ["Đèn vẫn hướng về phía ta!"],
  },
  {
    shot: "orbit",
    title: "Một vòng quanh Trái Đất",
    seconds: 4.1,
    lines: ["Một vòng quanh Trái Đất", "mất khoảng 27 ngày."],
    spoken: "Một vòng quanh Trái Đất mất khoảng hai mươi bảy ngày.",
  },
  {
    shot: "spin",
    title: "Một vòng quanh trục",
    seconds: 3.2,
    leadIn: 0.18,
    subtitleOut: 0.35,
    lines: ["Tự quay một vòng", "cũng mất đúng chừng ấy."],
  },
  {
    shot: "tides",
    title: "Khóa thủy triều",
    seconds: 5.7,
    leadIn: 0.12,
    lines: ["Sức hút của Trái Đất đã làm\nMặt Trăng quay chậm dần,", "cho đến khi hai nhịp khớp nhau."],
    spoken: "Sức hút của Trái Đất đã làm Mặt Trăng quay chậm dần, cho đến khi hai nhịp khớp nhau.",
    splitAt: 3.32,
  },
  {
    shot: "ground",
    title: "Đứng bên ngọn đèn",
    seconds: 3.8,
    subtitleOut: 0.39,
    lines: ["Còn nếu bạn đứng cạnh", "ngọn đèn và ngước lên?"],
  },
  {
    shot: "home",
    title: "Nhìn về nhà",
    seconds: 5.8,
    leadIn: 0.12,
    lines: ["Bạn sẽ thấy Trái Đất tự quay,", "mà gần như chẳng đổi chỗ\ntrên bầu trời."],
    spoken: "Bạn sẽ thấy Trái Đất tự quay, mà gần như chẳng đổi chỗ trên bầu trời.",
    splitAt: 2.04,
    subtitleOut: 1.03,
  },
];

const film = timeline({
  id: "mat-trang-tu-quay",
  bgm: "minimal_pad",
  mix: { gain: 0.13, fade: 0.88, studioSpeed: 0.9, score: true },
  subtitleIn: 0.06,
  shots,
  events: [],
});
export const cuts = Object.fromEntries(film.cues.map((cue) => [cue.shot, cue]));
// Leave the quiet opening of these two takes free for the camera move.
cuts.orbit.subtitle.start += 0.94;
cuts.ground.subtitle.start += 0.62;
const at = (shot, dt, sfx, gain) => ({ t: cuts[shot].start + dt, sfx, gain });
film.stage.events = [
  at("sky", 0.05, "sub_drop", 0.11),
  at("lamp", 1.39, "click", 0.2),
  at("fixed", -0.71, "whoosh", 0.15),
  at("fixed", 2.48, "data_tick", 0.11),
  at("hidden", 1.43, "shutter", 0.11),
  at("rewind", 0.08, "whoosh", 0.12),
  at("rewind", 1.22, "click", 0.18),
  at("turn", 1.75, "data_tick", 0.11),
  at("visible", -0.16, "whoosh", 0.12),
  at("orbit", 0.14, "sub_drop", 0.12),
  at("spin", -0.25, "whoosh", 0.12),
  at("tides", 3.37, "chime", 0.11),
  at("ground", -0.37, "whoosh", 0.14),
  at("home", -0.94, "riser", 0.066),
];
export default film;
