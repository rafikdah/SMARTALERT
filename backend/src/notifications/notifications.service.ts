import { Injectable } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  async send(
    tokens: string | string[],
    title: string,
    body: string,
    data: object = {},
  ): Promise<void> {
    const tokenList = Array.isArray(tokens) ? tokens : [tokens];
    const validTokens = tokenList.filter((t) => !!t);
    if (!validTokens.length) return;

    const messages = validTokens.map((token) => ({
      to: token,
      sound: 'default',
      title,
      body,
      data,
      priority: 'high',
    }));

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });
      const result = await response.json();
      console.log(`📱 Push sent to ${validTokens.length} device(s)`, JSON.stringify(result));
    } catch (error) {
      console.error('❌ Push notification error:', error);
    }
  }
}
