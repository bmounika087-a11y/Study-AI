import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import {
  Loader2,
  Mic,
  MicOff,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  SUBJECTS,
  getLanguageMeta,
  getSubjectById,
  sanitizeTutorHistory,
  type AppLanguage,
  type TeachingStyle,
} from '../shared/catalog';
import {
  clearSubjectTutorMessages,
  loadTutorMessages,
  saveTutorMessage,
  type StudentProfileDoc,
  type TutorMessageDoc,
} from '../lib/firebase';
import { askTutor, synthesizeVoice, transcribeVoice } from '../lib/api';
import { AssistantAvatar, type AssistantMood } from './AssistantAvatar';

interface TutorViewProps {
  profile: StudentProfileDoc;
  language: AppLanguage;
  initialTopic?: string;
  onSelectSubject: (subjectId: string) => Promise<void>;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio clip.'));
    reader.readAsDataURL(blob);
  });
}

export function TutorView({
  profile,
  language,
  initialTopic,
  onSelectSubject,
}: TutorViewProps) {
  const subject = getSubjectById(profile.selectedSubjectId);
  const [topic, setTopic] = useState(initialTopic || subject.topics[0] || '');
  const [teachingStyle, setTeachingStyle] = useState<TeachingStyle>('step_by_step');
  const [messages, setMessages] = useState<TutorMessageDoc[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [clearing, setClearing] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTopic(initialTopic || subject.topics[0] || '');
  }, [subject.id, initialTopic]);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    setError(null);
    loadTutorMessages(profile.uid, profile.selectedSubjectId)
      .then((rows) => {
        if (active) setMessages(rows);
      })
      .catch(() => {
        if (active) setError('Could not load conversation history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [profile.uid, profile.selectedSubjectId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const mood: AssistantMood = recording
    ? 'listening'
    : transcribing || sending
      ? 'thinking'
      : speakingId
        ? 'speaking'
        : 'idle';

  const handleSend = async (customText?: string) => {
    const text = (customText ?? prompt).trim();
    if (!text || sending) return;
    setError(null);
    setPrompt('');
    setSending(true);

    const tempUserId = `local-user-${Date.now()}`;
    const optimisticUser: TutorMessageDoc = {
      id: tempUserId,
      ownerId: profile.uid,
      subjectId: profile.selectedSubjectId,
      role: 'user',
      content: text,
      topic: topic.trim() || undefined,
      language,
      createdAt: null,
    };
    const historyPayload = sanitizeTutorHistory(messages, 10);
    setMessages((prev) => [...prev, optimisticUser]);

    // Persist user message in the background so chat response never stalls on Firestore.
    saveTutorMessage(profile.uid, {
      subjectId: profile.selectedSubjectId,
      role: 'user',
      content: text,
      topic: topic.trim() || undefined,
      language,
    })
      .then((savedUser) => {
        setMessages((prev) => prev.map((m) => (m.id === tempUserId ? savedUser : m)));
      })
      .catch(() => {
        // Keep optimistic message visible if cloud sync is transiently unavailable.
      });

    try {
      const { reply } = await askTutor({
        subjectId: profile.selectedSubjectId,
        topic: topic.trim() || undefined,
        learningGoal: profile.learningGoal,
        language,
        teachingStyle,
        message: text,
        history: historyPayload,
      });

      const tempAssistantId = `local-assistant-${Date.now()}`;
      const optimisticAssistant: TutorMessageDoc = {
        id: tempAssistantId,
        ownerId: profile.uid,
        subjectId: profile.selectedSubjectId,
        role: 'assistant',
        content: reply,
        topic: topic.trim() || undefined,
        language,
        createdAt: null,
      };
      setMessages((prev) => [...prev, optimisticAssistant]);

      saveTutorMessage(profile.uid, {
        subjectId: profile.selectedSubjectId,
        role: 'assistant',
        content: reply,
        topic: topic.trim() || undefined,
        language,
      })
        .then((savedAssistant) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempAssistantId ? savedAssistant : m)),
          );
        })
        .catch(() => {
          // Keep live Gemini reply visible even if cloud history save fails transiently.
        });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSending(false);
    }
  };

  const handleSpeak = async (msg: TutorMessageDoc) => {
    if (speakingId === msg.id) {
      audioRef.current?.pause();
      audioRef.current = null;
      setSpeakingId(null);
      return;
    }

    audioRef.current?.pause();
    setSpeakingId(msg.id);
    setError(null);

    try {
      const { audioBase64, mimeType } = await synthesizeVoice({
        text: msg.content,
        voice: 'Kore',
        language: msg.language ?? language,
      });
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => {
        setSpeakingId(null);
        setError('Audio playback could not start.');
      };
      await audio.play();
    } catch (err) {
      setSpeakingId(null);
      setError(err instanceof Error ? err.message : 'Voice playback unavailable.');
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 200) return;

        setTranscribing(true);
        try {
          const base64 = await blobToBase64(blob);
          const { transcript } = await transcribeVoice({
            audioBase64: base64,
            mimeType: blob.type || 'audio/webm',
            language,
          });
          if (transcript) {
            setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not transcribe voice input.');
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      setError('Microphone permission was denied. You can still type your question below.');
    }
  };

  const handleClear = async () => {
    if (messages.length === 0 || clearing) return;
    setClearing(true);
    setError(null);
    try {
      await clearSubjectTutorMessages(profile.uid, profile.selectedSubjectId);
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear messages.');
    } finally {
      setClearing(false);
    }
  };

  const focusTopic = topic || subject.topics[0];
  const starters =
    language === 'te'
      ? [
          `${focusTopic} గురించి సులభంగా తెలుగులో వివరించండి.`,
          `${focusTopic} పై ఒక ఉదాహరణతో స్టెప్-బై-స్టెప్ చూపించండి.`,
          `${focusTopic} చదువుతున్నప్పుడు చేయకూడని సాధారణ తప్పులు ఏమిటి?`,
        ]
      : language === 'hi'
        ? [
            `${focusTopic} की मुख्य अवधारणा को सरल हिन्दी में समझाइए।`,
            `${focusTopic} पर एक हल किया हुआ उदाहरण स्टेप-बाय-स्टेप दिखाइए।`,
            `${focusTopic} पढ़ते समय कौन सी सामान्य गलतियाँ नहीं करनी चाहिए?`,
          ]
        : language === 'ta'
          ? [
              `${focusTopic} இன் அடிப்படைக் கருத்தை எளிய தமிழில் விளக்குங்கள்.`,
              `${focusTopic} குறித்து ஒரு எடுத்துக்காட்டை படிப்படியாகக் காட்டுங்கள்.`,
              `${focusTopic} படிக்கும்போது தவிர்க்க வேண்டிய பொதுவான தவறுகள் என்ன?`,
            ]
          : [
              `Explain the core intuition behind ${focusTopic} simply.`,
              `Walk me through one worked example in ${focusTopic}.`,
              `What common mistakes should I avoid when studying ${focusTopic}?`,
            ];

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[560px] bg-white/90 backdrop-blur-md border border-indigo-100/80 shadow-sm shadow-indigo-950/5 rounded-2xl overflow-hidden">
      {/* Animated Assistant Header & Controls */}
      <div className="study-hero-tutor px-5 py-4 border-b border-violet-900/15 flex flex-wrap items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <AssistantAvatar mood={mood} size="sm" />
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
              Smart AI Assistant · {subject.name}
            </h2>
            <p className="text-xs text-violet-100/90">
              {mood === 'listening'
                ? 'Listening to your question...'
                : mood === 'thinking'
                  ? 'Thinking step by step...'
                  : mood === 'speaking'
                    ? 'Speaking explanation aloud...'
                    : `Ready to teach in ${getLanguageMeta(language).nativeLabel} (${getLanguageMeta(language).label})`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={profile.selectedSubjectId}
            onChange={(e) => void onSelectSubject(e.target.value)}
            aria-label="Tutor subject"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800"
          >
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={teachingStyle}
            onChange={(e) => setTeachingStyle(e.target.value as TeachingStyle)}
            aria-label="Teaching style"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800"
          >
            <option value="simple">Simple</option>
            <option value="step_by_step">Step-by-Step</option>
            <option value="examples">With Examples</option>
          </select>

          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={120}
            aria-label="Focus topic"
            placeholder="Focus topic"
            className="w-36 sm:w-44 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          />

          <button
            type="button"
            onClick={handleClear}
            disabled={messages.length === 0 || clearing}
            title="Clear chat"
            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
        {loadingHistory ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center space-y-5">
            <div className="flex justify-center">
              <AssistantAvatar mood="idle" size="lg" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {language === 'te'
                  ? 'మీ సందేహాన్ని అడగండి'
                  : language === 'hi'
                    ? 'अपना कोई भी सवाल पूछें'
                    : language === 'ta'
                      ? 'உங்கள் சந்தேகத்தைக் கேளுங்கள்'
                      : `Ask your ${subject.name} assistant anything`}
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                {language === 'te'
                  ? 'సులభమైన వివరణలు, ఉదాహరణలు మరియు వాయిస్ సమాధానాలతో నేర్చుకోండి.'
                  : language === 'hi'
                    ? 'सरल व्याख्या, हल किए गए उदाहरण और आवाज़ उत्तरों के साथ सीखें।'
                    : language === 'ta'
                      ? 'எளிய விளக்கங்கள், எடுத்துக்காட்டுகள் மற்றும் குரல் பதில்களுடன் கற்றுக்கொள்ளுங்கள்.'
                      : 'Get simple explanations, worked examples, step-by-step teaching, and voice playback.'}
              </p>
            </div>
            <div className="space-y-2.5 text-left">
              {starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => void handleSend(starter)}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 text-sm text-slate-700 text-left transition-colors cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] lg:max-w-[75%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'study-gradient-bg text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="space-y-2">
                    <div className="prose prose-sm prose-slate max-w-none [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_code]:font-mono [&_code]:text-xs [&_code]:bg-indigo-50 [&_code]:text-indigo-800 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-slate-200/70">
                      <span className="text-[11px] text-slate-500">
                        {msg.topic || subject.name} · {getLanguageMeta(msg.language ?? language).shortLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleSpeak(msg)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-violet-700 cursor-pointer whitespace-nowrap"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            Listen
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}

        {sending && (
          <div className="flex justify-start items-center gap-2.5">
            <AssistantAvatar mood="thinking" size="sm" />
            <div className="rounded-2xl px-4 py-3 bg-slate-50 border border-slate-200 text-sm text-slate-600 inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              Preparing clear explanation...
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mb-3 px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-4 border-t border-slate-200 bg-white flex items-end gap-2"
      >
        <button
          type="button"
          onClick={() => void toggleRecording()}
          disabled={transcribing || sending}
          aria-label={recording ? 'Stop voice recording' : 'Start voice input'}
          className={`shrink-0 h-11 w-11 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
            recording
              ? 'bg-rose-600 border-rose-600 text-white'
              : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700'
          } disabled:opacity-50`}
        >
          {transcribing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : recording ? (
            <MicOff className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
        </button>

        <textarea
          rows={1}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          maxLength={4000}
          placeholder={
            recording
              ? 'Listening... tap mic again when finished'
              : transcribing
                ? 'Transcribing your voice...'
                : language === 'te'
                  ? `${topic || subject.name} గురించి మీ ప్రశ్న టైప్ చేయండి...`
                  : language === 'hi'
                    ? `${topic || subject.name} के बारे में अपना प्रश्न लिखें...`
                    : language === 'ta'
                      ? `${topic || subject.name} பற்றிய உங்கள் கேள்வியை தட்டச்சு செய்க...`
                      : `Ask a doubt about ${topic || subject.name}...`
          }
          className="flex-1 resize-none px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 max-h-36"
        />

        <button
          type="submit"
          disabled={!prompt.trim() || sending}
          className="shrink-0 h-11 px-5 rounded-xl study-gradient-bg text-white text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
