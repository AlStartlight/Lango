/**
 * Pure chat-message helpers shared by the DeepSeek client, the speaking prompt
 * builder, and the offline smoke test. No `server-only`, no network: this must
 * stay importable from a plain Node script.
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * DeepSeek rejects a conversation where an assistant message does not follow a
 * user message ("an assistant message must follow a user message"). Stored
 * history can start with the AI's opening line, and an unanswered learner turn
 * can leave two user messages adjacent, so every request is normalized:
 *
 * 1. consecutive same-role messages are merged,
 * 2. empty messages are dropped,
 * 3. a synthetic user turn is prepended when the transcript starts with the
 *    assistant (the session opening).
 */
export function normalizeChatMessages(messages: ChatMessage[]): ChatMessage[] {
  const system = messages.filter((message) => message.role === "system");
  const rest: ChatMessage[] = [];

  for (const message of messages) {
    if (message.role === "system") continue;
    const content = message.content.trim();
    if (!content) continue;
    const last = rest[rest.length - 1];
    if (last && last.role === message.role) {
      last.content = `${last.content}\n${content}`;
    } else {
      rest.push({ role: message.role, content });
    }
  }

  if (rest.length > 0 && rest[0].role === "assistant") {
    rest.unshift({ role: "user", content: "(Session start)" });
  }

  return [...system, ...rest];
}
