export type DictationLang = "en-IN" | "bn-IN";

type SpeechRecognitionLike = {
  lang: string;
  onresult: (event: { results: { 0: { 0: { transcript: string } } } }) => void;
  start: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function startDictation(
  lang: DictationLang,
  onResult: (text: string) => void
): "started" | "unsupported" {
  if (typeof window === "undefined") return "unsupported";
  const speechWindow = window as SpeechWindow;
  const Recognition =
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return "unsupported";
  const recognition = new Recognition();
  recognition.lang = lang;
  recognition.onresult = (event) => {
    onResult(event.results[0][0].transcript);
  };
  recognition.start();
  return "started";
}
