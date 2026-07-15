export type VoiceResult = {
  transcript: string;
};

export interface VoiceProvider {
  isSupported: boolean;
  listen: () => Promise<VoiceResult>;
}

export function createBrowserVoiceProvider(): VoiceProvider {
  const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  return {
    isSupported: Boolean(SpeechRecognition),
    listen() {
      return new Promise((resolve, reject) => {
        if (!SpeechRecognition) {
          reject(new Error("Voice input is not supported in this browser"));
          return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = "gu-IN";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => resolve({ transcript: event.results[0][0].transcript });
        recognition.onerror = () => reject(new Error("Could not understand voice input"));
        recognition.start();
      });
    }
  };
}
