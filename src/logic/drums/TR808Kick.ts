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

        // Two-stage Pitch Envelope: Emulates the initial strike ('tonk') and membrane tension
        // Initial 5ms click, then 50ms sweep to base frequency
        osc.frequency.setValueAtTime(tuneDrift * 2.5, time);
        osc.frequency.exponentialRampToValueAtTime(tuneDrift * 1.25, time + 0.005);
        osc.frequency.exponentialRampToValueAtTime(tuneDrift, time + 0.05);

        // Two-stage VCA Amp Envelope: Emulates diode damping in the Bridged-T circuit
        // Accelerated initial 20ms decay to 50% volume, then standard exponential tail
        const dampingTime = 0.02;
        const safeFinalDecay = Math.max(dampingTime + 0.01, finalDecay);

        masterGain.gain.setValueAtTime(Math.max(0.001, velocity), time);
        masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, velocity * 0.5), time + dampingTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + safeFinalDecay);

        osc.start(time).stop(time + finalDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
