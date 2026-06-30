import * as Tone from 'tone'
import { applyVariance, generateWhiteNoise } from '../DrumUtils'

export class TR808Clap {
    private noiseBuffer: AudioBuffer;

    constructor(private destination: Tone.ToneAudioNode) {
        this.noiseBuffer = generateWhiteNoise(Tone.getContext());
    }

    trigger(time: number, pitch: number, decay: number, velocity: number = 0.8) {
        const noiseSrc = new Tone.BufferSource(this.noiseBuffer);
        const bpfFreq = (1000 + pitch * 1000);
        const bpf = new Tone.Filter({
            frequency: applyVariance(bpfFreq, 0.02),
            type: "bandpass",
            Q: applyVariance(1.0, 0.1)
        });
        const gain = new Tone.Gain(0).connect(this.destination);

        noiseSrc.connect(bpf);
        bpf.connect(gain);

        // Triple attack "snaps"
        const snapCount = 3;
        const snapIntervalBase = 0.01;
        let lastSnapTime = time;

        for (let i = 0; i < snapCount; i++) {
            const snapInterval = applyVariance(snapIntervalBase, 0.1);
            const snapTime = time + i * snapInterval;
            const snapVelocity = applyVariance(velocity, 0.05);
            gain.gain.setValueAtTime(snapVelocity, snapTime);
            gain.gain.exponentialRampToValueAtTime(snapVelocity * 0.1, snapTime + snapInterval * 0.8);
            lastSnapTime = snapTime + snapInterval;
        }

        // Final decay
        const finalDecayStart = lastSnapTime;
        const decayTimeBase = 0.1 + decay * 0.5;
        const decayTime = applyVariance(decayTimeBase, 0.02);

        gain.gain.setValueAtTime(velocity, finalDecayStart);
        gain.gain.exponentialRampToValueAtTime(0.001, finalDecayStart + decayTime);

        const randomStart = Math.random() * (this.noiseBuffer.duration - (finalDecayStart - time) - decayTime - 0.1);
        noiseSrc.start(time, randomStart).stop(finalDecayStart + decayTime);

        noiseSrc.onended = () => {
            noiseSrc.dispose();
            bpf.dispose();
            gain.dispose();
        };
    }
}
