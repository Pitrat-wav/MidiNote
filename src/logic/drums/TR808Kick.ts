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
        osc.phase = Math.random() * 360;
        const masterGain = new Tone.Gain(0);

        osc.connect(masterGain);
        masterGain.connect(this.destination);

        // Micro-randomization using shared utilities
        const tuneDrift = applyPitchDrift(tune, 2.0); // +/- 2 cents
        const finalDecay = applyVariance(decayTime, 0.02);

        // Pitch Envelope: Start high (Tune * 2.5) and drop quickly (50ms)
        const startFreq = tuneDrift * 2.5;
        const endFreq = tuneDrift;

        osc.frequency.setValueAtTime(startFreq, time);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.05);

        // VCA Amp Envelope: Diode damping emulation
        // Research: "Ускоренное затухание резонанса в начальной фазе, формирующее плотный транзиент."
        // Two-stage envelope: fast 20ms initial decay to 50% volume, then the main decay.
        const dampingTime = 0.02;
        const dampingVolume = velocity * 0.5;

        masterGain.gain.setValueAtTime(Math.max(0.001, velocity), time);
        masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, dampingVolume), time + dampingTime);

        // Ensure finalDecay is always > dampingTime
        const safeFinalDecay = Math.max(dampingTime + 0.01, finalDecay);
        masterGain.gain.exponentialRampToValueAtTime(0.001, time + safeFinalDecay);

        osc.start(time).stop(time + safeFinalDecay);

        osc.onstop = () => {
            osc.dispose();
            masterGain.dispose();
        };
    }
}
