import { SM2Record } from '../types/study';

export type ReviewQuality = 1 | 3 | 4 | 5; // 1=忘记, 3=模糊, 4=熟悉, 5=秒杀

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialSM2(): SM2Record {
  return {
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextReviewAt: 0,
  };
}

export function calculateNextSM2(prev: SM2Record | undefined, quality: ReviewQuality, now = Date.now()): SM2Record {
  const record = prev ?? createInitialSM2();
  let { repetitions, intervalDays, easeFactor } = record;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 0;
    // Review again in 10 minutes
    return {
      repetitions,
      intervalDays,
      easeFactor: Math.max(1.3, easeFactor - 0.2),
      nextReviewAt: now + 10 * 60 * 1000,
      lastQuality: quality,
    };
  }

  if (repetitions === 0) {
    intervalDays = quality === 5 ? 3 : 1;
  } else if (repetitions === 1) {
    intervalDays = quality === 5 ? 7 : 4;
  } else {
    intervalDays = Math.round(intervalDays * easeFactor * (quality === 5 ? 1.15 : 1));
  }

  repetitions += 1;
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  return {
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    nextReviewAt: now + intervalDays * DAY_MS,
    lastQuality: quality,
  };
}

export function isDueForReview(record: SM2Record | undefined, now = Date.now()): boolean {
  if (!record) return true;
  return record.nextReviewAt <= now;
}

export function formatNextInterval(record: SM2Record | undefined, now = Date.now()): string {
  if (!record || record.nextReviewAt <= now) return '待复习';
  const diffMs = record.nextReviewAt - now;
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}分钟后`;
  const hours = Math.round(diffMs / 3600000);
  if (hours < 24) return `${hours}小时后`;
  const days = Math.round(diffMs / DAY_MS);
  return `${days}天后`;
}
