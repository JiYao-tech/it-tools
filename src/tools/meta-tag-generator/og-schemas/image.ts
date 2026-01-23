import type { OGSchemaType } from '../OGSchemaType.type';

export const image: OGSchemaType = {
  name: 'tools.og-meta-generator.sectionNames.image',
  elements: [
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.imageUrl',
      placeholder: 'tools.og-meta-generator.placeholders.imageUrl',
      key: 'image',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.imageAlt',
      placeholder: 'tools.og-meta-generator.placeholders.imageAlt',
      key: 'image:alt',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.width',
      placeholder: 'tools.og-meta-generator.placeholders.width',
      key: 'image:width',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.height',
      placeholder: 'tools.og-meta-generator.placeholders.height',
      key: 'image:height',
    },
  ],
};
