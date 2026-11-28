import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../common/queues/queue-names';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotificationsGateway } from '../notifications.gateway';
import { NotificationsService, DeliverJob } from '../notifications.service';

@Injectable()
@Processor(QUEUE_NAMES.NOTIFICATIONS_DELIVER, { concurrency: 4 })
export class DeliverNotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(DeliverNotificationProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationsGateway,
    private readonly notifications: NotificationsService,
  ) {
    super();
  }

  async process(job: Job<DeliverJob>): Promise<void> {
    const n = await this.prisma.notification.findUnique({ where: { id: job.data.notificationId } });
    if (!n || n.deletedAt) return;
    this.gateway.emitToUser(n.userId, 'notification', {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      payload: n.payload,
      createdAt: n.createdAt,
    });
    await this.notifications.markDelivered(n.id, 'SOCKET');
    // Email + push delivery can be added as additional branches here.
    this.logger.debug({ id: n.id }, 'Notification delivered via socket');
  }
}
