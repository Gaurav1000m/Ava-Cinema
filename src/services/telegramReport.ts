import { Platform } from 'react-native';
import { checkRateLimit, sanitizeInput } from '../utils/security';

export const TELEGRAM_GROUP_URL = 'https://t.me/gauravstudygroup';
const DEFAULT_CHAT_ID = '@gauravstudygroup';

export interface IssueReportPayload {
  category: string;
  message: string;
  contextTitle?: string;
  reporterName?: string;
}

export interface IssueReportResult {
  postedDirectly: boolean;
  error?: string;
  formattedText: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Posts an issue report directly to the configured Telegram group via Bot API
 * when `EXPO_PUBLIC_TELEGRAM_BOT_TOKEN` is set in `.env`.
 */
export async function sendIssueToTelegram(
  payload: IssueReportPayload
): Promise<IssueReportResult> {
  if (!checkRateLimit('telegram_report', 3, 60000)) {
    return {
      postedDirectly: false,
      error: 'Please wait a minute before sending another report.',
      formattedText: '',
    };
  }

  const safeCategory = sanitizeInput(payload.category);
  const safeContext = payload.contextTitle ? sanitizeInput(payload.contextTitle) : null;
  const safeUser = payload.reporterName ? sanitizeInput(payload.reporterName) : null;
  const safeMessage = sanitizeInput(payload.message);

  const plainLines = [
    '🚨 AVA Cinema — Issue Report',
    `• Category: ${safeCategory}`,
    safeContext ? `• Title: ${safeContext}` : null,
    safeUser ? `• User: ${safeUser}` : null,
    `• Platform: ${Platform.OS}`,
    '',
    safeMessage,
  ].filter((line): line is string => line !== null);

  const htmlLines = [
    '🚨 <b>AVA Cinema — Issue Report</b>',
    `• <b>Category:</b> ${escapeHtml(safeCategory)}`,
    safeContext ? `• <b>Title:</b> ${escapeHtml(safeContext)}` : null,
    safeUser ? `• <b>User:</b> ${escapeHtml(safeUser)}` : null,
    `• <b>Platform:</b> ${escapeHtml(Platform.OS)}`,
    '',
    escapeHtml(safeMessage),
  ].filter((line): line is string => line !== null);

  const formattedText = plainLines.join('\n');
  const htmlText = htmlLines.join('\n');
  const botToken = process.env.EXPO_PUBLIC_TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.EXPO_PUBLIC_TELEGRAM_CHAT_ID?.trim() || DEFAULT_CHAT_ID;

  if (!botToken) {
    return {
      postedDirectly: false,
      error: 'Telegram Bot token (EXPO_PUBLIC_TELEGRAM_BOT_TOKEN) is not configured.',
      formattedText,
    };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return {
        postedDirectly: false,
        error: data?.description || `Telegram API error (${res.status})`,
        formattedText,
      };
    }

    return { postedDirectly: true, formattedText };
  } catch (err: any) {
    return {
      postedDirectly: false,
      error: err?.message || 'Network request failed',
      formattedText,
    };
  }
}
