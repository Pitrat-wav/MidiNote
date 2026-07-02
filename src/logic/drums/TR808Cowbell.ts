import * as Tone from 'tone'
import { applyPitchDrift, applyVariance } from '../DrumUtils'

export class TR808Cowbell {
    private activeGains: Set<Tone.Gain> = new Set();

    constructor(private destination: Tone.ToneAudioNode) { }

    trigger(time: number, pitch: number, decay: number, velocity: number = 0.8) {
        if (velocity <= 0) return;

        // Core: Dual square wave oscillators from Schmitt trigger matrix
        // Standard frequencies: 540Hz and 800Hz
        const pitchMultiplier = 0.5 + pitch; // Range approx 0.5x to 1.5x
        const freq1 = applyPitchDrift(540 * pitchMultiplier, 2.0);
        const freq2 = applyPitchDrift(800 * pitchMultiplier, 2.0);

        const osc1 = new Tone.Oscillator(freq1, "square");
        const osc2 = new Tone.Oscillator(freq2, "square");
        osc1.phase = Math.random() * 360;
        osc2.phase = Math.random() * 360;

        const mixGain = new Tone.Gain(0.5);
        const bpf = new Tone.Filter(applyVariance(800, 0.02), "bandpass");
        const hpf = new Tone.Filter(applyVariance(500, 0.02), "highpass");
        const vca = new Tone.Gain(0);

        osc1.connect(mixGain);
        osc2.connect(mixGain);
        mixGain.connect(bpf);
        bpf.connect(hpf);
        hpf.connect(vca);
        vca.connect(this.destination);

        const decayTime = applyVariance(0.1 + decay * 0.4, 0.02);

        vca.gain.setValueAtTime(Math.max(0.001, velocity), time);
        vca.gain.exponentialRampToValueAtTime(0.001, time + decayTime);

        this.activeGains.add(vca);

        osc1.start(time).stop(time + decayTime);
        osc2.start(time).stop(time + decayTime);

        const onEnd = () => {
            osc1.dispose();
            osc2.dispose();
            mixGain.dispose();
            bpf.dispose();
            hpf.dispose();
            vca.dispose();
            this.activeGains.delete(vca);
        };

        osc1.onstop = onEnd;
        setTimeout(onEnd, (decayTime + 0.5) * 1000);
    }

    stop(time: number) {
        this.activeGains.forEach(vca => {
            vca.gain.cancelScheduledValues(time);
            vca.gain.exponentialRampToValueAtTime(0.001, time + 0.02);
        });
        this.activeGains.clear();
    }
}
