import * as Tone from 'tone'
import { applyPitchDrift, applyVariance } from '../DrumUtils'

export class TR808Kick {
    constructor(private destination: Tone.ToneAudioNode) { }

    trigger(time: number, pitch: number, decay: number, velocity: number = 0.8) {
        if (velocity <= 0) return;

        // pitch: 0.5 -> 52.5Hz, maps to 45-60Hz range
        const tune = 45 + pitch * 15;
        // decay: 0.5 -> 1.7s, maps to 0.4-3.0s range
        const decayTime = 0.4 + decay * 2.6;

        // 808 Kick Core: Bridged-T Network emulation (Sine wave)
        const osc = new Tone.Oscillator(tune, "sine");
        osc.phase = Math.random() * 360; // Analog phase randomization
        const masterGain = new Tone.Gain(0);

        osc.connect(masterGain);
        masterGain.connect(this.destination);

        // Micro-randomization using shared utilities
        const tuneDrift = applyPitchDrift(tune, 2.0); // +/- 1 cent

        // Research mentions "Damping": Accelerated decay in initial phase due to diodes.
        // We'll emulate this by having a two-stage amplitude envelope if needed,
        // but a single exponential ramp is the standard digital approximation.
        // Let's refine the pitch envelope to be more accurate.

        // Pitch Envelope: Start high (Tune * 2.5) and drop quickly (40-60ms) to simulate the membrane hit ('tonk')
        const startFreq = tuneDrift * 2.5;
        const endFreq = tuneDrift;
        const pitchDecay = applyVariance(0.05, 0.02);

        osc.frequency.setValueAtTime(startFreq, time);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + pitchDecay);

        // VCA Amp Envelope: Instant attack, adjustable exponential decay
        // The research says: V(t) = V0 * e^(-t/RC)
        // We must use a value > 0 for the end of exponentialRampToValueAtTime
        const vcaDecay = applyVariance(decayTime, 0.02);
        masterGain.gain.setValueAtTime(Math.max(0.001, velocity), time);
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + vcaDecay);

        osc.start(time).stop(time + vcaDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
