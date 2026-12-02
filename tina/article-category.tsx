import React, { useId, useState } from 'react';
import { FieldDescription, Input, type FieldRenderProps, type Form, type TinaField } from 'tinacms';
import { allArticleCategories, articleCategoryKey, articleCategoryOptions, cleanArticleCategory, isArticleCategoryRemoved,
  uncategorizedArticle } from '../src/lib/article-categories';
import type { ArticleCollection } from '../src/lib/editor-pages';
import { navigateEditorPage, useEditorArticleCategories } from './editor-pages';

type CategoryFieldProps = {
  field: Pick<TinaField, 'label' | 'description'>;
  tinaForm?: Form;
  input: Pick<FieldRenderProps<string>['input'], 'name' | 'onChange'> & {
    value?: string | null;
    onFocus(): void;
    onBlur(): void;
  };
};

function ArticleCategoryPicker({ field, input, tinaForm, collection, filter }: CategoryFieldProps & { collection: ArticleCollection; filter: boolean }) {
  const data = useEditorArticleCategories();
  const id = useId();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const removed = data?.removed?.[collection];
  const savedCategoryRemoved = isArticleCategoryRemoved(input.value, removed);
  const values = data?.categories[collection] ?? [];
  const categories = articleCategoryOptions([...values, input.value], collection)
    .filter((option) => !isArticleCategoryRemoved(option.value, removed));
  const options = filter ? [{ value: allArticleCategories, label: 'All categories' }, ...categories] : categories;
  const selectedKey = articleCategoryKey(input.value || (filter ? allArticleCategories : uncategorizedArticle));
  const value = options.find((option) => articleCategoryKey(option.value) === selectedKey)?.value ?? options[0].value;

  function closeAdd() {
    setAdding(false);
    setName('');
    setError('');
  }

  function addCategory() {
    const category = cleanArticleCategory(name);
    const key = articleCategoryKey(category);
    if (!category || key === allArticleCategories || key === 'all categories') {
      setError(category ? 'Choose a name other than All or All categories.' : 'Enter a category name.');
      return;
    }
    if (isArticleCategoryRemoved(category, removed)) {
      setError('Restore this category in Manage categories to use it again.');
      return;
    }
    const existing = categories.find((option) => articleCategoryKey(option.value) === key);
    input.onChange(existing?.value ?? category);
    closeAdd();
  }

  return (
    <div className="dalayon-setting-row dalayon-setting-row--stacked mb-4 grid w-full gap-2 px-2">
      <div>
        <label htmlFor={id} className="block text-sm font-semibold">{field.label}</label>
        <div id={id + '-help'}><FieldDescription className="dalayon-setting-help">{field.description}</FieldDescription></div>
      </div>
      <div className="grid min-w-0 gap-2">
        <select id={id} name={input.name} value={value} aria-describedby={id + '-help'}
          className="w-full min-w-0 rounded border border-gray-200 bg-white px-3 py-2 text-sm"
          onChange={(event) => input.onChange(event.currentTarget.value)} onFocus={() => input.onFocus()} onBlur={() => input.onBlur()}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        {savedCategoryRemoved && (
          <p className="text-sm text-gray-700">
            {filter ? 'The saved category was removed. This section now shows all categories.' : 'The saved category was removed. This entry is treated as uncategorized.'}
            {!filter && <button type="button" className="ml-2 font-semibold text-blue-600"
              onClick={() => input.onChange(uncategorizedArticle)}>Clear assignment</button>}
          </p>
        )}
        {!filter && (adding ? (
          <div className="grid gap-2">
            <label htmlFor={id + '-name'} className="text-sm font-semibold">New category name</label>
            <Input id={id + '-name'} type="text" value={name} autoFocus aria-invalid={Boolean(error)}
              aria-describedby={error ? id + '-error' : undefined}
              onChange={(event) => { setName(event.target.value); setError(''); }} onKeyDown={(event) => {
                if (event.key === 'Enter') { event.preventDefault(); addCategory(); }
                if (event.key === 'Escape') { event.preventDefault(); closeAdd(); }
              }} />
            {error && <p id={id + '-error'} role="alert" className="text-sm text-amber-800">{error}</p>}
            <div className="flex flex-wrap gap-3 text-sm">
              <button type="button" className="font-semibold text-blue-600" onClick={addCategory}>Use category</button>
              <button type="button" onClick={closeAdd}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-blue-600">
            <button type="button" onClick={() => setAdding(true)}>Add category</button>
            <button type="button" onClick={() => navigateEditorPage({ url: '/_cms/settings' }, tinaForm?.finalForm.getState().dirty === true)}>
              Manage categories
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

type CategoryRemovalProps = {
  field: Pick<TinaField, 'label'>;
  input: Pick<FieldRenderProps<string[]>['input'], 'onChange'> & { value?: unknown };
};

function ArticleCategoryRemoval({ field, input, collection }: CategoryRemovalProps & { collection: ArticleCollection }) {
  const data = useEditorArticleCategories();
  const removed = Array.isArray(input.value) ? input.value : [];
  const options = articleCategoryOptions([...(data?.categories[collection] ?? []), ...removed], collection)
    .filter(({ value }) => value !== uncategorizedArticle);
  return (
    <section className="mb-5 w-full min-w-0 whitespace-normal px-2">
      <h3 className="mb-2 text-sm font-semibold">{field.label}</h3>
      {options.length ? <ul className="grid gap-2" role="list">
        {options.map(({ value, label }) => {
          const isRemoved = isArticleCategoryRemoved(value, removed);
          const action = isRemoved ? 'Restore' : 'Remove';
          return (
            <li key={value} className="flex items-start justify-between gap-3 rounded-md border border-gray-200 p-2 text-sm">
              <span className="min-w-0 break-words">{label}{isRemoved && <small className="block text-gray-600">Removed</small>}</span>
              <button type="button" aria-label={action + ' ' + label} className="shrink-0 font-semibold text-blue-600"
                onClick={() => input.onChange(isRemoved
                  ? removed.filter((category) => articleCategoryKey(category) !== articleCategoryKey(value)) : [...removed, value])}>
                {action}
              </button>
            </li>
          );
        })}
      </ul> : <p className="text-sm text-gray-600">{data ? 'No categories yet.' : 'Loading categories…'}</p>}
    </section>
  );
}

function categoryRemovalField(collection: ArticleCollection, label: string): TinaField {
  return {
    type: 'string', name: collection, label, list: true,
    ui: { component: (props: CategoryRemovalProps) => <ArticleCategoryRemoval {...props} collection={collection} /> },
  };
}

export const articleCategoryManagementField: TinaField = {
  type: 'object', name: 'removedArticleCategories', label: 'Article categories',
  description: 'Remove or restore shared categories. Save to apply. Entries in removed categories become uncategorized, and sections using those categories show all published entries.',
  fields: [categoryRemovalField('blog', 'Blog categories'), categoryRemovalField('project', 'Case study categories')],
};

export function articleCategoryField(collection: ArticleCollection, filter = false): TinaField {
  const isBlog = collection === 'blog';
  const articleName = isBlog ? 'posts' : 'case studies';
  return {
    type: 'string',
    name: filter ? (isBlog ? 'blogCategoryFilter' : 'projectCategoryFilter') : 'category',
    label: isBlog ? 'Blog category' : 'Case study category',
    description: filter ? `Show published ${articleName} from all categories or one selected category.` : 'Choose a category or add your own.',
    ui: { component: (props: CategoryFieldProps) => <ArticleCategoryPicker {...props} collection={collection} filter={filter} /> },
  };
}
