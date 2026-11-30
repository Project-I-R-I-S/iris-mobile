import Constants from 'expo-constants';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { getErrorMessage } from '@/utils/errors';

WebBrowser.maybeCompleteAuthSession();

/**
 * Kicks off the Google Sign-In flow, verifies the ID token against our
 * backend via AuthContext, and updates session state. Failures are surfaced
 * through `error` so the screen can show them (they used to be swallowed).
 */
export function useGoogleAuth() {
  const { loginWithGoogleIdToken } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const extra = Constants.expoConfig?.extra ?? {};
  const iosClientId = extra.googleClientIdIos as string | undefined;
  const androidClientId = extra.googleClientIdAndroid as string | undefined;
  const webClientId = extra.googleClientIdWeb as string | undefined;

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    iosClientId,
    androidClientId,
    webClientId,
  });

  const platformClientId =
    Platform.OS === 'ios' ? iosClientId : Platform.OS === 'android' ? androidClientId : webClientId;
  const isConfigured = !!platformClientId && !platformClientId.startsWith('your-');

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success' && response.params.id_token) {
      setIsSigningIn(true);
      loginWithGoogleIdToken(response.params.id_token)
        .catch((err) => setError(getErrorMessage(err, 'Google sign-in failed. Try again.')))
        .finally(() => setIsSigningIn(false));
    } else if (response.type === 'error') {
      setError(response.error?.message ?? 'Google sign-in failed. Try again.');
    }
  }, [response, loginWithGoogleIdToken]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    await promptAsync();
  }, [promptAsync]);

  return {
    signInWithGoogle,
    isReady: isConfigured && !!request,
    isSigningIn,
    error,
  };
}
