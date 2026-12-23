export function pickSupportedAudioMimeType(): string | undefined {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    try {
      if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    } catch {
      // Continue checking next codec candidate.
    }
  }
  return undefined;
}

export function isEmbeddedFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isMicrophoneBlockedByFramePolicy(): boolean {
  if (typeof document === 'undefined') return false;
  const docWithPolicy = document as Document & {
    permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
    featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  };
  try {
    const policy = docWithPolicy.permissionsPolicy || docWithPolicy.featurePolicy;
    if (policy && typeof policy.allowsFeature === 'function') {
      return !policy.allowsFeature('microphone');
    }
  } catch {
    // Ignore unsupported policy query errors.
  }
  return false;
}

export function normalizeAudioMimeType(rawMime: string, fileName = ''): string {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  const allowed = new Set([
    'audio/webm',
    'audio/wav',
    'audio/mp3',
    'audio/mpeg',
    'audio/ogg',
    'audio/mp4',
    'audio/aac',
  ]);
  if (allowed.has(base)) return base;
  if (base === 'audio/x-m4a' || base === 'audio/m4a' || base === 'audio/mp4a-latm') {
    return 'audio/mp4';
  }
  if (base === 'audio/x-wav' || base === 'audio/wave') {
    return 'audio/wav';
  }
  if (base === 'audio/x-mp3') {
    return 'audio/mpeg';
  }
  if (base === 'video/webm') {
    return 'audio/webm';
  }
  if (base === 'video/mp4') {
    return 'audio/mp4';
  }

  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.ogg')) return 'audio/ogg';
  if (lowerName.endsWith('.m4a') || lowerName.endsWith('.mp4')) return 'audio/mp4';
  if (lowerName.endsWith('.aac')) return 'audio/aac';
  return 'audio/webm';
}

export function getMicrophoneErrorInfo(error: unknown): {
  message: string;
  isPermissionDenied: boolean;
  suggestNewTab: boolean;
} {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      message: 'Microphone recording requires a secure (HTTPS) connection. You can upload an audio clip or type your question below.',
      isPermissionDenied: false,
      suggestNewTab: false,
    };
  }
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function' ||
    typeof MediaRecorder === 'undefined'
  ) {
    return {
      message: 'Live voice recording is not supported in this browser. Try Chrome, Edge, or Safari — or upload an audio clip below.',
      isPermissionDenied: false,
      suggestNewTab: isEmbeddedFrame(),
    };
  }

  const embedded = isEmbeddedFrame();
  const policyBlocked = isMicrophoneBlockedByFramePolicy();
  const name = error instanceof DOMException || error instanceof Error ? error.name : '';
  const detail = error instanceof Error ? error.message.toLowerCase() : '';

  if (policyBlocked) {
    return {
      message:
        'This embedded preview frame blocks microphone access. Click Open in New Tab to use your mic directly, upload an audio clip, or type your question below.',
      isPermissionDenied: true,
      suggestNewTab: true,
    };
  }

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    detail.includes('permission') ||
    detail.includes('denied') ||
    detail.includes('dismissed')
  ) {
    if (embedded) {
      return {
        message:
          'Microphone permission is blocked inside this preview frame. Click Open in New Tab to allow your mic directly, or allow Microphone in browser site settings and click Retry Mic.',
        isPermissionDenied: true,
        suggestNewTab: true,
      };
    }
    return {
      message:
        'Microphone access is blocked by your browser. Click the tune/lock icon left of the address bar, set Microphone to Allow, then click Retry Mic — or upload an audio clip below.',
      isPermissionDenied: true,
      suggestNewTab: false,
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      message: 'No microphone was detected on this device. Connect a mic, upload an audio clip, or type your question below.',
      isPermissionDenied: false,
      suggestNewTab: false,
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      message: 'Your microphone is currently in use by another app or tab. Close it and click Retry Mic, or type your question below.',
      isPermissionDenied: true,
      suggestNewTab: false,
    };
  }
  if (name === 'SecurityError') {
    return {
      message: embedded
        ? 'Browser security blocked microphone access in this frame. Click Open in New Tab to use your mic directly.'
        : 'Microphone access is blocked by browser security settings. Check site permissions or upload an audio clip below.',
      isPermissionDenied: true,
      suggestNewTab: embedded,
    };
  }
  return {
    message: 'Could not start microphone recording. Check your mic settings and click Retry Mic, or upload an audio clip below.',
    isPermissionDenied: true,
    suggestNewTab: embedded,
  };
}
