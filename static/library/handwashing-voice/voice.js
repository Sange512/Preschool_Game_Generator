// 单通道语音播放：任何时候只响一条，新的一条会打断旧的，避免过时声音叠在一起。
// 只依赖一个 <audio>，因此不会出现多条声音互相追赶；重播走浏览器缓存，几乎无延迟。
export const CLIPS = [
  'intro_walk', 'intro_reach',
  'intro_welcome', 'step_wet', 'wet_done', 'step_soap', 'soap_done',
  'step_rub', 'rub_start', 'rub_all', 'step_rinse',
  'rinse_done', 'step_dry', 'dry_one', 'complete',
  'view_palm', 'view_back', 'view_gaps',
  // 搓洗完成提示：按「哪只手哪个面刚搓完、接下来该去哪」直接选一句现成的整句
  'rub_left_palm', 'rub_right_palm', 'rub_left_back', 'rub_right_back',
  'rub_left_gaps', 'rub_right_gaps',
  'face_palm_to_back', 'face_palm_to_gaps', 'face_back_to_palm',
  'face_back_to_gaps', 'face_gaps_to_palm', 'face_gaps_to_back',
  'already_wet', 'need_water_first', 'need_soap_first',
  'still_dirty', 'already_rinsed', 'still_dirty_dry', 'need_rinse',
];

export class Voice {
  constructor({dir = 'audio/', volume = 0.9, debounce = 700} = {}) {
    this.dir = dir;
    this.debounce = debounce;
    this.el = new Audio();
    this.el.preload = 'auto';
    this.el.volume = volume;
    this.muted = false;
    this.current = null;      // 正在播的 key
    this.last = null;         // 上一条播过的 key（供「再听一遍」）
    this.lastAt = 0;
    this.queue = [];
    this.history = [];        // 播放顺序记录，供自动化测试核对「先说什么、后说什么」
    this.el.addEventListener('ended', () => { this.current = null; this.drain(); });
    this.el.addEventListener('error', () => { this.current = null; this.drain(); });
  }

  drain() {
    const next = this.queue.shift();
    if (next) this.start(next);
  }

  start(key) {
    this.el.src = `${this.dir}${key}.mp3`;
    this.current = key;
    this.last = key;
    this.lastAt = performance.now();
    this.history.push(key);
    if (this.history.length > 40) this.history.shift();
    const played = this.el.play();
    if (played && played.catch) played.catch(() => { this.current = null; this.drain(); });
  }

  // queue:true 时排在上一条之后，用于「先说问候，再讲下一步」。
  play(key, {force = false, queue = false} = {}) {
    if (!key || this.muted) return;
    const now = performance.now();
    if (!force && key === this.current) return;
    if (!force && key === this.last && now - this.lastAt < this.debounce) return;
    if (queue) {
      this.queue.push(key);
      if (!this.current) this.drain();
      return;
    }
    this.queue.length = 0;
    this.start(key);
  }

  playSequence(keys) {
    if (this.muted || !keys.length) return;
    this.queue = keys.slice(1);
    this.start(keys[0]);
  }

  replay() {
    if (this.muted) this.setMuted(false);
    if (this.last) this.play(this.last, {force: true});
  }

  stop() {
    this.queue.length = 0;
    this.el.pause();
    try { this.el.currentTime = 0; } catch { /* 尚未加载时忽略 */ }
    this.current = null;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.muted) this.stop();
    return this.muted;
  }

  toggleMuted() {
    return this.setMuted(!this.muted);
  }
}
