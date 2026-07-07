import * as Tone from 'tone'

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
 * Applies micro-randomization to a base frequency (Pitch Drift) using cents.
 * Formula: f_new = f_base * Math.pow(2, cents / 1200)
 * @param base - Base frequency in Hz
 * @param centsRange - Drift range in cents (default 1.0)
 */
export function applyPitchDrift(base: number, centsRange: number = 1.0): number {
    const drift = (Math.random() * 2 - 1) * centsRange;
    return base * Math.pow(2, drift / 1200);
}

/**
 * Applies micro-randomization to a parameter (Filter Cutoff or Decay).
 * Typically +/- 2% as per research.
 * @param base - Base value
 * @param variance - Variance percentage (e.g. 0.02 for 2%)
 */
export function applyVariance(base: number, variance: number = 0.02): number {
    // Math.random() * (variance * 2) - variance gives range [-variance, variance]
    return base * (1 + (Math.random() * (variance * 2) - variance));
}

/**
 * Generates a 2-second buffer of white noise.
 * @param context - Audio context
 */
export function generateWhiteNoise(context: Tone.BaseContext): AudioBuffer {
    const bufferSize = context.sampleRate * 2.0;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}

/**
 * Generates a 2-second buffer of 15-bit LFSR (Linear Feedback Shift Register) noise.
 * This provides an authentic "digital" texture for TR-909 snappy components.
 * @param context - Audio context
 */
export function generateLFSRNoise(context: Tone.BaseContext): AudioBuffer {
    const bufferSize = context.sampleRate * 2.0;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    let lfsr = 0x7FFF; // 15-bit register, non-zero start

    for (let i = 0; i < bufferSize; i++) {
        // 15-bit LFSR with taps at bits 14 and 15 (x^15 + x^14 + 1)
        const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        data[i] = ((lfsr & 1) * 2 - 1) * 0.5; // Scaled to [-0.5, 0.5] for texture
    }
    return buffer;
}
