import type { OGSchemaType } from '../OGSchemaType.type';

export const musicSong: OGSchemaType = {
  name: 'tools.og-meta-generator.labels.songDetails',
  elements: [
    { type: 'input', label: 'tools.og-meta-generator.labels.duration', placeholder: 'tools.og-meta-generator.placeholders.songDuration', key: 'music:duration' },
    { type: 'input', label: 'tools.og-meta-generator.labels.album', placeholder: 'tools.og-meta-generator.placeholders.songAlbum', key: 'music:album' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.disc',
      placeholder: 'tools.og-meta-generator.placeholders.songDisc',
      key: 'music:album:disk',
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.track', placeholder: 'tools.og-meta-generator.placeholders.songTrack', key: 'music:album:track' },
    {
      type: 'input-multiple',
      label: 'tools.og-meta-generator.labels.musician',
      placeholder: 'tools.og-meta-generator.placeholders.songMusician',
      key: 'music:musician',
    },
  ],
};
