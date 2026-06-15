import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getToolById, getToolLinkingSections } from '../lib/catalog/helpers';

type RawEvent = Record<string, unknown>;

type Bucket = {
  section: string;
  rank: number;
};

function normalizeSectionId(value: string) {
  const section = value.trim().toLowerCase();

  if (section === 'related tools' || section === 'related-tools') {
    return 'related-tools';
  }

  if (section === 'similar tools' || section === 'similar-tools') {
    return 'similar-tools';
  }

  if (section === 'same category tools' || section === 'same-category-tools') {
    return 'same-category-tools';
  }

  if (section === 'users also use' || section === 'users-also-use') {
    return 'users-also-use';
  }

  return section;
}

function readString(record: RawEvent, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }

  return null;
}

function readNumber(record: RawEvent, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

function parseJsonPayload(payload: string) {
  const parsed = JSON.parse(payload) as unknown;

  if (Array.isArray(parsed)) {
    return parsed.filter((item): item is RawEvent => typeof item === 'object' && item !== null);
  }

  if (typeof parsed === 'object' && parsed !== null) {
    const objectPayload = parsed as Record<string, unknown>;

    if (Array.isArray(objectPayload.events)) {
      return objectPayload.events.filter((item): item is RawEvent => typeof item === 'object' && item !== null);
    }

    if (Array.isArray(objectPayload.dataLayer)) {
      return objectPayload.dataLayer.filter((item): item is RawEvent => typeof item === 'object' && item !== null);
    }
  }

  throw new Error('Unsupported JSON payload structure. Expected array, { events: [] }, or { dataLayer: [] }.');
}

function parseNdjsonPayload(payload: string) {
  const events: RawEvent[] = [];
  const lines = payload
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  for (const line of lines) {
    const parsed = JSON.parse(line) as unknown;
    if (typeof parsed === 'object' && parsed !== null) {
      events.push(parsed as RawEvent);
    }
  }

  if (events.length === 0) {
    throw new Error('No events found in NDJSON payload.');
  }

  return events;
}

function parseEventFile(filePath: string) {
  const content = readFileSync(filePath, 'utf8').trim();
  if (!content) {
    throw new Error('Event file is empty.');
  }

  try {
    return parseJsonPayload(content);
  } catch {
    return parseNdjsonPayload(content);
  }
}

function toBucketKey(bucket: Bucket) {
  return `${bucket.section}::${bucket.rank}`;
}

function incrementCounter(map: Map<string, number>, key: string, amount = 1) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

function printSectionCtr(title: string, impressions: Map<string, number>, clicks: Map<string, number>) {
  const sections = new Set([...impressions.keys(), ...clicks.keys()]);
  const rows = Array.from(sections).map((section) => {
    const sectionImpressions = impressions.get(section) ?? 0;
    const sectionClicks = clicks.get(section) ?? 0;
    const ctr = sectionImpressions > 0 ? sectionClicks / sectionImpressions : null;

    return {
      section,
      impressions: sectionImpressions,
      clicks: sectionClicks,
      ctr,
    };
  });

  rows.sort((a, b) => {
    const aCtr = a.ctr ?? -1;
    const bCtr = b.ctr ?? -1;
    return bCtr - aCtr || b.clicks - a.clicks || a.section.localeCompare(b.section);
  });

  console.log(title);
  if (rows.length === 0) {
    console.log('- no section data');
    console.log('');
    return;
  }

  for (const row of rows) {
    const ctrLabel = row.ctr === null ? 'n/a' : formatPercent(row.ctr);
    const suffix = row.ctr === null && row.clicks > 0 ? ' (unattributed clicks)' : '';
    console.log(`- ${row.section}: ctr=${ctrLabel} clicks=${row.clicks} impressions=${row.impressions}${suffix}`);
  }
  console.log('');
}

function printRankCtr(title: string, impressionsByBucket: Map<string, number>, clicksByBucket: Map<string, number>) {
  const rows = Array.from(new Set([...impressionsByBucket.keys(), ...clicksByBucket.keys()]))
    .map((bucketKey) => {
      const [section, rankToken] = bucketKey.split('::');
      const rank = Number(rankToken);
      const impressions = impressionsByBucket.get(bucketKey) ?? 0;
      const clicks = clicksByBucket.get(bucketKey) ?? 0;
      const ctr = impressions > 0 ? clicks / impressions : null;

      return {
        section,
        rank,
        impressions,
        clicks,
        ctr,
      };
    })
    .sort((a, b) => {
      if (a.section !== b.section) {
        return a.section.localeCompare(b.section);
      }

      return a.rank - b.rank;
    });

  console.log(title);
  if (rows.length === 0) {
    console.log('- no section-rank data');
    console.log('');
    return;
  }

  for (const row of rows) {
    const ctrLabel = row.ctr === null ? 'n/a' : formatPercent(row.ctr);
    const suffix = row.ctr === null && row.clicks > 0 ? ' (unattributed clicks)' : '';
    console.log(`- ${row.section} rank ${row.rank}: ctr=${ctrLabel} clicks=${row.clicks} impressions=${row.impressions}${suffix}`);
  }
  console.log('');
}

function auditRecommendationCtr(fileArg: string) {
  const eventFilePath = resolve(process.cwd(), fileArg);
  const events = parseEventFile(eventFilePath);

  const sectionImpressions = new Map<string, number>();
  const sectionClicks = new Map<string, number>();
  const bucketImpressions = new Map<string, number>();
  const bucketClicks = new Map<string, number>();

  let toolViewEvents = 0;
  let recommendationClickEvents = 0;
  let skippedViewEvents = 0;
  let skippedClickEvents = 0;

  for (const eventRecord of events) {
    const eventName = readString(eventRecord, 'event')?.toLowerCase();
    if (!eventName) {
      continue;
    }

    if (eventName === 'tool_viewed') {
      toolViewEvents += 1;
      const sourceToolId = readString(eventRecord, 'tool_id', 'toolId');
      if (!sourceToolId) {
        skippedViewEvents += 1;
        continue;
      }

      const sourceTool = getToolById(sourceToolId);
      if (!sourceTool) {
        skippedViewEvents += 1;
        continue;
      }

      const sections = getToolLinkingSections(sourceTool);
      const sectionEntries: Array<{ section: string; itemCount: number }> = [
        { section: 'related-tools', itemCount: sections.relatedTools.length },
        { section: 'similar-tools', itemCount: sections.similarTools.length },
        { section: 'same-category-tools', itemCount: sections.sameCategoryTools.length },
        { section: 'users-also-use', itemCount: sections.usersAlsoUse.length },
      ];

      for (const sectionEntry of sectionEntries) {
        for (let rank = 1; rank <= sectionEntry.itemCount; rank += 1) {
          incrementCounter(sectionImpressions, sectionEntry.section);
          incrementCounter(bucketImpressions, toBucketKey({ section: sectionEntry.section, rank }));
        }
      }

      continue;
    }

    if (eventName === 'tool_recommendation_clicked') {
      recommendationClickEvents += 1;
      const sectionRaw = readString(eventRecord, 'recommendation_section', 'recommendationSection');
      const rankRaw = readNumber(eventRecord, 'recommendation_rank', 'recommendationRank');

      if (!sectionRaw || !rankRaw || rankRaw < 1) {
        skippedClickEvents += 1;
        continue;
      }

      const section = normalizeSectionId(sectionRaw);
      const rank = Math.floor(rankRaw);

      incrementCounter(sectionClicks, section);
      incrementCounter(bucketClicks, toBucketKey({ section, rank }));
    }
  }

  const totalImpressions = Array.from(sectionImpressions.values()).reduce((sum, value) => sum + value, 0);
  const totalClicks = Array.from(sectionClicks.values()).reduce((sum, value) => sum + value, 0);
  const attributableClicks = Array.from(bucketClicks.entries()).reduce((sum, [bucketKey, clicks]) => {
    const impressions = bucketImpressions.get(bucketKey) ?? 0;
    return impressions > 0 ? sum + clicks : sum;
  }, 0);
  const unattributedClicks = totalClicks - attributableClicks;
  const overallCtr = totalImpressions > 0 ? attributableClicks / totalImpressions : 0;

  console.log('Recommendation CTR Audit');
  console.log('========================');
  console.log(`event file: ${eventFilePath}`);
  console.log(`events scanned: ${events.length}`);
  console.log(`tool_viewed events: ${toolViewEvents}`);
  console.log(`tool_recommendation_clicked events: ${recommendationClickEvents}`);
  console.log(`skipped tool_viewed events: ${skippedViewEvents}`);
  console.log(`skipped recommendation clicks: ${skippedClickEvents}`);
  console.log(`total recommendation impressions: ${totalImpressions}`);
  console.log(`total recommendation clicks: ${totalClicks}`);
  console.log(`attributable recommendation clicks: ${attributableClicks}`);
  console.log(`unattributed recommendation clicks: ${unattributedClicks}`);
  console.log(`overall recommendation ctr (attributable): ${formatPercent(overallCtr)}`);
  console.log('');

  printSectionCtr('CTR by section', sectionImpressions, sectionClicks);
  printRankCtr('CTR by section and rank', bucketImpressions, bucketClicks);
}

try {
  const eventFileArg = process.argv[2];
  if (!eventFileArg) {
    throw new Error('Usage: npm run audit-recommendation-ctr -- <path-to-events.json|events.ndjson>');
  }

  auditRecommendationCtr(eventFileArg);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`audit-recommendation-ctr failed: ${message}`);
  process.exitCode = 1;
}
