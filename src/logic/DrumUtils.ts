/**
 * Shared DSP utilities for drum synthesis based on research specs.
 */

/**
 * Creates a soft-clipping saturation curve (hyperbolic tangent approximation).
 * Formula: (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x))
 * @param amount - Intensity of saturation (0 to 100)
 */
export function makeDistortionCurve(amount: number = 20): Float32Array {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;

    for (let i = 0; i < n_samples; ++i) {
        let x = i * 2 / n_samples - 1;
        curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
    }
    return curve;
}

/**
 * Applies micro-randomization to a base frequency (Pitch Drift).
 * Typically +/- 1Hz as per research.
 * @param base - Base frequency in Hz
 * @param range - Drift range in Hz (default 1.0)
 */
export function applyPitchDrift(base: number, range: number = 1.0): number {
    return base + (Math.random() * 2 - 1) * range;
}

/**
 * Applies micro-randomization to a parameter (Filter Cutoff or Decay).
 * Typically +/- 2% as per research.
 * @param base - Base value
 * @param variance - Variance percentage (e.g. 0.02 for 2%)
 */
export function applyVariance(base: number, variance: number = 0.02): number {
    // Math.random() * 0.04 - 0.02 gives range [-0.02, 0.02]
    return base * (1 + (Math.random() * (variance * 2) - variance));
}

/**
 * Generates authentic 15-bit LFSR (Linear Feedback Shift Register) noise buffer.
 * Used in TR-909 snare to provide characteristic "digital" texture.
 * @param audioCtx - AudioContext to create the buffer
 * @param duration - Duration in seconds
 */
export function generateLFSRNoise(audioCtx: BaseAudioContext, duration: number): AudioBuffer {
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    let lfsr = 0x7FFF; // 15-bit seed

    for (let i = 0; i < bufferSize; i++) {
        // Feedback for 15-bit LFSR (taps at 15 and 14)
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        data[i] = bit * 2 - 1;
    }

    return buffer;
}
