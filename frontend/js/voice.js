// =========================================================
// CRAVE CLUB - GLASS UI VOICE ASSISTANT (STT & TTS)
// =========================================================

const VoiceAgent = {
  recognition: null,
  isRecording: false,

  init() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser.");
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-IN';

    this.recognition.onstart = () => {
      this.isRecording = true;
      const btn = document.getElementById('micBtn');
      if (btn) {
        btn.classList.add('pulse-ring');
        btn.classList.add('bg-[#F05423]');
      }
      this.setStatus("LISTENING... SPEAK YOUR ORDER OR PREFERENCE");
    };

    this.recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript;
      }
      const tEl = document.getElementById('liveTranscript');
      if (tEl) tEl.textContent = `"${transcript}"`;

      if (event.results[0].isFinal) {
        this.processQuery(transcript);
      }
    };

    this.recognition.onerror = (event) => {
      console.warn("Voice error:", event.error);
      this.stop();
      this.setStatus(`VOICE ERROR: ${event.error.toUpperCase()}`);
    };

    this.recognition.onend = () => {
      this.stop();
    };
  },

  toggle() {
    if (!this.recognition) {
      alert("Voice input is not supported in this browser. Please use Google Chrome or click one of the quick suggestions below.");
      return;
    }

    if (this.isRecording) {
      this.recognition.stop();
      this.stop();
    } else {
      try {
        this.recognition.start();
      } catch (e) {
        console.error(e);
      }
    }
  },

  stop() {
    this.isRecording = false;
    const btn = document.getElementById('micBtn');
    if (btn) {
      btn.classList.remove('pulse-ring');
      btn.classList.remove('bg-[#F05423]');
    }
    this.setStatus("CLICK MICROPHONE TO SPEAK");
  },

  setStatus(text) {
    const el = document.getElementById('voiceStatusText');
    if (el) el.textContent = text;
  },

  async processQuery(text) {
    this.setStatus("ANALYZING VOICE COMMAND WITH ML ENGINE...");
    try {
      const data = await api.sendVoiceQuery(text);

      const card = document.getElementById('agentResponseCard');
      const respText = document.getElementById('agentResponseText');
      if (card && respText) {
        card.classList.remove('hidden');
        respText.textContent = data.voice_response;
      }

      this.speak(data.voice_response);
      this.setStatus("MATCH FOUND! OPENING RECOMMENDATIONS...");

      if (data.recommendations && data.recommendations.length > 0) {
        setTimeout(() => {
          App.closeVoiceModal();
          App.showRecommendedRestaurants(
            data.recommendations,
            `VOICE SEARCH: "${text.toUpperCase()}"`,
            data.voice_response
          );
        }, 2400);
      }
    } catch (err) {
      console.error("Voice process error:", err);
      this.setStatus("FAILED TO PROCESS COMMAND.");
    }
  },

  speak(text) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }
};
