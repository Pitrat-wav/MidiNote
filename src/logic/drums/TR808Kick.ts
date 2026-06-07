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
        const tuneDrift = applyPitchDrift(tune, 1.0);
        const finalDecay = applyVariance(decayTime, 0.02);

        // Two-stage Pitch Envelope:
        // 1. Initial 5ms fast attack click (Tune * 2.5 -> Tune * 1.25)
        // 2. Main 50ms sweep to base tune
        const startFreq = tuneDrift * 2.5;
        const midFreq = tuneDrift * 1.25;
        const endFreq = tuneDrift;

        osc.frequency.setValueAtTime(startFreq, time);
        osc.frequency.exponentialRampToValueAtTime(midFreq, time + 0.005);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.05);

        // Two-stage VCA Amp Envelope (Emulating Diode Damping):
        // 1. Accelerated initial 20ms decay to 50% volume
        // 2. Standard exponential ramp to zero
        const vStart = Math.max(0.001, velocity);
        masterGain.gain.setValueAtTime(vStart, time);
        masterGain.gain.exponentialRampToValueAtTime(vStart * 0.5, time + 0.02);
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + finalDecay);

        osc.start(time).stop(time + finalDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
