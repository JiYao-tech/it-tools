import type { OGSchemaType } from '../OGSchemaType.type';

export const article: OGSchemaType = {
  name: 'tools.og-meta-generator.typeOptions.article',
  elements: [
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.publishingDate',
      key: 'article:published_time',
      placeholder: 'tools.og-meta-generator.placeholders.publishingDate',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.modificationDate',
      key: 'article:modified_time',
      placeholder: 'tools.og-meta-generator.placeholders.modificationDate',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.expirationDate',
      key: 'article:expiration_time',
      placeholder: 'tools.og-meta-generator.placeholders.expirationDate',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.author', key: 'article:author', placeholder: 'tools.og-meta-generator.placeholders.author' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.section',
      key: 'article:section',
      placeholder: 'tools.og-meta-generator.placeholders.section',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.tag', key: 'article:tag', placeholder: 'tools.og-meta-generator.placeholders.tag' },
  ],
};
