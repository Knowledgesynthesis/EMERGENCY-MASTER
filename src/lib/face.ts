// A flat face chart made of plain shapes, 200 x 230. Each region is one or two paths.
export const FACE_NAME: Record<string, string> = {
  hairline: 'hairline', forehead: 'forehead', temple: 'temples', glabella: 'between the brows', upperlid: 'upper eyelids', lowerlid: 'lower eyelids', innereye: 'inner corners of the eyes', nosebridge: 'bridge of the nose', nosetip: 'tip and wings of the nose',
  cheek: 'cheeks', fold: 'folds beside the nose', upperlip: 'skin above the lip', vermilion: 'lips', vermilionborder: 'skin right beside the lips', chin: 'chin', jaw: 'jawline', ear: 'ears', preauricular: 'in front of the ears', submental: 'under the chin',
};
export const FACE_IDS = Object.keys(FACE_NAME);
const m = (d: string) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${200 - Number(x)},${y}`);
const both = (d: string) => [d, m(d)];
/** id to paths, drawn in this order */
export const FACE: [string, string[]][] = [
  ['ear', both('M34,92 C22,84 18,100 24,118 C28,132 36,136 40,128 Z')],
  ['submental', ['M66,204 C84,222 116,222 134,204 L132,222 C112,230 88,230 68,222 Z']],
  ['hairline', ['M40,72 C42,22 158,22 160,72 C148,44 52,44 40,72 Z']],
  ['forehead', ['M54,70 C58,42 142,42 146,70 C128,76 114,72 108,74 L92,74 C86,72 72,76 54,70 Z']],
  ['temple', both('M40,72 C44,58 50,50 56,48 C52,58 52,68 54,72 L52,92 L38,98 Z')],
  ['jaw', both('M42,140 C46,166 56,186 70,200 L80,190 C66,178 58,164 54,146 Z')],
  ['preauricular', both('M38,98 L52,94 L54,146 L42,140 Z')],
  ['cheek', both('M54,108 C62,116 78,116 86,110 L80,132 C74,142 68,154 68,168 C60,160 56,150 54,146 Z')],
  ['chin', ['M80,190 C74,180 74,172 82,168 C94,176 106,176 118,168 C126,172 126,180 120,190 C110,206 90,206 80,190 Z']],
  ['glabella', ['M92,74 L108,74 L106,88 L94,88 Z']],
  ['upperlid', both('M56,88 C62,78 80,78 88,90 C78,86 66,86 56,92 Z')],
  ['lowerlid', both('M56,96 C66,104 78,104 88,96 L86,108 C76,114 62,112 56,106 Z')],
  ['innereye', both('M88,88 L94,88 L93,100 L88,97 Z')],
  ['nosebridge', ['M94,88 L106,88 L108,118 L92,118 Z']],
  ['nosetip', ['M92,118 L108,118 C118,122 120,134 112,138 C104,142 96,142 88,138 C80,134 82,122 92,118 Z']],
  ['fold', both('M86,118 C80,124 78,132 84,138 C78,146 74,156 74,166 L68,168 C68,154 74,142 80,132 L82,114 Z')],
  ['upperlip', ['M84,140 C94,146 106,146 116,140 C120,146 124,152 125,158 C112,150 88,150 75,158 C76,152 80,146 84,140 Z']],
  ['vermilionborder', ['M75,158 C88,148 112,148 125,158 C116,172 84,172 75,158 Z']],
  ['vermilion', ['M80,158 C90,151 96,153 100,155 C104,153 110,151 120,158 C112,168 88,168 80,158 Z']],
];
/** Closed eyes and brows, for orientation only. */
export const FACE_LINES = ['M58,94 C66,99 78,99 86,94', 'M142,94 C134,99 122,99 114,94', 'M56,80 C64,73 78,73 88,79', 'M144,80 C136,73 122,73 112,79', 'M82,159 C92,161 108,161 118,159'];
