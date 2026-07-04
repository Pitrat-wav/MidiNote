import * as Tone from 'tone'
import { applyVariance, generateWhiteNoise } from '../DrumUtils'

export class TR808Clap {
    private noiseBuffer: AudioBuffer;

    constructor(private destination: Tone.ToneAudioNode) {
        this.noiseBuffer = generateWhiteNoise(Tone.getContext());
    }

    trigger(time: number, pitch: number, decay: number, velocity: number = 0.8) {
        if (velocity <= 0) return;

        // Use random start offset in the noise buffer to avoid "machine-gun" effect
        const randomStart = Math.random() * (this.noiseBuffer.duration - 0.5);
        const noiseSrc = new Tone.BufferSource(this.noiseBuffer);

        const bpfFreq = (1000 + pitch * 1000);
        const bpf = new Tone.Filter(applyVariance(bpfFreq, 0.02), "bandpass");
        const gain = new Tone.Gain(0).connect(this.destination);

        noiseSrc.connect(bpf);
        bpf.connect(gain);

        // Triple attack "snaps"
        const snapCount = 3;
        const snapIntervalBase = 0.01;
        const snapInterval = applyVariance(snapIntervalBase, 0.02);

        for (let i = 0; i < snapCount; i++) {
            const snapTime = time + i * snapInterval;
            gain.gain.setValueAtTime(Math.max(0.001, velocity), snapTime);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.001, velocity * 0.1), snapTime + snapInterval * 0.8);
        }

        // Final decay
        const finalDecayStart = time + snapCount * snapInterval;
        const decayTimeBase = 0.1 + decay * 0.5;
        const decayTime = applyVariance(decayTimeBase, 0.02);

        gain.gain.setValueAtTime(Math.max(0.001, velocity), finalDecayStart);
        gain.gain.exponentialRampToValueAtTime(0.001, finalDecayStart + decayTime);

        noiseSrc.start(time, randomStart).stop(finalDecayStart + decayTime);

        noiseSrc.onended = () => {
            noiseSrc.dispose();
            bpf.dispose();
            gain.dispose();
        };
    }
}
