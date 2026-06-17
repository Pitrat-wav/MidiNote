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
        const tuneDrift = applyPitchDrift(tune, 1.0); // +/- 1 cent
        const finalDecay = applyVariance(decayTime, 0.02);

        // Two-stage Pitch Envelope:
        // 1. Rapid drop (membrane hit 'tonk') from startFreq to midFreq in 20ms
        // 2. Slower drop to final tune in another 30ms (total 50ms sweep)
        const startFreq = tuneDrift * 2.5;
        const midFreq = tuneDrift * 1.2;
        const endFreq = tuneDrift;

        osc.frequency.setValueAtTime(startFreq, time);
        osc.frequency.exponentialRampToValueAtTime(midFreq, time + 0.02);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.05);

        // Two-stage VCA Amp Envelope:
        // 1. Fast damping (20ms) to 50% volume (emulating diode damping)
        // 2. Long exponential decay to zero
        const dampingTime = 0.02;
        const safeFinalDecay = Math.max(dampingTime + 0.01, finalDecay);

        masterGain.gain.setValueAtTime(velocity, time);
        masterGain.gain.exponentialRampToValueAtTime(velocity * 0.5, time + dampingTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + safeFinalDecay);

        osc.start(time).stop(time + safeFinalDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
