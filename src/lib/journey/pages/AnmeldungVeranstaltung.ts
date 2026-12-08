/**
 * useAnmeldungVeranstaltungPage — the workings of the public page „anmeldung-veranstaltung“, generated from the plan.
 * (designed page hook — a view `src/pages/public/AnmeldungVeranstaltungView.tsx` draws what it returns; without one the
 *  generated page `designed/AnmeldungVeranstaltung` draws it)
 *
 * Über den Link einer Veranstaltung sehen Gäste die Veranstaltung mit ihren Programmpunkten und den noch freien Plätzen, ohne Daten anderer Gäste. Sie melden sich mit Name, E-Mail und Anzahl Personen an. Die Plätze sind begrenzt.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useAnmeldungVeranstaltungPage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import type { JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import type { PublicPageBase } from '@/lib/journey/usePublicPage';
import { frameHeading, frameState, usePageFacts, usePageFrame, usePageLists, type PageList, type PageListDef } from '@/lib/journey/pageFrame';
import { ENTRIES } from '@/config/entries';

export const AnmeldungVeranstaltungSlug = 'anmeldung-veranstaltung';

export type AnmeldungVeranstaltungState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type AnmeldungVeranstaltungFactKey = 'sparte' | 'beschreibung' | 'beginn' | 'maximale_plaetze' | 'veranstalter';

export interface AnmeldungVeranstaltungFact {
  key: AnmeldungVeranstaltungFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface AnmeldungVeranstaltungPage {
  state: AnmeldungVeranstaltungState;
  /** the link record's name (its „titel“), else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: AnmeldungVeranstaltungFact[];
  fact(key: AnmeldungVeranstaltungFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  /** the lists the page shows beside its main part, by entity — narrowed to the link record and ordered (draw
   *  them where they help the visitor; `text(r, key)` reads a field, a reference by its record's name) */
  lists: Record<string, PageList>;
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: AnmeldungVeranstaltungFactKey; label: string }> = [  { key: 'sparte', label: "Sparte" },  { key: 'beschreibung', label: "Beschreibung" },  { key: 'beginn', label: "Datum und Beginn" },  { key: 'maximale_plaetze', label: "Maximale Anzahl Plätze" },  { key: 'veranstalter', label: "Veranstalter" },];
const HEAD: EntityKey | null = 'veranstaltungen' as EntityKey;
/** the lists the page shows beside its main part (the plan's display lists) */
const LISTS_READ: PageListDef[] = [{"entity": "programmpunkte", "per": "veranstaltung", "sort": "zeitpunkt"}];

/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [["vorname", "nachname", "email"], ["anzahl_personen", "anmerkung"]];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = true;

export function useAnmeldungVeranstaltungPage(): AnmeldungVeranstaltungPage {
  // the frame (base, door, link record, facts), then the page's one section with its send
  const frame = usePageFrame(AnmeldungVeranstaltungSlug, HEAD);
  const { base, record } = frame;
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[AnmeldungVeranstaltungSlug], linkedId: base.linkedId, draftKey: AnmeldungVeranstaltungSlug, steps: STEPS, review: REVIEW });
  const { facts, fact } = usePageFacts(record, FACTS);
  const lists = usePageLists(base.port, base.linkedId, LISTS_READ);
  const state: AnmeldungVeranstaltungState = frameState(base, frame.head)
    ?? (entry.status === 'loading' ? 'loading'
      : entry.status === 'error' ? 'unavailable'
        : entry.status === 'done' ? 'sent'
          : entry.status === 'empty' ? 'empty' : 'open');
  return {
    state,
    heading: frameHeading(base, record, 'titel'),
    lead: base.description,
    facts,
    fact,
    record,
    entry,
    lists,
    retry: () => { frame.reloadHead(); entry.reload(); },
    base,
  };
}
