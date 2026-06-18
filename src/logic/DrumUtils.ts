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
 * Applies micro-randomization to a base frequency (Pitch Drift) in cents.
 * Typically +/- 1-2 cents as per research.
 * Formula: f_new = f_base * 2^(cents / 1200)
 * @param base - Base frequency in Hz
 * @param centsRange - Drift range in cents (default 2.0 for +/- 1 cent)
 */
export function applyPitchDrift(base: number, centsRange: number = 2.0): number {
    const cents = (Math.random() * centsRange) - (centsRange / 2);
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
 * Generates an authentic 15-bit LFSR (Linear Feedback Shift Register) noise buffer.
 * Characteristic polynomial: x^15 + x^14 + 1
 * Used for TR-909 'Snappy' component to provide vintage digital texture.
 */
export function generateLFSRNoise(context: any, duration: number): AudioBuffer {
    const sampleRate = context.sampleRate;
    const bufferSize = sampleRate * duration;
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let lfsr = 0x7FFF; // 15-bit seed (non-zero)

    for (let i = 0; i < bufferSize; i++) {
        // Feedback: bit 14 XOR bit 13 (0-indexed: x^15 is bit 14, x^14 is bit 13)
        const bit = ((lfsr >> 14) ^ (lfsr >> 13)) & 1;
        lfsr = ((lfsr << 1) | bit) & 0x7FFF;

        // Convert 15-bit unsigned to [-1, 1] range
        data[i] = (lfsr / 16383.5) - 1.0;
    }

    return buffer;
}
