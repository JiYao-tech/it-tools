import type { OGSchemaType } from '../OGSchemaType.type';

export const book: OGSchemaType = {
  name: 'tools.og-meta-generator.typeOptions.book',
  elements: [
    { type: 'input', label: 'tools.og-meta-generator.labels.author', key: 'book:author', placeholder: 'tools.og-meta-generator.placeholders.bookAuthor' },
    { type: 'input', label: 'tools.og-meta-generator.labels.isbn', key: 'book:isbn', placeholder: 'tools.og-meta-generator.placeholders.isbn' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.releaseDate',
      key: 'book:release_date',
      placeholder: 'tools.og-meta-generator.placeholders.releaseDate',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.tag', key: 'book:tag', placeholder: 'tools.og-meta-generator.placeholders.bookTag' },
  ],
};
