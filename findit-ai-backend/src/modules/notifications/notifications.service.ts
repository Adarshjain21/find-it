import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, NotificationType, NotificationChannel } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../../common/queues/queue-names';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  payload?: Record<string, unknown>;
  channels?: NotificationChannel[];
}

export interface DeliverJob {
  notificationId: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.NOTIFICATIONS_DELIVER) private readonly queue: Queue<DeliverJob>,
  ) {}

  async notify(input: CreateNotificationInput) {
    const row = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        payload: (input.payload ?? {}) as Prisma.InputJsonValue,
      },
    });
    await this.queue.add('deliver', { notificationId: row.id }, {
      jobId: `notify-${row.id}`,
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
    return row;
  }

  async list(userId: string, opts: { skip: number; take: number; unreadOnly?: boolean }) {
    const where: Prisma.NotificationWhereInput = {
      userId,
      deletedAt: null,
      readAt: opts.unreadOnly ? null : undefined,
    };
    const [items, total, unread] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, deletedAt: null, readAt: null } }),
    ]);
    return { total, unread, items };
  }

  async markRead(userId: string, id: string) {
    const n = await this.prisma.notification.findUnique({ where: { id } });
    if (!n || n.deletedAt) throw new NotFoundException('Notification not found.');
    if (n.userId !== userId) throw new ForbiddenException('Not your notification.');
    return this.prisma.notification.update({
      where: { id },
      data: { readAt: n.readAt ?? new Date() },
    });
  }

  async markAllRead(userId: string) {
    const r = await this.prisma.notification.updateMany({
      where: { userId, readAt: null, deletedAt: null },
      data: { readAt: new Date() },
    });
    return { updated: r.count };
  }

  async markDelivered(id: string, channel: NotificationChannel) {
    await this.prisma.notification.updateMany({
      where: { id, deliveredChannels: { hasSome: [] } },
      data: {},
    });
    // Append channel (PG array). Prisma doesn't support array append natively; use raw.
    await this.prisma.$executeRaw`
      UPDATE notifications
         SET delivered_channels =
             CASE WHEN ${channel}::"NotificationChannel" = ANY(delivered_channels)
                  THEN delivered_channels
                  ELSE array_append(delivered_channels, ${channel}::"NotificationChannel")
             END
       WHERE id = ${id}::uuid
    `;
  }
}
