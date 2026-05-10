import { testBlocks, zoneInfo, type ZoneKey } from "../data/testData";

export type ZoneResult = {
  blockId: number;
  partner1Avg: number;
  partner2Avg: number;
  diff: number;
  zone: ZoneKey;
};

export const detectZone = (diff: number): ZoneKey => {
  if (diff <= 1) return "green";
  if (diff <= 2) return "yellow";
  if (diff <= 3) return "red";
  return "critical";
};

export const calculateZoneResults = (
  partner1Answers: Record<number, number>,
  partner2Answers: Record<number, number>,
): ZoneResult[] =>
  testBlocks.map((block) => {
    const [q1, q2] = block.questions;
    const partner1Avg =
      ((partner1Answers[q1.id] ?? 0) + (partner1Answers[q2.id] ?? 0)) / 2;
    const partner2Avg =
      ((partner2Answers[q1.id] ?? 0) + (partner2Answers[q2.id] ?? 0)) / 2;
    const diff = Math.abs(partner1Avg - partner2Avg);
    return {
      blockId: block.id,
      partner1Avg,
      partner2Avg,
      diff: Number(diff.toFixed(2)),
      zone: detectZone(diff),
    };
  });

export const getOverallConclusion = (zones: ZoneResult[]): string => {
  const hasCritical = zones.some((item) => item.zone === "critical");
  const hasYellowOrRed = zones.some(
    (item) => item.zone === "yellow" || item.zone === "red",
  );
  if (hasCritical) return "Есть тема, которую нельзя игнорировать перед браком.";
  if (hasYellowOrRed)
    return "У вашей пары есть темы, которые лучше обсудить до брака.";
  return "У вас много совпадений, но есть темы, которые стоит проговорить.";
};

const priority: Record<ZoneKey, number> = {
  critical: 4,
  red: 3,
  yellow: 2,
  green: 1,
};

export const getTopThreeTopics = (zones: ZoneResult[]): ZoneResult[] =>
  [...zones]
    .sort((a, b) => {
      const byZone = priority[b.zone] - priority[a.zone];
      if (byZone !== 0) return byZone;
      return b.diff - a.diff;
    })
    .slice(0, 3);

export const getZoneDescription = (zone: ZoneKey) => zoneInfo[zone];
