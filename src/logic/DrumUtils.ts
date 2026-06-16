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
 * Typically +/- 1-2 cents as per research.
 * @param base - Base frequency in Hz
 * @param centsRange - Drift range in cents (default 2.0)
 */
export function applyPitchDrift(base: number, centsRange: number = 2.0): number {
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
    // Math.random() * (variance * 2) - variance gives range [-variance, variance]
    return base * (1 + (Math.random() * (variance * 2) - variance));
}

/**
 * Generates an authentic LFSR (Linear Feedback Shift Register) noise buffer.
 * Emulates the 15-bit digital noise used in TR-909.
 * Polynomial: x^15 + x^14 + 1
 * @param context - AudioContext to create the buffer in
 * @param duration - Duration in seconds
 */
export function generateLFSRNoise(context: any, duration: number = 0.5): AudioBuffer {
    const sampleRate = context.sampleRate;
    const bufferSize = sampleRate * duration;
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let state = 0x7FFF; // 15-bit initial state (all ones)

    for (let i = 0; i < bufferSize; i++) {
        // Feedback bit = bit 14 XOR bit 13 (0-indexed bits of a 15-bit register)
        const bit14 = (state >> 14) & 1;
        const bit13 = (state >> 13) & 1;
        const feedback = bit14 ^ bit13;

        state = ((state << 1) | feedback) & 0x7FFF;

        // Convert to [-1, 1] range
        // We use bit 0 as the output bit
        data[i] = ((state & 1) * 2) - 1;
    }

    return buffer;
}
