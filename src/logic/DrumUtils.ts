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
    const cents = (Math.random() * 2 - 1) * centsRange;
    return base * Math.pow(2, cents / 1200);
}

/**
 * Applies micro-randomization to a parameter (Filter Cutoff or Decay).
 * Typically +/- 2% as per research.
 * @param base - Base value
 * @param variance - Variance percentage (e.g. 0.02 for 2%)
 */
export function applyVariance(base: number, variance: number = 0.02): number {
    // Math.random() * 2 - 1 gives range [-1, 1]
    return base * (1 + (Math.random() * 2 - 1) * variance);
}

/**
 * Generates a 2.0s white noise buffer.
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
 * Generates an authentic 15-bit LFSR pseudo-random noise sequence.
 * Uses characteristic polynomial x^15 + x^14 + 1.
 */
export function generateLFSRNoise(context: Tone.BaseContext): AudioBuffer {
    const bufferSize = context.sampleRate * 2.0;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    let reg = 0x7FFF; // 15-bit register initialized to all ones

    for (let i = 0; i < bufferSize; i++) {
        // Feedback bit is bit 14 XOR bit 13 (zero-indexed)
        const bit = ((reg >> 14) ^ (reg >> 13)) & 1;
        reg = ((reg << 1) | bit) & 0x7FFF;
        data[i] = (reg / 16384.0) - 1.0; // Normalize to [-1.0, 1.0]
    }
    return buffer;
}
