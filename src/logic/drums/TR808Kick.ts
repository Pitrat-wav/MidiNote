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

        // Two-stage Pitch Envelope:
        // 1. Initial 5ms fast sweep for attack click (tune * 5 -> tune * 2.5)
        // 2. Main 50ms sweep to base frequency (tune * 2.5 -> tune)
        osc.frequency.setValueAtTime(tuneDrift * 5, time);
        osc.frequency.exponentialRampToValueAtTime(tuneDrift * 2.5, time + 0.005);
        osc.frequency.exponentialRampToValueAtTime(tuneDrift, time + 0.05);

        // Two-stage VCA Amp Envelope to emulate diode damping:
        // 1. Accelerated initial 20ms decay to 50% volume
        // 2. Main exponential decay to silence
        masterGain.gain.setValueAtTime(Math.max(0.001, velocity), time);
        masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, velocity * 0.5), time + 0.02);
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + finalDecay);

        osc.start(time).stop(time + finalDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
