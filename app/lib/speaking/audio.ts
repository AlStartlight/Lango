/**
 * WAV validation for the optional DeepSeek ASR path.
 *
 * The browser records 16 kHz mono PCM16. We validate the header instead of
 * trusting the client's reported duration, and we never write the bytes
 * anywhere.
 */

export const MAX_AUDIO_BYTES = 2.5 * 1024 * 1024;
export const MIN_AUDIO_SECONDS = 0.8;

export type WavValidation =
  | { ok: true; durationMs: number; sampleRate: number }
  | {
      ok: false;
      code: "AUDIO_INVALID" | "AUDIO_TOO_LARGE";
      message: string;
    };

function fail(
  code: "AUDIO_INVALID" | "AUDIO_TOO_LARGE",
  message: string,
): WavValidation {
  return { ok: false, code, message };
}

function ascii(view: DataView, offset: number, length: number): string {
  let out = "";
  for (let index = 0; index < length; index += 1) {
    out += String.fromCharCode(view.getUint8(offset + index));
  }
  return out;
}

export function validateWav(
  bytes: ArrayBuffer,
  options: { maxSeconds: number },
): WavValidation {
  if (bytes.byteLength > MAX_AUDIO_BYTES) {
    return fail("AUDIO_TOO_LARGE", "Audio terlalu besar.");
  }
  if (bytes.byteLength < 44) {
    return fail("AUDIO_INVALID", "Audio tidak valid.");
  }

  const view = new DataView(bytes);
  if (ascii(view, 0, 4) !== "RIFF" || ascii(view, 8, 4) !== "WAVE") {
    return fail("AUDIO_INVALID", "Format audio harus WAV.");
  }

  let offset = 12;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let audioFormat = 0;
  let dataLength = 0;

  while (offset + 8 <= view.byteLength) {
    const chunkId = ascii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const body = offset + 8;

    if (chunkId === "fmt ") {
      if (chunkSize < 16 || body + 16 > view.byteLength) {
        return fail("AUDIO_INVALID", "Header WAV rusak.");
      }
      audioFormat = view.getUint16(body, true);
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (chunkId === "data") {
      dataLength = Math.min(chunkSize, view.byteLength - body);
      break;
    }

    // Chunks are word-aligned.
    offset = body + chunkSize + (chunkSize % 2);
  }

  if (audioFormat !== 1) {
    return fail("AUDIO_INVALID", "Audio harus PCM.");
  }
  if (channels !== 1) {
    return fail("AUDIO_INVALID", "Audio harus mono.");
  }
  if (bitsPerSample !== 16) {
    return fail("AUDIO_INVALID", "Audio harus 16-bit.");
  }
  if (sampleRate < 8_000 || sampleRate > 48_000) {
    return fail("AUDIO_INVALID", "Sample rate audio tidak didukung.");
  }
  if (dataLength <= 0) {
    return fail("AUDIO_INVALID", "Audio kosong.");
  }

  const durationMs = Math.round((dataLength / (sampleRate * channels * 2)) * 1000);
  if (durationMs < MIN_AUDIO_SECONDS * 1000) {
    return fail("AUDIO_INVALID", "Audio terlalu pendek.");
  }
  if (durationMs > options.maxSeconds * 1000) {
    return fail("AUDIO_INVALID", "Audio melebihi batas durasi.");
  }

  return { ok: true, durationMs, sampleRate };
}
