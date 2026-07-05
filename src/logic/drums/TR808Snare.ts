import * as Tone from 'tone'
import { applyPitchDrift, applyVariance, generateWhiteNoise } from '../DrumUtils'

export class TR808Snare {
    private noiseBuffer: AudioBuffer;

    constructor(private destination: Tone.ToneAudioNode) {
        this.noiseBuffer = generateWhiteNoise(Tone.getContext(), 0.5);
    }

    trigger(time: number, pitch: number, snappy: number, velocity: number = 0.8) {
        // Early exit if velocity is zero to optimize CPU
        if (velocity <= 0) return;

        // pitch maps to tone balance here (balance between low and high modes)
        const toneBalance = pitch;

        // Micro-randomization using shared utilities
        const vcaDecay = applyVariance(0.2, 0.02);
        const snappyDecayBase = 0.25 + snappy * 0.15;
        const snappyDecay = applyVariance(snappyDecayBase, 0.02);
        const noiseFilterFreq = applyVariance(1800, 0.02);

        // 808 Membrane modes: fixed at ~238Hz and ~476Hz according to research
        const oscLow = new Tone.Oscillator(applyPitchDrift(238, 1.0), "sine");
        const oscHigh = new Tone.Oscillator(applyPitchDrift(476, 1.0), "sine");
        oscLow.phase = Math.random() * 360;
        oscHigh.phase = Math.random() * 360;

        const gainLow = new Tone.Gain(0);
        const gainHigh = new Tone.Gain(0);

        oscLow.connect(gainLow);
        oscHigh.connect(gainHigh);
        gainLow.connect(this.destination);
        gainHigh.connect(this.destination);

        const safeVelocity = Math.max(0.001, velocity);

        // Independent envelopes for maximum authenticity as per research
        // High mode decays faster (approx 75% of low mode decay)
        gainLow.gain.setValueAtTime(safeVelocity * (1 - toneBalance), time);
        gainLow.gain.exponentialRampToValueAtTime(0.001, time + vcaDecay);

        gainHigh.gain.setValueAtTime(safeVelocity * toneBalance, time);
        gainHigh.gain.exponentialRampToValueAtTime(0.001, time + vcaDecay * 0.75);

        // Snappy Layer
        const noiseSrc = new Tone.BufferSource(this.noiseBuffer);
        // High-pass filter (>1800Hz) to prevent phase trap with tonal body
        // Q = 0.707 (Butterworth)
        const noiseFilter = new Tone.Filter({
            frequency: noiseFilterFreq,
            type: "highpass",
            Q: 0.707
        });
        const snappyGain = new Tone.Gain(0);

        noiseSrc.connect(noiseFilter);
        noiseFilter.connect(snappyGain);
        snappyGain.connect(this.destination);

        // Use random offset within noise buffer for unique hits
        const randomStart = Math.random() * (this.noiseBuffer.duration - snappyDecay - 0.1);

        snappyGain.gain.setValueAtTime(safeVelocity * 0.8, time);
        snappyGain.gain.exponentialRampToValueAtTime(0.001, time + snappyDecay);

        oscLow.start(time).stop(time + vcaDecay);
        oscHigh.start(time).stop(time + vcaDecay);
        noiseSrc.start(time, randomStart).stop(time + snappyDecay + 0.1);

        // Cleanup
        oscLow.onstop = () => {
            oscLow.dispose();
            oscHigh.dispose();
            gainLow.dispose();
            gainHigh.dispose();
        };
        noiseSrc.onended = () => {
            noiseSrc.dispose();
            noiseFilter.dispose();
            snappyGain.dispose();
        };
    }
}
