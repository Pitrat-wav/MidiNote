import * as Tone from 'tone'
import { applyPitchDrift, applyVariance } from '../DrumUtils'

export class TR808HiHat {
    private frequencies = [205.3, 304.4, 369.6, 522.7, 800, 540];
    private activeVoices: Set<{ oscillators: Tone.Oscillator[], envGain: Tone.Gain, mixGain: Tone.Gain, bpf1: Tone.Filter, bpf2: Tone.Filter, hpf: Tone.Filter }> = new Set();

    constructor(private destination: Tone.ToneAudioNode) { }

    trigger(time: number, isOpen: boolean, pitch: number, decay: number, velocity: number = 0.8) {
        if (velocity <= 0) return;

        // Create nodes
        const mixGain = new Tone.Gain(0.15);
        const bpf1 = new Tone.Filter(3440, "bandpass");
        const bpf2 = new Tone.Filter(7100, "bandpass");
        const envGain = new Tone.Gain(0);
        const hpf = new Tone.Filter(7000, "highpass");

        // Pitch Multiplier (0.8x to 1.2x)
        const pitchMultiplier = 0.8 + pitch * 0.4;

        // Create 6 Square Wave Oscillators (Schmitt Trigger Matrix)
        const oscillators = this.frequencies.map(freq => {
            const driftedFreq = applyPitchDrift(freq * pitchMultiplier, 2.0); // +/- 2 cents
            const osc = new Tone.Oscillator(driftedFreq, "square");
            osc.phase = Math.random() * 360;
            osc.connect(mixGain);
            return osc;
        });

        // Routing Graph
        mixGain.connect(bpf1);
        mixGain.connect(bpf2);
        bpf1.connect(envGain);
        bpf2.connect(envGain);
        envGain.connect(hpf);
        hpf.connect(this.destination);

        // Filter Q values and randomization
        bpf1.Q.value = 1.5;
        bpf2.Q.value = 1.5;
        bpf1.frequency.value = applyVariance(3440, 0.02);
        bpf2.frequency.value = applyVariance(7100, 0.02);
        hpf.frequency.value = applyVariance(7000, 0.02);

        // Decay: Closed Hat (40-60ms), Open Hat (300-500ms)
        const decayBase = isOpen ? (0.3 + decay * 0.2) : (0.04 + decay * 0.02);
        const decayTime = applyVariance(decayBase, 0.02);

        // VCA Envelope
        envGain.gain.setValueAtTime(Math.max(0.001, velocity), time);
        envGain.gain.exponentialRampToValueAtTime(0.001, time + decayTime);

        const voice = { oscillators, envGain, mixGain, bpf1, bpf2, hpf };
        this.activeVoices.add(voice);

        // Scheduling
        oscillators.forEach(osc => {
            osc.start(time).stop(time + decayTime);
        });

        // Disposal
        oscillators[0].onstop = () => {
            oscillators.forEach(o => o.dispose());
            mixGain.dispose();
            bpf1.dispose();
            bpf2.dispose();
            envGain.dispose();
            hpf.dispose();
            this.activeVoices.delete(voice);
        };
    }

    stop(time: number) {
        this.activeVoices.forEach(voice => {
            voice.envGain.gain.cancelScheduledValues(time);
            voice.envGain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);
            // Oscillators will stop naturally because of .stop(time + decayTime) scheduled in trigger
            // But if we want immediate stop, we could call .stop(time + 0.02) on oscillators too.
            voice.oscillators.forEach(osc => osc.stop(time + 0.02));
        });
        this.activeVoices.clear();
    }
}
