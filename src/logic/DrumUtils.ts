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
 * @param centsRange - Drift range in cents (default 2.0, meaning +/- 2 cents)
 */
export function applyPitchDrift(base: number, centsRange: number = 2.0): number {
    const driftCents = (Math.random() * 2 - 1) * centsRange;
    return base * Math.pow(2, driftCents / 1200);
}

/**
 * Applies micro-randomization to a parameter (Filter Cutoff or Decay).
 * Typically +/- 2% as per research.
 * @param base - Base value
 * @param variance - Variance percentage (e.g. 0.02 for 2%)
 */
export function applyVariance(base: number, variance: number = 0.02): number {
    return base * (1 + (Math.random() * (variance * 2) - variance));
}

/**
 * Generates an authentic 15-bit LFSR pseudo-random noise buffer.
 * Polynomial: x^15 + x^14 + 1
 * @param context - AudioContext to create the buffer
 * @param duration - Duration in seconds
 */
export function generateLFSRNoise(context: Tone.BaseContext, duration: number = 0.5): AudioBuffer {
    const sampleRate = context.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let reg = 0x7FFF; // 15-bit register, start with non-zero

    for (let i = 0; i < bufferSize; i++) {
        const bit = ((reg >> 0) ^ (reg >> 1)) & 1;
        reg = (reg >> 1) | (bit << 14);
        data[i] = (bit * 2) - 1;
    }

    return buffer;
}
