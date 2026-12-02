import React, { useCallback, useSyncExternalStore } from 'react';
import type { Form, TinaField } from 'tinacms';
import { contentPath, templatePreviewPath, type ArticleCollection } from '../src/lib/editor-pages';
import { copyText } from '../src/lib/rich-copy';
import { makeSitePageSlug } from '../src/lib/site-page-slug';
import { getSiteName, siteSettings } from '../src/lib/site-settings';
import { EditorSettingsFields, getEditorSettingsFields } from './page-groups';
import { pageSeoField } from './seo';

function SearchListingPreview({ tinaForm, collection }: { tinaForm: Form; collection: ArticleCollection }) {
  const subscribe = useCallback((refresh: () => void) => tinaForm.subscribe(refresh, { values: true }), [tinaForm]);
  const values = useSyncExternalStore(subscribe, () => tinaForm.values);
  const title = typeof values?.title === 'string' ? values.title.trim() : '';
  const customTitle = typeof values?.seo?.title === 'string' ? values.seo.title.trim() : '';
  const customDescription = typeof values?.seo?.description === 'string' ? values.seo.description.trim() : '';
  const siteName = getSiteName(siteSettings);
  const isBlog = collection === 'blog';
  const basePath = isBlog ? '/blog/' : '/work/';
  const displayTitle = customTitle || (title ? title + ' | ' + siteName : isBlog ? 'Blog post title' : 'Case study title');
  const description = customDescription || copyText(values?.summary) || siteSettings.seo?.description;
  const document = tinaForm.crudType === 'create' ? undefined : contentPath(String(tinaForm.id));
  const sourcePath = document && templatePreviewPath(document);
  const filename = typeof values?.filename === 'string' ? values.filename.trim() || title : title;
  const slug = makeSitePageSlug(filename);
  const folder = tinaForm.crudType === 'create' ? window.location.hash.match(/^#\/collections\/new\/project\/~\/(.+?)(?:[?#]|$)/)?.[1] : undefined;
  const path = sourcePath?.startsWith('/_cms' + basePath) ? sourcePath.slice('/_cms'.length) + '/'
    : basePath + (folder ? folder.replace(/\/$/, '') + '/' : '') + (slug || (isBlog ? 'post-title' : 'case-study-title')) + '/';

  return (
    <div className="mb-4 min-w-0 w-full whitespace-normal break-words rounded-md border border-gray-200 bg-gray-50 p-3 text-sm">
      <p className="font-semibold text-gray-700">Search result preview</p>
      <p className="mt-2 text-xs text-gray-600">{siteName} · {path}</p>
      <p className="mt-1 font-semibold text-blue-800">{displayTitle}</p>
      {description && <p className="mt-1 text-gray-700">{description}</p>}
      <p className="mt-2 text-xs text-gray-600">The {isBlog ? 'post' : 'case study'} filename sets the URL path.</p>
    </div>
  );
}

type SearchListingFieldProps = { tinaForm?: Form; field: Pick<TinaField, 'name' | 'label'> };

function SearchEngineListing({ tinaForm, field, collection }: SearchListingFieldProps & { collection: ArticleCollection }) {
  if (!tinaForm) return null;
  const fields = getEditorSettingsFields(tinaForm, field.name).filter(({ name }) => name.startsWith(field.name + '.'));

  return (
    <details className="mb-5 min-w-0 w-full whitespace-normal rounded-md border border-gray-200 bg-white">
      <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">{field.label}</summary>
      <div className="min-w-0 border-t border-gray-200 p-3">
        <SearchListingPreview tinaForm={tinaForm} collection={collection} />
        <EditorSettingsFields form={tinaForm} fields={fields} />
      </div>
    </details>
  );
}

export function articleSeoField(collection: ArticleCollection): TinaField {
  return {
    ...pageSeoField,
    label: 'Search engine listing',
    ui: { component: (props: SearchListingFieldProps) => <SearchEngineListing {...props} collection={collection} /> },
  };
}
