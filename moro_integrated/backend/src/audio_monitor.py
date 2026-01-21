import speech_recognition as sr
import pyaudio
import numpy as np
import threading
import time
import os

class AudioMonitor:
    def __init__(self):
        print("Initializing Speech Recognition (Google Engine)...")
        self.recognizer = sr.Recognizer()
        self.is_listening = True
        self.alert_keywords = ["help", "bachao", "stop", "police", "fire", "emergency"]
        self.emergency_detected = False
        
        # Audio params for background monitor
        self.CHUNK = 1024
        self.FORMAT = pyaudio.paInt16
        self.CHANNELS = 1
        self.RATE = 16000
        
        try:
            self.audio_interface = pyaudio.PyAudio()
        except:
            self.audio_interface = None
            print("Warning: PyAudio not available. Audio features disabled.")
            
        self.status = "Idle"
        self.detected_language = "en"
        
        # Start background thread for "Help" detection
        if self.audio_interface:
            self.monitor_thread = threading.Thread(target=self._continuous_listen, daemon=True)
            self.monitor_thread.start()

    def _continuous_listen(self):
        """Continuously listen for distress signals in the background."""
        while self.is_listening:
            if self.status == "Busy":
                time.sleep(1)
                continue
                
            try:
                with sr.Microphone() as source:
                    self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                    audio_data = self.recognizer.listen(source, timeout=3, phrase_time_limit=3)
                    text = self.recognizer.recognize_google(audio_data, language="en-IN")
                    
                    if text:
                        text_lower = text.lower()
                        print(f"Background Hear: {text}")
                        for word in self.alert_keywords:
                            if word in text_lower:
                                print(f"!!! EMERGENCY DETECTED: {word} !!!")
                                self.emergency_detected = True
                                break
            except:
                time.sleep(1)

    def _record_and_transcribe(self, seconds=4):
        """Record and transcribe using Google Speech API."""
        try:
            time.sleep(0.5)
            with sr.Microphone() as source:
                print(f"DEBUG: Listening for {seconds}s...")
                self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                audio_data = self.recognizer.listen(source, timeout=seconds+2, phrase_time_limit=seconds)
                
                # Check volume
                raw_data = np.frombuffer(audio_data.get_raw_data(), dtype=np.int16)
                rms = np.sqrt(np.mean(raw_data.astype(np.float32)**2))
                print(f"DEBUG: Mic Volume (RMS): {rms:.2f}")

                # Dual Recognition
                en_text = ""
                hi_text = ""
                
                try:
                    en_text = self.recognizer.recognize_google(audio_data, language="en-IN").strip()
                except: pass
                
                try:
                    hi_text = self.recognizer.recognize_google(audio_data, language="hi-IN").strip()
                except: pass

                # Heuristic for Hindi
                has_hindi_script = any('\u0900' <= c <= '\u097F' for c in hi_text)

                if hi_text and (has_hindi_script or not en_text):
                    text = hi_text
                    lang = "hi"
                else:
                    text = en_text
                    lang = "en"

                if not text:
                    print("DEBUG: No speech detected in either language.")
                else:
                    print(f"DEBUG: Transcription: '{text}' | Final Lang: {lang}")
                
                return text, lang

        except Exception as e:
            print(f"Audio Processing Error: {e}")
            return "", "en"

    def speak(self, text, lang='en'):
        """TTS and play."""
        try:
            from gtts import gTTS
            from playsound3 import playsound
            
            print(f"DEBUG: Speaking in {lang}: {text}")
            tts = gTTS(text=text, lang=lang)
            filename = "response.mp3"
            tts.save(filename)
            playsound(filename)
            if os.path.exists(filename):
                os.remove(filename)
        except Exception as e:
            print(f"TTS Error: {e}")

    def start_conversation(self):
        """Two-turn interaction focusing on Indian Languages."""
        self.status = "Busy"
        print("Starting interaction...")
        
        # 1. Ask Name
        self.speak("Hello. I do not recognize you. What is your name?")
        name, lang = self._record_and_transcribe(seconds=4)
        
        # 2. Native Purpose Inquiry
        prompts = {
            'en': "And what is your purpose for visiting?",
            'hi': "और आपके यहाँ आने का उद्देश्य क्या है?",
        }
        
        target_lang = lang if lang in prompts else 'en'
        self.speak(prompts[target_lang], lang=target_lang)
        
        purpose, _ = self._record_and_transcribe(seconds=6)
        
        # 3. Final Thank You
        thanks = {
            'en': "Thank you. Your details have been captured.",
            'hi': "धन्यवाद। आपकी जानकारी दर्ज कर ली गई है।",
        }
        self.speak(thanks.get(target_lang, thanks['en']), lang=target_lang)
        
        self.status = "Idle"
        return {"name": name, "purpose": purpose, "lang": target_lang}

    def stop(self):
        self.is_listening = False
        try:
            if self.audio_interface:
                self.audio_interface.terminate()
        except: pass
