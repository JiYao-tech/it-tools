import type { OGSchemaType } from '../OGSchemaType.type';

export const profile: OGSchemaType = {
  name: 'tools.og-meta-generator.typeOptions.profile',
  elements: [
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.firstName',
      placeholder: 'tools.og-meta-generator.placeholders.firstName',
      key: 'profile:first_name',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.lastName',
      placeholder: 'tools.og-meta-generator.placeholders.lastName',
      key: 'profile:last_name',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.username', placeholder: 'tools.og-meta-generator.placeholders.username', key: 'profile:username' },
    { type: 'input', label: 'tools.og-meta-generator.labels.gender', placeholder: 'tools.og-meta-generator.placeholders.gender', key: 'profile:gender' },
  ],
};
