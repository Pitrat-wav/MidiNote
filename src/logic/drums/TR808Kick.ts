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

        // Pitch Envelope: Two-stage frequency sweep for authentic 'tonk'
        // 1. Rapid snap (5ms) from Tune*2.5 to Tune*1.25
        // 2. Slower sweep (45ms) down to the fundamental Tune
        const freqSnap = tuneDrift * 2.5;
        const freqMid = tuneDrift * 1.25;
        const freqEnd = tuneDrift;

        osc.frequency.setValueAtTime(freqSnap, time);
        osc.frequency.exponentialRampToValueAtTime(freqMid, time + 0.005);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, time + 0.05);

        // VCA Amp Envelope: Two-stage decay to emulate diode damping
        // 1. Initial rapid damping (20ms) down to 50% velocity
        // 2. Natural exponential decay for the remainder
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
