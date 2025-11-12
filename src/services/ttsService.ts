
    export interface SpeakOptions {
      voiceName?: string;
      lang?: string;
      rate?: number;
      pitch?: number;
      volume?: number;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: string) => void;
    }

    interface InternalUtterance {
      text: string;
      options?: SpeakOptions;
    }

    class TTSService {
      private queue: InternalUtterance[] = [];
      private speaking = false;
      private preferredVoiceName: string | null = null;
      private preferredLang: string | null = null;

      isSupported(): boolean {
        return typeof window !== "undefined" && "speechSynthesis" in window;
      }

      getVoices(): SpeechSynthesisVoice[] {
        if (!this.isSupported()) return [];
        const voices = window.speechSynthesis.getVoices();
        return voices;
      }

      setPreferredVoice(voiceName?: string, lang?: string) {
        this.preferredVoiceName = voiceName || null;
        this.preferredLang = lang || null;
      }

      stop() {
        if (!this.isSupported()) return;
        window.speechSynthesis.cancel();
        this.queue = [];
        this.speaking = false;
      }

      speak(text: string, options?: SpeakOptions) {
        if (!this.isSupported()) return;
        this.queue.push({ text, options });
        this.playNext();
      }

      private playNext() {
        if (!this.isSupported()) return;
        if (this.speaking) return;
        const next = this.queue.shift();
        if (!next) return;

        const utter = new SpeechSynthesisUtterance(next.text);

        const voices = this.getVoices();
        const opt = next.options || {};
        const chosenVoice =
          (opt.voiceName && voices.find(v => v.name === opt.voiceName)) ||
          (this.preferredVoiceName && voices.find(v => v.name === this.preferredVoiceName)) ||
          (opt.lang && voices.find(v => v.lang?.toLowerCase().startsWith(opt.lang.toLowerCase()))) ||
          (this.preferredLang && voices.find(v => v.lang?.toLowerCase().startsWith(this.preferredLang!.toLowerCase()))) ||
          voices.find(v => v.default) ||
          voices[0];

        if (chosenVoice) {
          utter.voice = chosenVoice;
          if (!opt.lang && chosenVoice.lang) utter.lang = chosenVoice.lang;
        }
        if (opt.lang) utter.lang = opt.lang;

        utter.rate = typeof opt.rate === "number" ? opt.rate : 1.0;
        utter.pitch = typeof opt.pitch === "number" ? opt.pitch : 1.0;
        utter.volume = typeof opt.volume === "number" ? opt.volume : 1.0;

        utter.onstart = () => {
          this.speaking = true;
          if (opt.onStart) opt.onStart();
        };
        utter.onend = () => {
          this.speaking = false;
          if (opt.onEnd) opt.onEnd();
          this.playNext();
        };
        utter.onerror = (e) => {
          this.speaking = false;
          if (opt.onError) opt.onError(e.error || "tts-error");
          this.playNext();
        };

        // Some browsers load voices asynchronously
        const trySpeak = () => {
          try {
            window.speechSynthesis.speak(utter);
          } catch {
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utter);
          }
        };

        if (voices.length === 0) {
          // Attach a one-time voiceschanged listener
          const onVoices = () => {
            window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
            trySpeak();
          };
          window.speechSynthesis.addEventListener("voiceschanged", onVoices);
        } else {
          trySpeak();
        }
      }
    }

    export const ttsService = new TTSService();
  