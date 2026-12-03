import React, { useId } from 'react';
import type { TinaField } from 'tinacms';

export const visibilityBadges = {
  published: { label: 'Ready to publish', backgroundColor: '#e8f3ed', color: '#17513e' },
  draft: { label: 'Draft', backgroundColor: '#fff1d8', color: '#774215' },
};

export function VisibilityBadge({ published, pending = false }: { published: boolean; pending?: boolean }) {
  const { label, ...style } = visibilityBadges[published ? 'published' : 'draft'];
  return (
    <span className="inline-flex shrink-0 items-center rounded-full px-2 py-1 text-xs font-semibold" style={style}>
      {label}{pending ? ' · Unsaved' : ''}
    </span>
  );
}

const visibilityOptions = [
  { value: 'draft', label: 'Draft', note: 'Available in Tina while you edit.' },
  { value: 'published', label: visibilityBadges.published.label, note: 'Included in the next site build after you save and push. Check Netlify for deployment status.' },
] as const;

function PublishingStatus({ input, field }: {
  input: {
    name: string;
    value: boolean;
    onFocus(): void;
    onBlur(): void;
    onChange(value: boolean | React.ChangeEvent<boolean>): void;
  };
  field: Pick<TinaField, 'label'>;
}) {
  const id = useId();
  const value = input.value === false ? 'published' : 'draft';

  return (
    <fieldset className="mb-5 w-full min-w-0 whitespace-normal px-2">
      <legend className="mb-2 block text-sm font-semibold">{field.label}</legend>
      <div className="grid gap-2">
        {visibilityOptions.map(({ value: option, label, note }) => (
          <label key={option} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm"
            style={value === option ? { borderColor: '#6884a8', backgroundColor: '#f1f6fc' } : { borderColor: '#d8dce5' }}>
            <input className="mt-1" type="radio" name={input.name} value={option} checked={value === option}
              aria-describedby={id + '-' + option}
              onFocus={() => input.onFocus()} onBlur={() => input.onBlur()}
              onChange={() => input.onChange(option === 'draft')} />
            <span className="min-w-0">
              <strong>{label}</strong>
              <small id={id + '-' + option} className="block text-xs text-gray-600">{note}</small>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const publishingStatusField: TinaField = {
  type: 'boolean',
  name: 'draft',
  label: 'Content visibility',
  ui: { component: PublishingStatus },
};
