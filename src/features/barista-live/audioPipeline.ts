"use client";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToInt16Array(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

/**
 * Captures microphone audio via AudioWorklet at 16kHz 16-bit PCM mono.
 */
export class LiveAudioRecorder {
  private audioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private muted = false;

  async start(
    onPcmChunk: (base64Pcm: string, rms: number) => void
  ): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    this.audioContext = new AudioContext();
    await this.audioContext.audioWorklet.addModule("/worklets/pcm-processor.js");

    this.sourceNode = this.audioContext.createMediaStreamSource(this.stream);
    this.workletNode = new AudioWorkletNode(
      this.audioContext,
      "pcm-capture-processor"
    );

    this.workletNode.port.onmessage = (event) => {
      if (this.muted) {
        onPcmChunk("", 0);
        return;
      }
      if (event.data?.type === "pcm" && event.data.buffer) {
        const base64 = arrayBufferToBase64(event.data.buffer);
        onPcmChunk(base64, Number(event.data.rms || 0));
      }
    };

    this.sourceNode.connect(this.workletNode);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  async stop(): Promise<void> {
    try {
      this.workletNode?.disconnect();
      this.sourceNode?.disconnect();
      this.stream?.getTracks().forEach((track) => track.stop());
      if (this.audioContext && this.audioContext.state !== "closed") {
        await this.audioContext.close();
      }
    } finally {
      this.workletNode = null;
      this.sourceNode = null;
      this.stream = null;
      this.audioContext = null;
    }
  }
}

/**
 * Plays streamed 24kHz 16-bit PCM mono audio chunks returned by Gemini Live
 * with smooth gapless scheduling and instant barge-in interruption.
 */
export class LiveAudioPlayer {
  private audioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private readonly sampleRate = 24000;

  private ensureContext(): AudioContext {
    if (!this.audioContext || this.audioContext.state === "closed") {
      this.audioContext = new AudioContext({ sampleRate: this.sampleRate });
      this.nextStartTime = this.audioContext.currentTime;
    }
    if (this.audioContext.state === "suspended") {
      void this.audioContext.resume();
    }
    return this.audioContext;
  }

  enqueueBase64Pcm(base64: string, onLevel?: (rms: number) => void): void {
    const ctx = this.ensureContext();
    const int16 = base64ToInt16Array(base64);
    if (int16.length === 0) return;

    const float32 = new Float32Array(int16.length);
    let sumSquares = 0;
    for (let i = 0; i < int16.length; i++) {
      const s = int16[i] / 32768;
      float32[i] = s;
      sumSquares += s * s;
    }

    if (onLevel) {
      const rms = Math.sqrt(sumSquares / int16.length);
      onLevel(Math.min(1, rms * 3.2));
    }

    const buffer = ctx.createBuffer(1, float32.length, this.sampleRate);
    buffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime + 0.02, this.nextStartTime);
    source.start(startAt);
    this.nextStartTime = startAt + buffer.duration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
    };
  }

  interrupt(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    this.activeSources.clear();
    if (this.audioContext) {
      this.nextStartTime = this.audioContext.currentTime;
    }
  }

  async close(): Promise<void> {
    this.interrupt();
    if (this.audioContext && this.audioContext.state !== "closed") {
      await this.audioContext.close();
    }
    this.audioContext = null;
  }
}

/**
 * Samples throttled JPEG frames (~1 FPS) for Goal 6 Live Dial-In Camera Coach.
 */
export class LiveCameraSampler {
  private stream: MediaStream | null = null;
  private timer: number | null = null;
  private canvas: HTMLCanvasElement | null = null;

  async start(
    videoElement: HTMLVideoElement,
    onFrame: (base64Jpeg: string) => void
  ): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });

    videoElement.srcObject = this.stream;
    await videoElement.play();

    this.canvas = document.createElement("canvas");
    this.canvas.width = 480;
    this.canvas.height = 360;

    this.timer = window.setInterval(() => {
      if (!this.canvas || videoElement.readyState < 2) return;
      const ctx = this.canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(videoElement, 0, 0, this.canvas.width, this.canvas.height);
      const dataUrl = this.canvas.toDataURL("image/jpeg", 0.68);
      const base64 = dataUrl.split(",")[1];
      if (base64) {
        onFrame(base64);
      }
    }, 1100);
  }

  stop(videoElement?: HTMLVideoElement | null): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (videoElement) {
      videoElement.srcObject = null;
    }
  }
}
