import type { StoredEvent } from './events.js';

export type ExportFormat = 'json' | 'csv';

const columns = [
  'sourceUrl', 'sourceSite', 'rawTitle', 'rawDateText', 'rawVenue', 'rawNeighborhood',
  'rawPriceText', 'rawDescription', 'scrapedAt', 'summary', 'startDateIso', 'category',
  'isFree', 'tags', 'processingStatus', 'listingIndex', 'isSaved', 'savedAt',
] as const satisfies readonly (keyof StoredEvent)[];

export class EventExporter {
  neutralizeCsvCell(value: string): string {
    // A spreadsheet can ignore leading whitespace when detecting formulas.
    return /^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(value) ? "'" + value : value;
  }

  serialize(events: readonly StoredEvent[], format: ExportFormat): Blob {
    if (format === 'json') {
      return new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' });
    }

    const lines = [columns.join(',')];
    for (const event of events) {
      const cells = columns.map(column => {
        const value = event[column];
        const text = Array.isArray(value) ? value.join(', ') : String(value ?? '');
        return '"' + this.neutralizeCsvCell(text).replaceAll('"', '""') + '"';
      });
      lines.push(cells.join(','));
    }
    return new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  }

  triggerLocalDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    // Leave time for the browser to start reading the Blob.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
