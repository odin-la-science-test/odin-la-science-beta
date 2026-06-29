// ═══════════════════════════════════════════════════════════════════════════
// LOGGER - Centralized logging utility
//
// Replaces all direct console.* usage. In dev, logs to console.
// In prod, logs warn/error to console AND sends errors to Sentry/GlitchTip.
// ═══════════════════════════════════════════════════════════════════════════

import * as Sentry from '@sentry/react';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const isDev = import.meta.env.DEV;
const minLevel: LogLevel = isDev ? 'debug' : 'warn';

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[minLevel];
}

function formatPrefix(level: LogLevel, tag?: string): string {
  const label = level.toUpperCase().padEnd(5);
  return tag ? `[${label}] [${tag}]` : `[${label}]`;
}

/** Sends errors and warnings to Sentry/GlitchTip. */
function sendToSentry(level: LogLevel, message: string, args: unknown[], tag?: string) {
  const fullMessage = tag ? `[${tag}] ${message}` : message;

  if (level === 'error') {
    const error = args.find((a) => a instanceof Error);
    if (error) {
      Sentry.captureException(error, { extra: { message: fullMessage, args } });
    } else {
      Sentry.captureMessage(fullMessage, { level: 'error', extra: { args } });
    }
  } else if (level === 'warn') {
    Sentry.captureMessage(fullMessage, { level: 'warning', extra: { args } });
  }
}

function log(level: LogLevel, message: string, args: unknown[], tag?: string) {
  if (shouldLog(level)) {
    const prefix = formatPrefix(level, tag);
    if (level === 'debug') console.debug(prefix, message, ...args);
    else if (level === 'info') console.info(prefix, message, ...args);
    else if (level === 'warn') console.warn(prefix, message, ...args);
    else console.error(prefix, message, ...args);
  }

  // Send warn/error to Sentry only in production
  // (in DEV, HMR warnings and other dev artefacts pollute GlitchTip unnecessarily)
  if ((level === 'error' || level === 'warn') && !isDev) {
    sendToSentry(level, message, args, tag);
  }
}

export const logger = {
  debug: (message: string, ...args: unknown[]) => log('debug', message, args),
  info: (message: string, ...args: unknown[]) => log('info', message, args),
  warn: (message: string, ...args: unknown[]) => log('warn', message, args),
  error: (message: string, ...args: unknown[]) => log('error', message, args),

  /** Scoped logger — all messages prefixed with [TAG] */
  tagged(tag: string) {
    return {
      debug: (message: string, ...args: unknown[]) => log('debug', message, args, tag),
      info: (message: string, ...args: unknown[]) => log('info', message, args, tag),
      warn: (message: string, ...args: unknown[]) => log('warn', message, args, tag),
      error: (message: string, ...args: unknown[]) => log('error', message, args, tag),
    };
  },
};
