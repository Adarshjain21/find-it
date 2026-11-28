import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClaimStatus, Custody, Prisma, ReportStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { HandoverDto, ReviewClaimDto } from './dto/review-claim.dto';
import type { Role } from '../../common/constants/roles';

@Injectable()
export class ClaimsService {
  private readonly logger = new Logger(ClaimsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditLogsService,
  ) {}

  async create(claimantId: string, dto: CreateClaimDto) {
    const found = await this.prisma.foundReport.findUnique({
      where: { id: dto.foundReportId },
      select: { id: true, userId: true, status: true, deletedAt: true, campusId: true },
    });
    if (!found || found.deletedAt) throw new NotFoundException('Found report not found.');
    if (found.status === ReportStatus.RETURNED || found.status === ReportStatus.CLOSED) {
      throw new BadRequestException('This found report is already closed.');
    }
    if (found.userId === claimantId) {
      throw new BadRequestException('You cannot claim your own found report.');
    }

    // Prevent the same claimant re-submitting while an earlier claim is still open.
    const existingOpen = await this.prisma.claim.findFirst({
      where: {
        foundReportId: dto.foundReportId,
        claimantId,
        status: { in: [ClaimStatus.PENDING, ClaimStatus.UNDER_REVIEW] },
      },
    });
    if (existingOpen) throw new ConflictException('You already have an open claim for this report.');

    const claim = await this.prisma.claim.create({
      data: {
        foundReportId: dto.foundReportId,
        claimantId,
        rationale: dto.rationale,
        status: ClaimStatus.PENDING,
      },
    });

    await this.notifications.notify({
      userId: found.userId,
      type: 'ADMIN_ANNOUNCEMENT',
      title: 'A claim was filed on your found report',
      body: 'An admin will review it. You will be notified of the outcome.',
      payload: { claimId: claim.id, foundReportId: dto.foundReportId },
    });

    await this.audit.log({ actorId: claimantId, event: 'claim.create', context: { claimId: claim.id } });

    return claim;
  }

  async get(id: string, actor: { id: string; role: Role }) {
    const claim = await this.prisma.claim.findUnique({
      where: { id },
      include: {
        foundReport: { select: { id: true, userId: true, campusId: true } },
        verifications: {
          select: {
            id: true,
            evidenceType: true,
            description: true,
            mimeType: true,
            sizeBytes: true,
            uploadedAt: true,
            // storageKey intentionally omitted from this projection.
          },
        },
        handover: true,
      },
    });
    if (!claim) throw new NotFoundException('Claim not found.');
    this.assertCanRead(claim, actor);
    return claim;
  }

  async uploadEvidence(
    claimId: string,
    actor: { id: string; role: Role },
    input: { bytes: Buffer; mimeType: string; evidenceType: string; description?: string },
  ) {
    const claim = await this.prisma.claim.findUnique({ where: { id: claimId }, select: { id: true, claimantId: true } });
    if (!claim) throw new NotFoundException('Claim not found.');
    if (claim.claimantId !== actor.id && actor.role !== 'ADMIN' && actor.role !== 'MODERATOR') {
      throw new ForbiddenException('Only the claimant can upload evidence.');
    }
    const stored = await this.storage.saveImage({
      bytes: input.bytes,
      mimeType: input.mimeType,
    });
    const row = await this.prisma.claimVerification.create({
      data: {
        claimId,
        evidenceType: input.evidenceType,
        description: input.description,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        isPrivate: true,
      },
    });
    await this.audit.log({ actorId: actor.id, event: 'claim.evidence.upload', context: { claimId, evidenceId: row.id } });
    return { id: row.id, evidenceType: row.evidenceType, mimeType: row.mimeType, sizeBytes: row.sizeBytes };
  }

  async getEvidenceBytes(evidenceId: string, actor: { id: string; role: Role }) {
    const ev = await this.prisma.claimVerification.findUnique({
      where: { id: evidenceId },
      include: { claim: { select: { claimantId: true } } },
    });
    if (!ev) throw new NotFoundException('Evidence not found.');
    const privileged = actor.role === 'ADMIN' || actor.role === 'MODERATOR';
    if (!privileged && ev.claim.claimantId !== actor.id) {
      throw new ForbiddenException('Not allowed to view this evidence.');
    }
    const bytes = await this.storage.readAsBuffer(ev.storageKey);
    return { bytes, mimeType: ev.mimeType };
  }

