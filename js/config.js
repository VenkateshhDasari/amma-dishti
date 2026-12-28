// Defaults for YOUR copy of the site. Everyone who opens it starts from these,
// and can still change everything on the Customise screen (#/custom).
// Allowed values are listed in custom.js; anything invalid is ignored.

export const SITE = {
  person: 'amma', // amma | nanna | ammamma | nanamma | thatha | akka
  outfit: 'saree', // saree | kurta
  theme: 'peacock', // peacock | kumkum | pasupu | leaf | brinjal
  dress: '', // '' follows the theme, or a colour such as '#b3224a'
  blouse: '',
  skin: '#c98b62',
  hair: '#2a1f1a',
  rounds: 3, // 3 | 5 | 7 | 9 per movement
  hidden: [], // method ids to hide, e.g. ['chilli']
  order: [], // method ids in the order you want
  methods: {}, // changed or added methods (easiest to make on the Customise screen)
  lines: {}, // changed words, e.g. { welcome: 'రా బంగారం' }
  blessing: '', // message on the last screen
};
