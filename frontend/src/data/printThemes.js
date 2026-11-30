// Product IDs keep the curated theme attached when a title or photo is edited.
export const printThemes = {
  Adults: [
    {
      id: 'travel', label: 'Travel & Trekking',
      products: [1003, 1004, 1005, 1007, 1008, 1009, 1010, 1012, 1013, 1014, 1015, 1016, 1017, 1019, 1020, 1021, 1022, 1023, 1029, 1030, 1032, 1034, 1035, 1036, 1039, 1058],
      keywords: /\b(travel|trek|vacation|road trip)\b|भटकंती|प्रवासी|ट्रेक/u,
    },
    {
      id: 'friendship', label: 'Friendship',
      products: [1000, 1001, 1037, 1038, 1040, 1041, 1042, 1044, 1045, 1047, 1048, 1049, 1050, 1052, 1053, 1056, 1059, 1060, 1061, 1062, 1065, 1066, 1067],
      keywords: /\b(friends?|friendship|besties|dosti|yaari)\b|मैत्री|दोस्ती|यारी/u,
    },
    {
      id: 'maharashtra', label: 'Maharashtra Pride',
      products: [1006, 1011, 1024, 1025, 1031],
      keywords: /\b(maharashtra|shivaji|sahyadri)\b|महाराष्ट्र|शिवाजी|सह्याद्री/u,
    },
    {
      id: 'food', label: 'Food & Chai',
      products: [1026, 1027, 1028, 1051, 1054],
      keywords: /\b(chai|tea|food|snacks)\b|चहा|खात्या|खाऊन/u,
    },
    {
      id: 'humour', label: 'Humour & Sayings',
      products: [1002, 1018, 1033, 1043, 1046, 1055, 1057, 1063, 1064],
      keywords: /\b(funny|humour|humor|quote)\b|खुळी|विनोद/u,
    },
  ],
  Kids: [
    {
      id: 'family', label: 'Family & Love',
      products: [1, 2, 7, 20],
      keywords: /\b(aaich|aai|babancha|papa|mama|family)\b|आईच|बाबांचा/u,
    },
    {
      id: 'food', label: 'Little Foodies',
      products: [6, 14],
      keywords: /\b(foodie|snacks|khaun|khatya)\b|खात्या|खाऊन/u,
    },
    {
      id: 'mischief', label: 'Little Mischief',
      products: [4, 11, 12, 15, 17, 23],
      keywords: /\b(khodkar|dambis|agau|mischief)\b|खोडकर|आगाऊ|दांबिस/u,
    },
    {
      id: 'attitude', label: 'Big Attitude',
      products: [5, 9, 10, 16, 18, 19, 24],
      keywords: /\b(bindhas|bedhadak|dhamaka|vaghoba|attitude)\b|बिनधास्त|धमाका|वाघोबा/u,
    },
    {
      id: 'everyday', label: 'School & Everyday',
      products: [3, 8, 13, 21, 22],
      keywords: /\b(school|homework|alexa|radubai|rusubai|gubgubit)\b|शाळा|रडूबाई|रुसूबाई/u,
    },
  ],
};

export function getPrintTheme(product) {
  const themes = printThemes[product.category];
  if (!themes) return undefined;
  if (themes.some(theme => theme.id === product.printTheme)) return product.printTheme;
  const curated = themes.find(theme => theme.products.includes(product.id));
  if (curated) return curated.id;

  const wording = [product.name, product.description].join(' ').normalize('NFKC').toLowerCase();
  return themes.find(theme => theme.keywords.test(wording))?.id;
}
