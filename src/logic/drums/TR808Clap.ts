import * as Tone from 'tone'
import { applyVariance, generateWhiteNoise } from '../DrumUtils'

export class TR808Clap {
    private noiseBuffer: AudioBuffer;

    constructor(private destination: Tone.ToneAudioNode) {
        this.noiseBuffer = generateWhiteNoise(Tone.getContext(), 0.5);
    }

    trigger(time: number, pitch: number, decay: number, velocity: number = 0.8) {
        // Early exit if velocity is zero to optimize CPU
        if (velocity <= 0) return;

        const noiseSrc = new Tone.BufferSource(this.noiseBuffer);
        const bpfFreq = (1000 + pitch * 1000);
        const bpf = new Tone.Filter(applyVariance(bpfFreq, 0.02), "bandpass");
        const gain = new Tone.Gain(0).connect(this.destination);

        noiseSrc.connect(bpf);
        bpf.connect(gain);

        const safeVelocity = Math.max(0.001, velocity);

        // Triple attack "snaps"
        const snapCount = 3;
        const snapIntervalBase = 0.01;
        const snapInterval = applyVariance(snapIntervalBase, 0.02);

        for (let i = 0; i < snapCount; i++) {
            const snapTime = time + i * snapInterval;
            gain.gain.setValueAtTime(safeVelocity, snapTime);
            gain.gain.exponentialRampToValueAtTime(safeVelocity * 0.1, snapTime + snapInterval * 0.8);
        }

        // Final decay
        const finalDecayStart = time + snapCount * snapInterval;
        const decayTimeBase = 0.1 + decay * 0.5;
        const decayTime = applyVariance(decayTimeBase, 0.02);

        // Use random offset within noise buffer for unique hits
        const randomStart = Math.random() * (this.noiseBuffer.duration - decayTime - 0.1);

        gain.gain.setValueAtTime(safeVelocity, finalDecayStart);
        gain.gain.exponentialRampToValueAtTime(0.001, finalDecayStart + decayTime);

        noiseSrc.start(time, randomStart).stop(finalDecayStart + decayTime);

        noiseSrc.onended = () => {
            noiseSrc.dispose();
            bpf.dispose();
            gain.dispose();
        };
    }
}