  async review(claimId: string, reviewer: { id: string; role: Role }, dto: ReviewClaimDto) {
    if (reviewer.role !== 'ADMIN' && reviewer.role !== 'MODERATOR') {
      throw new ForbiddenException('Only admins or moderators can review claims.');
    }
    const claim = await this.prisma.claim.findUnique({ where: { id: claimId } });
    if (!claim) throw new NotFoundException('Claim not found.');

    if (dto.status === ClaimStatus.APPROVED) {
      const otherApproved = await this.prisma.claim.findFirst({
        where: {
          foundReportId: claim.foundReportId,
          id: { not: claim.id },
          status: { in: [ClaimStatus.APPROVED, ClaimStatus.COMPLETED] },
        },
      });
      if (otherApproved) throw new ConflictException('Another claim on this found report is already approved.');
    }

    const updated = await this.prisma.claim.update({
      where: { id: claimId },
      data: {
        status: dto.status,
        reviewerId: reviewer.id,
        reviewedAt: new Date(),
        rejectionReason: dto.status === ClaimStatus.REJECTED ? dto.rejectionReason : null,
      },
    });

    // Notify claimant.
    const notifPayload = { claimId };
    if (dto.status === ClaimStatus.APPROVED) {
      await this.notifications.notify({
        userId: claim.claimantId,
        type: 'CLAIM_APPROVED',
        title: 'Claim approved',
        body: 'An admin approved your claim. You will be contacted for handover.',
        payload: notifPayload,
      });
    } else if (dto.status === ClaimStatus.REJECTED) {
      await this.notifications.notify({
        userId: claim.claimantId,
        type: 'CLAIM_REJECTED',
        title: 'Claim rejected',
        body: dto.rejectionReason ?? 'An admin reviewed and rejected your claim.',
        payload: notifPayload,
      });
    }

    await this.audit.log({
      actorId: reviewer.id,
      event: 'claim.review',
      context: { claimId, status: dto.status },
    });

    await this.prisma.adminAction.create({
      data: {
        adminId: reviewer.id,
        action: `claim.${dto.status.toLowerCase()}`,
        targetType: 'claim',
        targetId: claim.id,
        rationale: dto.rejectionReason,
        afterState: { status: dto.status } as Prisma.InputJsonValue,
      },
    });

    return updated;
  }

  async completeHandover(claimId: string, reviewer: { id: string; role: Role }, dto: HandoverDto) {
    if (reviewer.role !== 'ADMIN' && reviewer.role !== 'MODERATOR' && reviewer.role !== 'SECURITY') {
      throw new ForbiddenException('Only admins, moderators, or security can record a handover.');
    }
    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: { foundReport: true },
    });
    if (!claim) throw new NotFoundException('Claim not found.');
    if (claim.status !== ClaimStatus.APPROVED) {
      throw new BadRequestException('Handover is only allowed for APPROVED claims.');
    }

    const now = new Date();
    const result = await this.prisma.$transaction([
      this.prisma.handoverRecord.create({
        data: {
          claimId,
          adminId: reviewer.id,
          recipientName: dto.recipientName,
          recipientIdType: dto.recipientIdType,
          recipientIdNumber: dto.recipientIdNumber,
          locationLabel: dto.locationLabel,
          notes: dto.notes,
          handoverAt: now,
        },
      }),
      this.prisma.claim.update({ where: { id: claimId }, data: { status: ClaimStatus.COMPLETED } }),
      this.prisma.foundReport.update({
        where: { id: claim.foundReportId },
        data: {
          status: ReportStatus.RETURNED,
          custody: Custody.HANDED_OVER,
          resolvedAt: now,
        },
      }),
      this.prisma.adminAction.create({
        data: {
          adminId: reviewer.id,
          action: 'claim.handover',
          targetType: 'claim',
          targetId: claimId,
          afterState: { recipient: dto.recipientName } as Prisma.InputJsonValue,
        },
      }),
    ]);

    await this.notifications.notify({
      userId: claim.claimantId,
      type: 'HANDOVER_COMPLETED',
      title: 'Handover recorded',
      body: 'The item has been handed over. Thank you for using FindIt AI.',
      payload: { claimId },
    });

    await this.audit.log({ actorId: reviewer.id, event: 'claim.handover', context: { claimId } });

    return { handover: result[0], claim: result[1] };
  }

  async listMine(userId: string) {
    return this.prisma.claim.findMany({
      where: { claimantId: userId },
      orderBy: { createdAt: 'desc' },
      include: { foundReport: { select: { id: true, description: true } } },
    });
  }

  async listPendingForAdmin() {
    return this.prisma.claim.findMany({
      where: { status: { in: [ClaimStatus.PENDING, ClaimStatus.UNDER_REVIEW] } },
      orderBy: { createdAt: 'asc' },
      include: { foundReport: { select: { id: true, description: true } }, claimant: { select: { id: true, email: true } } },
    });
  }

  private assertCanRead(
    claim: { claimantId: string; foundReport: { userId: string } },
    actor: { id: string; role: Role },
  ) {
    const privileged = actor.role === 'ADMIN' || actor.role === 'MODERATOR' || actor.role === 'SECURITY';
    if (privileged) return;
    if (claim.claimantId === actor.id) return;
    if (claim.foundReport.userId === actor.id) return;
    throw new ForbiddenException('Not allowed to view this claim.');
  }
}
