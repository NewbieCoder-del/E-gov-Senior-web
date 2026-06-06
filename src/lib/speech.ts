/**
 * Utility to retrieve browser-native SpeechRecognition class.
 */
export function getSpeechRecognition(): any {
  if (typeof window === 'undefined') return null
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  return SpeechRecognition ? new SpeechRecognition() : null
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false
  return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
}
