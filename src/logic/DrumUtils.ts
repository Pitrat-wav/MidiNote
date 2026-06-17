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
 * Uses cent-based logarithmic frequency deviation.
 * Formula: f_new = f_base * Math.pow(2, cents / 1200)
 * @param base - Base frequency in Hz
 * @param cents - Drift range in cents (default +/- 1 cent)
 */
export function applyPitchDrift(base: number, cents: number = 1.0): number {
    const drift = (Math.random() * 2 - 1) * cents;
    return base * Math.pow(2, drift / 1200);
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
 * Generates an authentic 15-bit LFSR (Linear Feedback Shift Register) pseudo-random noise buffer.
 * Uses characteristic polynomial x^15 + x^14 + 1 to emulate vintage digital textures (e.g. TR-909 Snappy).
 * @param context - Web Audio Context (any used to bypass Tone.js type mismatch)
 * @param duration - Duration in seconds
 */
export function generateLFSRNoise(context: any, duration: number): AudioBuffer {
    const sampleRate = context.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let state = 0x7FFF; // Initial 15-bit state (cannot be 0)
    for (let i = 0; i < bufferSize; i++) {
        // LFSR with taps at 15 and 14 (0-indexed: 14 and 13)
        // bit = bit15 XOR bit14
        const bit = ((state >> 14) ^ (state >> 13)) & 1;
        state = ((state << 1) | bit) & 0x7FFF;
        data[i] = (state & 1) ? 1 : -1;
    }
    return buffer;
}
