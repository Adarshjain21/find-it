export const QUEUE_NAMES = {
  AI_EXTRACT: 'ai.extract',
  AI_EMBED_TEXT: 'ai.embed.text',
  AI_EMBED_IMAGE: 'ai.embed.image',
  AI_MATCH: 'ai.match',
  AI_DEDUPE: 'ai.dedupe',
  NOTIFICATIONS_DELIVER: 'notifications.deliver',
  ANALYTICS_AGGREGATE: 'analytics.aggregate',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
