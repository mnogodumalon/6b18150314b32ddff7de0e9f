import type { Anmeldungen, Programmpunkte, Veranstaltungen } from './app';

export type EnrichedVeranstaltungen = Veranstaltungen & {
  hauptspielortName: string;
};

export type EnrichedProgrammpunkte = Programmpunkte & {
  veranstaltungName: string;
  spielortName: string;
};

export type EnrichedAnmeldungen = Anmeldungen & {
  veranstaltungName: string;
};
