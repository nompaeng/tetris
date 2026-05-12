class TetrisAudio {
  constructor() {
    this.audioCtx = null;
    this.playing = false;
    this.muted = false;
    this.noteIdx = 0;
    this.nextNoteTime = 0;
    this._timerId = null;
    this.beat = 60 / 160; // 160 BPM

    const A4=440, B4=493.88, C5=523.25, D5=587.33,
          E5=659.25, F5=698.46, G5=783.99, A5=880, R=0;

    // Korobeiniki (Tetris Theme A) — [freq_hz, beats]
    this.melody = [
      [E5,1],[B4,.5],[C5,.5],[D5,1],[C5,.5],[B4,.5],
      [A4,1],[A4,.5],[C5,.5],[E5,1],[D5,.5],[C5,.5],
      [B4,1.5],[C5,.5],[D5,1],[E5,1],
      [C5,1],[A4,1],[A4,2],
      [R,.5],[D5,1.5],[F5,.5],[A5,1],[G5,.5],[F5,.5],
      [E5,1.5],[C5,.5],[E5,1],[D5,.5],[C5,.5],
      [B4,1],[B4,.5],[C5,.5],[D5,1],[E5,1],
      [C5,1],[A4,1],[A4,2],
    ];
  }

  _init() {
    if (!this.audioCtx)
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  _scheduleNote(freq, startTime, dur) {
    const c = this.audioCtx;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.1, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur * 0.88);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(startTime);
    osc.stop(startTime + dur);
  }

  _scheduler() {
    if (!this.playing) return;
    const c = this.audioCtx;
    while (this.nextNoteTime < c.currentTime + 0.12) {
      const [freq, beats] = this.melody[this.noteIdx];
      const dur = beats * this.beat;
      if (freq > 0 && !this.muted) this._scheduleNote(freq, this.nextNoteTime, dur);
      this.nextNoteTime += dur;
      this.noteIdx = (this.noteIdx + 1) % this.melody.length;
    }
    this._timerId = setTimeout(() => this._scheduler(), 25);
  }

  play() {
    this._init();
    if (this.playing) return;
    this.playing = true;
    this.noteIdx = 0;
    this.nextNoteTime = this.audioCtx.currentTime + 0.05;
    this._scheduler();
  }

  pause() {
    this.playing = false;
    clearTimeout(this._timerId);
    if (this.audioCtx) this.audioCtx.suspend();
  }

  resume() {
    if (!this.audioCtx) return;
    this.playing = true;
    this.audioCtx.resume().then(() => {
      this.nextNoteTime = Math.max(this.nextNoteTime, this.audioCtx.currentTime + 0.05);
      this._scheduler();
    });
  }

  stop() {
    this.playing = false;
    clearTimeout(this._timerId);
    this.noteIdx = 0;
    if (this.audioCtx) this.audioCtx.suspend();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
