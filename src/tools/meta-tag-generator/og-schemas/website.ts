import type { OGSchemaType } from '../OGSchemaType.type';

export const website: OGSchemaType = {
  name: 'tools.og-meta-generator.sectionNames.generalInformation',
  elements: [
    {
      type: 'select',
      label: 'tools.og-meta-generator.labels.pageType',
      placeholder: 'tools.og-meta-generator.placeholders.selectType',
      key: 'type',
      options: [
        { label: 'tools.og-meta-generator.typeOptions.website', value: 'website' },
        { label: 'tools.og-meta-generator.typeOptions.article', value: 'article' },
        { label: 'tools.og-meta-generator.typeOptions.book', value: 'book' },
        { label: 'tools.og-meta-generator.typeOptions.profile', value: 'profile' },
        {
          type: 'group',
          label: 'tools.og-meta-generator.typeOptions.music',
          key: 'Music',
          children: [
            { label: 'tools.og-meta-generator.typeOptions.song', value: 'music.song' },
            { label: 'tools.og-meta-generator.typeOptions.musicAlbum', value: 'music.album' },
            { label: 'tools.og-meta-generator.typeOptions.playlist', value: 'music.playlist' },
            { label: 'tools.og-meta-generator.typeOptions.radioStation', value: 'music.radio_station' },
          ],
        },
        {
          type: 'group',
          label: 'tools.og-meta-generator.typeOptions.video',
          key: 'Video',
          children: [
            { label: 'tools.og-meta-generator.typeOptions.movie', value: 'video.movie' },
            { label: 'tools.og-meta-generator.typeOptions.episode', value: 'video.episode' },
            { label: 'tools.og-meta-generator.typeOptions.tvShow', value: 'video.tv_show' },
            { label: 'tools.og-meta-generator.typeOptions.otherVideo', value: 'video.other' },
          ],
        },
      ],
    },
    { type: 'input', label: 'tools.og-meta-generator.labels.title', placeholder: 'tools.og-meta-generator.placeholders.enterTitle', key: 'title' },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.description',
      placeholder: 'tools.og-meta-generator.placeholders.enterDescription',
      key: 'description',
    },
    {
      type: 'input',
      label: 'tools.og-meta-generator.labels.pageUrl',
      placeholder: 'tools.og-meta-generator.placeholders.enterUrl',
      key: 'url',
    },
  ],
};
