import { pickRecorderType, type Microphone } from "@/lib/talk/recorder";

/** Plenty for speech, and 2 minutes stays well under the upload limit. A browser may ignore it. */
const AUDIO_BITS_PER_SECOND = 32_000;

/** The browser's microphone, or null when this browser can't record audio we accept. Browser only. */
export function browserMicrophone(): Microphone | null {
  if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
  const mimeType = pickRecorderType((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) return null;

  return {
    async open(onLost) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = (): void => stream.getTracks().forEach((track) => track.stop());
      try {
        const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: AUDIO_BITS_PER_SECOND });
        const chunks: Blob[] = [];
        recorder.addEventListener("dataavailable", (event) => chunks.push(event.data));
        const ended = new Promise<Blob>((resolve) => {
          recorder.addEventListener("stop", () => {
            resolve(new Blob(chunks, { type: mimeType }));
            onLost();
          });
        });
        recorder.start();
        return {
          stop: () => {
            if (recorder.state !== "inactive") recorder.stop();
            return ended;
          },
          release,
        };
      } catch (error: unknown) {
        release();
        throw error;
      }
    },
  };
}
