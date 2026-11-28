/**
 * Reindex: recompute embeddings for all active reports.
 *
 * Use when:
 *  - You upgrade the embedding model
 *  - You change the text composition in TextEmbeddingProcessor.compose()
 *  - You restore from a backup that lost item_embeddings
 *
 * Runs through the queue so backpressure + retries are honoured.
 *
 *   pnpm ts-node --transpile-only scripts/reindex-embeddings.ts
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AIProcessingService } from '../src/modules/ai-processing/ai-processing.service';

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  const prisma = app.get(PrismaService);
  const ai = app.get(AIProcessingService);

  const lost = await prisma.lostReport.findMany({
    where: { deletedAt: null },
    select: { id: true },
  });
  const found = await prisma.foundReport.findMany({
    where: { deletedAt: null },
    select: { id: true },
  });

  console.log(`Enqueueing ${lost.length} LOST + ${found.length} FOUND reports for re-embedding`);

  for (const r of lost) {
    await ai.enqueueTextEmbedding({ sourceType: 'LOST_REPORT', sourceId: r.id });
  }
  for (const r of found) {
    await ai.enqueueTextEmbedding({ sourceType: 'FOUND_REPORT', sourceId: r.id });
  }

  console.log('Done. Watch workers for progress.');
  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
