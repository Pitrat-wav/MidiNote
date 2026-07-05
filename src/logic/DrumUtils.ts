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
 * Generates an AudioBuffer of 15-bit LFSR noise (pseudo-random sequence).
 * Characteristic polynomial: x^15 + x^14 + 1.
 * @param context - Tone.BaseContext
 * @param duration - Duration in seconds (default 2.0s)
 */
export function generateLFSRNoise(context: Tone.BaseContext, duration: number = 2.0): AudioBuffer {
    const sampleRate = context.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let lfsr = 0x7FFF; // 15-bit register, non-zero start

    for (let i = 0; i < bufferSize; i++) {
        // x^15 + x^14 + 1 => bits 14 and 13 (0-indexed)
        const bit = ((lfsr >> 14) ^ (lfsr >> 13)) & 1;
        lfsr = ((lfsr << 1) | bit) & 0x7FFF;

        // Convert to range [-1.0, 1.0]
        data[i] = (bit * 2) - 1;
    }

    return buffer;
}

/**
 * Generates an AudioBuffer of standard white noise.
 * @param context - Tone.BaseContext
 * @param duration - Duration in seconds (default 2.0s)
 */
export function generateWhiteNoise(context: Tone.BaseContext, duration: number = 2.0): AudioBuffer {
    const sampleRate = context.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    return buffer;
}
