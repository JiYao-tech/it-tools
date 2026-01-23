import type { OGSchemaType } from '../OGSchemaType.type';

export const musicAlbum: OGSchemaType = {
  name: 'tools.og-meta-generator.labels.albumDetails',
  elements: [
    { type: 'input', label: 'tools.og-meta-generator.labels.song', key: 'music:song', placeholder: 'tools.og-meta-generator.placeholders.albumSong' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.disc',
      key: 'music:song:disc',
      placeholder: 'tools.og-meta-generator.placeholders.albumDisc',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.track',
      key: 'music:song:track',
      placeholder: 'tools.og-meta-generator.placeholders.albumTrack',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.musician', key: 'music:musician', placeholder: 'tools.og-meta-generator.placeholders.albumMusician' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.releaseDate',
      key: 'music:release_date',
      placeholder: 'tools.og-meta-generator.placeholders.albumReleaseDate',
    },
  ],
};
