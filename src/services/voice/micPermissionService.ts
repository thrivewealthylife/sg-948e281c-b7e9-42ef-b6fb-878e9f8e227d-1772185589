/**
 * Microphone Permission Service
 * Handles mic authorization checks before attempting capture
 * Provides better UX with clear permission states
 */

export type MicPermissionState = 
  | 'granted'      // User has granted mic access
  | 'denied'       // User has denied mic access
  | 'prompt'       // Browser will prompt user
  | 'unsupported'  // Browser doesn't support permissions API
  | 'unknown';     // Cannot determine state

export interface MicPermissionResult {
  state: MicPermissionState;
  canCapture: boolean;
  message?: string;
}

class MicPermissionService {
  /**
   * Check current microphone permission state
   */
  async checkPermission(): Promise<MicPermissionResult> {
    // Check if browser supports permissions API
    if (!navigator.permissions || !navigator.permissions.query) {
      console.warn('[MicPermission] Permissions API not supported');
      return {
        state: 'unsupported',
        canCapture: true, // Assume yes, will prompt when getUserMedia called
        message: 'Browser does not support permission checking. Will request access when needed.'
      };
    }

    try {
      // Query microphone permission
      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      
      const state = result.state as MicPermissionState;
      
      console.log('[MicPermission] Current state:', state);

      switch (state) {
        case 'granted':
          return {
            state: 'granted',
            canCapture: true,
            message: 'Microphone access granted'
          };
        
        case 'denied':
          return {
            state: 'denied',
            canCapture: false,
            message: 'Microphone access denied. Please enable it in your browser settings.'
          };
        
        case 'prompt':
          return {
            state: 'prompt',
            canCapture: true,
            message: 'Will request microphone access'
          };
        
        default:
          return {
            state: 'unknown',
            canCapture: true,
            message: 'Microphone permission state unknown'
          };
      }
    } catch (error) {
      console.error('[MicPermission] Error checking permission:', error);
      return {
        state: 'unknown',
        canCapture: true,
        message: 'Could not determine microphone permission state'
      };
    }
  }

  /**
   * Request microphone permission with user-friendly prompt
   */
  async requestPermission(): Promise<MicPermissionResult> {
    try {
      // First check current state
      const currentState = await this.checkPermission();
      
      if (currentState.state === 'denied') {
        return {
          state: 'denied',
          canCapture: false,
          message: '🎤 Microphone access is blocked. Please enable it in your browser settings:\n\n' +
                   '1. Click the lock icon in the address bar\n' +
                   '2. Find "Microphone" permissions\n' +
                   '3. Change to "Allow"\n' +
                   '4. Refresh the page'
        };
      }

      if (currentState.state === 'granted') {
        return currentState; // Already granted
      }

      // Request permission by attempting getUserMedia
      console.log('[MicPermission] Requesting microphone access...');
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });

      // Immediately stop the stream (we just wanted the permission)
      stream.getTracks().forEach(track => track.stop());

      console.log('[MicPermission] ✅ Permission granted!');

      return {
        state: 'granted',
        canCapture: true,
        message: 'Microphone access granted!'
      };
    } catch (error) {
      console.error('[MicPermission] Permission denied:', error);
      
      if (error instanceof DOMException) {
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
          return {
            state: 'denied',
            canCapture: false,
            message: '🎤 Microphone access denied. Please enable it in your browser settings.'
          };
        }
        
        if (error.name === 'NotFoundError') {
          return {
            state: 'denied',
            canCapture: false,
            message: '🎤 No microphone found. Please connect a microphone and try again.'
          };
        }
      }

      return {
        state: 'denied',
        canCapture: false,
        message: 'Could not access microphone. Please check your browser permissions.'
      };
    }
  }

  /**
   * Check if getUserMedia is supported
   */
  isSupported(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  /**
   * Get friendly error message based on permission state
   */
  getErrorMessage(state: MicPermissionState): string {
    const messages: Record<MicPermissionState, string> = {
      denied: '🎤 Microphone access is blocked. Please enable it in your browser settings to use voice features.',
      unsupported: '🎤 Your browser does not support microphone access. Please use a modern browser like Chrome, Firefox, or Safari.',
      unknown: '🎤 Could not check microphone permission. Please ensure your browser allows microphone access.',
      granted: '',
      prompt: ''
    };

    return messages[state] || 'Unknown microphone permission issue';
  }
}

export const micPermissionService = new MicPermissionService();