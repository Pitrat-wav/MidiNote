import * as Tone from 'tone'
import { applyPitchDrift, applyVariance } from '../DrumUtils'

export class TR808Kick {
    constructor(private destination: Tone.ToneAudioNode) { }

    trigger(time: number, pitch: number, decay: number, velocity: number = 0.8) {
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
        const tuneDrift = applyPitchDrift(tune, 1.0);
        const finalDecay = applyVariance(decayTime, 0.02);

        // Pitch Envelope:
        // 1. Ultra-fast initial sweep (5ms) for the attack click (as per roadmap)
        // 2. Main sweep (50ms) from Tune*2.5 to Tune to simulate 'tonk' (as per research)
        const clickFreq = tuneDrift * 5;
        const startFreq = tuneDrift * 2.5;
        const endFreq = tuneDrift;

        osc.frequency.setValueAtTime(clickFreq, time);
        osc.frequency.exponentialRampToValueAtTime(startFreq, time + 0.005);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.05);

        // VCA Amp Envelope: Instant attack, two-stage decay for diode damping
        masterGain.gain.setValueAtTime(velocity, time);
        // Stage 1: Fast decay (20ms) to 50% volume - Diode damping simulation
        masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, velocity * 0.5), time + 0.02);
        // Stage 2: Main exponential decay
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + finalDecay);

        osc.start(time).stop(time + finalDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
