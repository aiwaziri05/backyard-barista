/**
 * AudioWorklet processor for capturing microphone audio, downsampling to
 * 16 kHz mono 16-bit PCM, and emitting RMS amplitude for live voice visualization.
 */
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetSampleRate = 16000;
    this.buffer = [];
    this.chunkSize = 1600; // 100ms at 16kHz
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) {
      return true;
    }

    const channelData = input[0];
    const ratio = sampleRate / this.targetSampleRate;

    // Downsample via simple linear interpolation to 16kHz
    let sumSquares = 0;
    const outputLength = Math.floor(channelData.length / ratio);
    for (let i = 0; i < outputLength; i++) {
      const srcIndex = i * ratio;
      const idx0 = Math.floor(srcIndex);
      const idx1 = Math.min(idx0 + 1, channelData.length - 1);
      const frac = srcIndex - idx0;
      const sample =
        channelData[idx0] * (1 - frac) + channelData[idx1] * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      sumSquares += clamped * clamped;
      this.buffer.push(Math.round(clamped * 32767));
    }

    if (this.buffer.length >= this.chunkSize) {
      const pcmChunk = new Int16Array(this.buffer.splice(0, this.chunkSize));
      const rms = Math.sqrt(sumSquares / Math.max(1, outputLength));
      this.port.postMessage(
        {
          type: "pcm",
          buffer: pcmChunk.buffer,
          rms: Math.min(1, rms * 3.5),
        },
        [pcmChunk.buffer]
      );
    }

    return true;
  }
}

registerProcessor("pcm-capture-processor", PcmCaptureProcessor);
