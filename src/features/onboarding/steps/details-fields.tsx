import { CalendarDays } from "lucide-react";
import { TextField } from "@/components/forms/text-field";
import { addYears } from "@/lib/dates";
import { HelpText } from "../components/help-text";
import { SelectField } from "../components/select-field";
import { TextareaField } from "../components/textarea-field";
import {
  DESCRIPTION_MAX,
  FIELD_IDS,
  LOCATION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  TIMEZONES,
  WEDDING_DATE_MAX_YEARS,
} from "../constants";
import { DETAILS } from "../copy";
import { effectiveTitle, suggestTitle, type DetailsErrors } from "../format";
import shared from "../onboarding.module.css";
import type { WeddingDetails } from "../types";
import styles from "./details-fields.module.css";

type DetailsFieldsProps = {
  details: WeddingDetails;
  errors: DetailsErrors;
  today: string;
  busy: boolean;
  onChange: (patch: Partial<WeddingDetails>) => void;
};

/** Step 1's fields: names, title, date, time zone, location, description. */
export function DetailsFields({
  details,
  errors,
  today,
  busy,
  onChange,
}: DetailsFieldsProps) {
  const suggestion = suggestTitle(details.partnerOne, details.partnerTwo);
  const canUseSuggestion =
    details.titleEdited && Boolean(suggestion) && details.title !== suggestion;
  const optional = <span className={shared.optional}>{DETAILS.optional}</span>;
  const name = {
    autoComplete: "off",
    autoCapitalize: "words",
    maxLength: NAME_MAX_LENGTH,
    readOnly: busy,
  };

  return (
    <>
      <div className={shared.row}>
        <TextField
          size="roomy"
          id={FIELD_IDS.partnerOne}
          label={DETAILS.partnerOne}
          placeholder={DETAILS.partnerOnePlaceholder}
          value={details.partnerOne}
          error={errors.partnerOne}
          onChange={(event) => onChange({ partnerOne: event.target.value })}
          {...name}
        />
        <TextField
          size="roomy"
          id={FIELD_IDS.partnerTwo}
          label={DETAILS.partnerTwo}
          placeholder={DETAILS.partnerTwoPlaceholder}
          value={details.partnerTwo}
          error={errors.partnerTwo}
          onChange={(event) => onChange({ partnerTwo: event.target.value })}
          {...name}
        />
      </div>
      <TextField
        size="roomy"
        id={FIELD_IDS.title}
        label={DETAILS.title}
        placeholder={DETAILS.titlePlaceholder}
        value={effectiveTitle(details)}
        error={errors.title}
        maxLength={TITLE_MAX_LENGTH}
        autoComplete="off"
        readOnly={busy}
        hintId={FIELD_IDS.titleHelp}
        onChange={(event) =>
          onChange({ title: event.target.value, titleEdited: true })
        }
        labelAction={
          canUseSuggestion && (
            <button
              type="button"
              className={styles.miniLink}
              onClick={() => onChange({ title: "", titleEdited: false })}
            >
              {DETAILS.useSuggestion}
            </button>
          )
        }
      >
        <HelpText id={FIELD_IDS.titleHelp}>
          {details.titleEdited
            ? DETAILS.titleHelpEdited
            : DETAILS.titleHelpSuggested}
        </HelpText>
      </TextField>
      <div className={shared.row}>
        <TextField
          size="roomy"
          id={FIELD_IDS.weddingDate}
          label={DETAILS.weddingDate}
          icon={CalendarDays}
          type="date"
          min={today}
          max={addYears(today, WEDDING_DATE_MAX_YEARS)}
          value={details.weddingDate}
          error={errors.weddingDate}
          readOnly={busy}
          hintId={errors.weddingDate ? undefined : FIELD_IDS.weddingDateHelp}
          onChange={(event) => onChange({ weddingDate: event.target.value })}
        >
          {!errors.weddingDate && (
            <HelpText id={FIELD_IDS.weddingDateHelp}>
              {DETAILS.weddingDateHelp}
            </HelpText>
          )}
        </TextField>
        <SelectField
          id={FIELD_IDS.timezone}
          label={DETAILS.timezone}
          options={TIMEZONES}
          value={details.timezone}
          disabled={busy}
          onChange={(event) => onChange({ timezone: event.target.value })}
        />
      </div>
      <TextField
        size="roomy"
        id={FIELD_IDS.location}
        label={DETAILS.location}
        labelAction={optional}
        placeholder={DETAILS.locationPlaceholder}
        autoComplete="address-level2"
        value={details.location}
        error={errors.location}
        maxLength={LOCATION_MAX_LENGTH}
        readOnly={busy}
        onChange={(event) => onChange({ location: event.target.value })}
      />
      <TextareaField
        id={FIELD_IDS.description}
        countId={FIELD_IDS.descriptionCount}
        label={DETAILS.description}
        labelAction={optional}
        placeholder={DETAILS.descriptionPlaceholder}
        maxLength={DESCRIPTION_MAX}
        value={details.description}
        readOnly={busy}
        onChange={(event) =>
          onChange({
            description: event.target.value.slice(0, DESCRIPTION_MAX),
          })
        }
      />
    </>
  );
}
