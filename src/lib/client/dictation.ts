export type DictationLang = "en-IN" | "bn-IN";

type SpeechRecognitionLike = {
  lang: string;
  continuous?: boolean;
  interimResults?: boolean;
  onresult: (event: { results: { 0: { 0: { transcript: string } } } }) => void;
  onend?: () => void;
  onerror?: () => void;
  start: () => void;
  stop?: () => void;
  abort?: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export type DictationSession = {
  stop: () => void;
};

/** Starts microphone capture; the browser stops on its own after the phrase or when stop() is called. */
export function startDictationSession(
  lang: DictationLang,
  onResult: (text: string) => void,
  onEnd?: () => void
): DictationSession | "unsupported" {
  if (typeof window === "undefined") return "unsupported";
  const speechWindow = window as SpeechWindow;
  const Recognition =
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return "unsupported";

  const recognition = new Recognition();
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd?.();
  };

  recognition.lang = lang;
  recognition.continuous = false;
  recognition.onresult = (event) => {
    onResult(event.results[0][0].transcript);
  };
  recognition.onend = finish;
  recognition.onerror = finish;
  recognition.start();

  return {
    stop: () => {
      try {
        (recognition.stop ?? recognition.abort)?.call(recognition);
      } catch {
        finish();
      }
    }
  };
}

/** One-shot dictation used by text fields that do not need a start/stop toggle. */
export function startDictation(
  lang: DictationLang,
  onResult: (text: string) => void
): "started" | "unsupported" {
  return startDictationSession(lang, onResult) === "unsupported"
    ? "unsupported"
    : "started";
}
