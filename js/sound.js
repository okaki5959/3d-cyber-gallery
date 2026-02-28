function createOscillator(ctx, type, freqSchedule, gainSchedule, duration) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;

    freqSchedule(osc.frequency, now);
    gainSchedule(gain.gain, now);

    osc.start(now);
    osc.stop(now + duration);
}

export const SoundManager = {
    ctx: null,

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playTransition() {
        this.init();
        if (!this.ctx) return;
        createOscillator(
            this.ctx,
            'sawtooth',
            (freq, now) => {
                freq.setValueAtTime(600, now);
                freq.exponentialRampToValueAtTime(50, now + 0.4);
            },
            (gain, now) => {
                gain.setValueAtTime(0.1, now);
                gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            },
            0.4
        );
    },

    playSelect() {
        this.init();
        if (!this.ctx) return;
        createOscillator(
            this.ctx,
            'square',
            (freq, now) => {
                freq.setValueAtTime(1200, now);
                freq.setValueAtTime(2400, now + 0.05);
            },
            (gain, now) => {
                gain.setValueAtTime(0.05, now);
                gain.setValueAtTime(0, now + 0.1);
            },
            0.1
        );
    },

    playCancel() {
        this.init();
        if (!this.ctx) return;
        createOscillator(
            this.ctx,
            'triangle',
            (freq, now) => {
                freq.setValueAtTime(300, now);
                freq.linearRampToValueAtTime(150, now + 0.15);
            },
            (gain, now) => {
                gain.setValueAtTime(0.1, now);
                gain.linearRampToValueAtTime(0.01, now + 0.15);
            },
            0.15
        );
    },
};
