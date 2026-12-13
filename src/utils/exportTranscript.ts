import {
  getCleanSourceDomain,
  type DebateSessionState,
  type FactCheckVerdict,
  type WebSource,
} from '../types/debate';

export function formatDuration(seconds?: number): string {
  if (seconds === undefined || seconds === null) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function verdictLabelPl(verdict: FactCheckVerdict): string {
  switch (verdict) {
    case 'verified':
      return 'Potwierdzone';
    case 'nuanced':
      return 'Z zastrzeżeniem';
    case 'disputed':
      return 'Podważone';
  }
}

export function collectUniqueSources(session: DebateSessionState): WebSource[] {
  const seen = new Set<string>();
  const sources: WebSource[] = [];
  for (const entry of session.entries) {
    for (const src of entry.sources ?? []) {
      if (!seen.has(src.uri)) {
        seen.add(src.uri);
        sources.push(src);
      }
    }
  }
  for (const fc of session.factChecks) {
    for (const src of fc.sources) {
      if (!seen.has(src.uri)) {
        seen.add(src.uri);
        sources.push(src);
      }
    }
  }
  return sources;
}

function formatSourceMarkdown(src: WebSource): string {
  const cleanDom = getCleanSourceDomain(src);
  return cleanDom ? `[${src.title}](${src.uri}) (${cleanDom})` : `[${src.title}](${src.uri})`;
}

export function exportSessionToMarkdown(session: DebateSessionState): string {
  const { config, entries, factChecks, scores } = session;
  const lines: string[] = [];

  lines.push('# Debata oksfordzka — transkrypcja i protokół weryfikacji');
  lines.push('');
  lines.push(`**Teza:** *„${config.motion}”*`);
  lines.push('');
  if (config.infoSlide.trim()) {
    lines.push(`**Infoslajd:** ${config.infoSlide.trim()}`);
    lines.push('');
  }
  lines.push(
    `**Język debaty:** ${config.debateLanguage || 'Polski'} | **Mówcy na stronę:** ${config.speakersPerSide} | **Czas na mowę:** ${config.timePerSpeechMinutes} min | ` +
      `**Tempo:** ${config.wordsPerMinute} sł./min | **Model główny:** ${config.globalModel} | ` +
      `**Wyszukiwarka Google:** ${config.webSearchEnabled ? 'włączona' : 'wyłączona'}`
  );
  lines.push('');
  lines.push(`**Data:** ${new Date(session.createdAt).toLocaleString('pl-PL')}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const entry of entries) {
    lines.push(`## ${entry.heading}`);
    lines.push('');
    const meta: string[] = [`Model: ${entry.modelUsed}`];
    if (entry.wordCount) meta.push(`${entry.wordCount} słów`);
    if (entry.durationSeconds !== undefined) {
      meta.push(
        `czas ≈ ${formatDuration(entry.durationSeconds)}` +
          (entry.limitSeconds ? ` (limit ${formatDuration(entry.limitSeconds)})` : '')
      );
    }
    lines.push(`*${meta.join(' · ')}*`);
    lines.push('');

    if (entry.chairIntro) {
      lines.push(`> ${entry.chairIntro}`);
      lines.push('');
    }

    lines.push(entry.content);
    lines.push('');

    if (entry.marshalNote) {
      lines.push(`*${entry.marshalNote}*`);
      lines.push('');
    }
    if (entry.secretaryNote) {
      lines.push(`*${entry.secretaryNote}*`);
      lines.push('');
    }

    if (entry.sources && entry.sources.length > 0) {
      lines.push('**Źródła internetowe:**');
      for (const src of entry.sources) {
        lines.push(`- ${formatSourceMarkdown(src)}`);
      }
      lines.push('');
    }
  }

  if (scores) {
    lines.push('---');
    lines.push('');
    lines.push('## Protokół punktacji');
    lines.push('');
    lines.push('| Mówca | Strona | Czas | Kary | Punkty |');
    lines.push('|-------|--------|------|------|--------|');
    for (const s of scores.individualScores) {
      lines.push(
        `| ${s.speakerName} | ${s.side === 'proposition' ? 'Propozycja' : 'Opozycja'} | ${formatDuration(s.durationSeconds)} | ${s.penalty ? `−${s.penalty}` : '0'} | ${s.points ?? '—'} / 30 |`
      );
    }
    lines.push('');
    lines.push(
      `**Wynik końcowy:** Propozycja ${scores.propositionFinal ?? '—'} pkt ` +
        `(surowe ${scores.propositionRaw ?? '—'}, kary −${scores.propositionPenalty}) — ` +
        `Opozycja ${scores.oppositionFinal ?? '—'} pkt ` +
        `(surowe ${scores.oppositionRaw ?? '—'}, kary −${scores.oppositionPenalty})`
    );
    lines.push('');
    lines.push(`**Zwycięzca:** ${scores.winner}`);
    lines.push('');
  }

  if (factChecks.length > 0) {
    lines.push('---');
    lines.push('');
    lines.push('## Rejestr weryfikacji faktów');
    lines.push('');
    for (const fc of factChecks) {
      lines.push(
        `- **[${verdictLabelPl(fc.verdict)}]** (${fc.claimedBySpeakerName}, weryfikacja: ${fc.checkedByName}): „${fc.claim}” — ${fc.explanation}`
      );
      if (fc.sources.length > 0) {
        lines.push(`  Źródła: ${fc.sources.map(formatSourceMarkdown).join(', ')}`);
      }
    }
    lines.push('');
  }

  const uniqueSources = collectUniqueSources(session);
  if (uniqueSources.length > 0) {
    lines.push('---');
    lines.push('');
    lines.push('## Bibliografia źródeł internetowych');
    lines.push('');
    uniqueSources.forEach((src, i) => {
      lines.push(`${i + 1}. ${formatSourceMarkdown(src)}`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
