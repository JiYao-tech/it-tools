import type { OGSchemaType } from '../OGSchemaType.type';

export const videoMovie: OGSchemaType = {
  name: 'tools.og-meta-generator.labels.movieDetails',
  elements: [
    {
      type: 'input-multiple',
      label: 'tools.og-meta-generator.labels.actor',
      key: 'video:actor',
      placeholder: 'tools.og-meta-generator.placeholders.actor',
    },
    // { type: 'input', label: 'Actor role', key: 'video:actor:role', placeholder: 'The role they played...' },
    {
      type: 'input-multiple',
      label: 'tools.og-meta-generator.labels.director',
      key: 'video:director',
      placeholder: 'tools.og-meta-generator.placeholders.director',
    },
    { type: 'input-multiple', label: 'tools.og-meta-generator.labels.writer', key: 'video:writer', placeholder: 'tools.og-meta-generator.placeholders.writer' },
    { type: 'input', label: 'tools.og-meta-generator.labels.duration', key: 'video:duration', placeholder: 'tools.og-meta-generator.placeholders.movieDuration' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.releaseDate',
      key: 'video:release_date',
      placeholder: 'tools.og-meta-generator.placeholders.movieReleaseDate',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.tag', key: 'video:tag', placeholder: 'tools.og-meta-generator.placeholders.movieTag' },
  ],
};
