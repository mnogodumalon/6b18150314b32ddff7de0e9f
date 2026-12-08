// Generated from the plan — the page „anmeldung-veranstaltung“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { DesignedDisplay } from '@/components/public/DesignedDisplay';
import { PAGE_BLOCKS } from '@/config/designs';
import { useAnmeldungVeranstaltungPage } from '@/lib/journey/pages/AnmeldungVeranstaltung';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry, display: DesignedDisplay } as unknown as BlockDrawers;

export default function AnmeldungVeranstaltung() {
  return <DesignedPage slug="anmeldung-veranstaltung" blocks={PAGE_BLOCKS['anmeldung-veranstaltung']} page={useAnmeldungVeranstaltungPage()} draw={DRAW} />;
}
