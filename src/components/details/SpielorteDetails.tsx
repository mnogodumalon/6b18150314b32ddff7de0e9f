import type { Spielorte, Veranstaltungen, Programmpunkte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MapRouteLinks } from '@/components/widgets/MapWidget';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface SpielorteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Spielorte;
  /** 1:N „Veranstaltungen" (hauptspielort): VOLLE Liste — der Block filtert auf diesen Record. */
  veranstaltungenList: Veranstaltungen[];
  /** Zeilen-Klick → overlay.push auf das Veranstaltungen-Detail (nie der Edit-Dialog). */
  onOpenVeranstaltungen: (record: Veranstaltungen) => void;
  /** Kontextuelles „+": öffnet den Veranstaltungen-Dialog mit diesem Record vorgesetzt. */
  onAddVeranstaltungen?: () => void;
  /** 1:N „Programmpunkte" (spielort): VOLLE Liste — der Block filtert auf diesen Record. */
  programmpunkteList: Programmpunkte[];
  /** Zeilen-Klick → overlay.push auf das Programmpunkte-Detail (nie der Edit-Dialog). */
  onOpenProgrammpunkte: (record: Programmpunkte) => void;
  /** Kontextuelles „+": öffnet den Programmpunkte-Dialog mit diesem Record vorgesetzt. */
  onAddProgrammpunkte?: () => void;
}

export function SpielorteDetails({
  record,
  veranstaltungenList,
  onOpenVeranstaltungen,
  onAddVeranstaltungen,
  programmpunkteList,
  onOpenProgrammpunkte,
  onAddProgrammpunkte,
}: SpielorteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('spielorte', 'ortsname')} value={record.fields.ortsname} format="text" />
        <RecordField label={fieldLabel('spielorte', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('spielorte', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('spielorte', 'postleitzahl')} value={record.fields.postleitzahl} format="text" />
        <RecordField label={fieldLabel('spielorte', 'stadt')} value={record.fields.stadt} format="text" />
        <RecordField label={fieldLabel('spielorte', 'standort')}>
          {record.fields.standort ? (
            <div className="space-y-1">
              <div>{record.fields.standort.info ?? `${record.fields.standort.lat}, ${record.fields.standort.long}`}</div>
              {/* Directions links — the map popup is hover-fleeting; the overlay
                  is the only mobile-reachable place for navigation. */}
              <MapRouteLinks lat={record.fields.standort.lat} long={record.fields.standort.long} />
            </div>
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('spielorte', 'barrierefreiheit')} value={record.fields.barrierefreiheit} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('veranstaltungen')}
        items={veranstaltungenList.filter(r => extractRecordId(r.fields.hauptspielort) === record.record_id)}
        map={r => ({ name: displayNameOf('veranstaltungen', r.fields as Record<string, unknown>) || appLabel('veranstaltungen'), meta: displayPart(r.fields.beginn) })}
        onOpen={onOpenVeranstaltungen}
        onAdd={onAddVeranstaltungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('programmpunkte')}
        items={programmpunkteList.filter(r => extractRecordId(r.fields.spielort) === record.record_id)}
        map={r => ({ name: displayNameOf('programmpunkte', r.fields as Record<string, unknown>) || appLabel('programmpunkte'), meta: displayPart(r.fields.zeitpunkt) })}
        onOpen={onOpenProgrammpunkte}
        onAdd={onAddProgrammpunkte}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.SPIELORTE} recordId={record.record_id} readOnly={!perms.canWrite('spielorte')} />
    </>
  );
}
