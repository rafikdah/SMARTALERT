import Constants from 'expo-constants';
import { Platform } from 'react-native';

type RuntimeProcess = {
  env?: Record<string, string | undefined>;
};

const DEFAULT_PORT = '3000';

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, '');
}

function readEnvApiUrl() {
  const runtimeProcess = (
    globalThis as typeof globalThis & { process?: RuntimeProcess }
  ).process;
  const apiUrl = runtimeProcess?.env?.EXPO_PUBLIC_API_URL?.trim();

  return apiUrl ? trimTrailingSlash(apiUrl) : null;
}

function readExtraApiUrl() {
  const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
  const apiUrl = typeof extra?.apiUrl === 'string' ? extra.apiUrl.trim() : '';

  return apiUrl ? trimTrailingSlash(apiUrl) : null;
}

function extractHost(candidate?: string | null): string | null {
  if (!candidate) {
    return null;
  }

  const trimmed = candidate.trim();

  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const nestedUrl = parsed.searchParams.get('url');

    if (nestedUrl) {
      return extractHost(decodeURIComponent(nestedUrl));
    }

    return parsed.hostname || null;
  } catch {
    const nestedUrlMatch = trimmed.match(/[?&]url=([^&]+)/);

    if (nestedUrlMatch) {
      return extractHost(decodeURIComponent(nestedUrlMatch[1]));
    }

    const hostPortMatch = trimmed.match(/^([a-z0-9.-]+):\d+$/i);
    return hostPortMatch?.[1] ?? null;
  }
}

function inferApiUrlFromExpo() {
  const host = extractHost(Constants.expoConfig?.hostUri) ?? extractHost(Constants.linkingUri);

  return host ? `http://${host}:${DEFAULT_PORT}` : null;
}

const fallbackHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';

const resolved =
  readEnvApiUrl() ??
  readExtraApiUrl() ??
  inferApiUrlFromExpo() ??
  `http://${fallbackHost}:${DEFAULT_PORT}`;

console.log('[API_URL] env:', readEnvApiUrl(), 'extra:', readExtraApiUrl(), 'infer:', inferApiUrlFromExpo(), '=> resolved:', resolved);

export const API_URL = resolved;