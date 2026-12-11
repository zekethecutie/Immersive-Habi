/**
 * Attribution for every third-party 3D model this site actually loads.
 *
 * Most arrive under CC-BY-4.0, which asks for a copy-pasted credit line; the
 * notice for each model is reproduced here verbatim so the footer can honour
 * the licence without shouting about it.
 *
 * Keep this file in step with the code: if a model stops being loaded, move it
 * to UNUSED below rather than leaving a credit for something nobody sees.
 */

export type Credit = {
  id: string
  title: string
  author: string
  authorUrl: string
  sourceUrl: string
  license: string
  licenseUrl: string
  attribution: string
  /** Where the model appears, so a credit can say what it is for. */
  used: string
}

export const CREDITS: Credit[] = [
  {
    id: 'gridlock',
    title: 'Grid Lock',
    author: 'Tycho Magnetic Anomaly',
    authorUrl: 'https://sketchfab.com/Tycho_Magnetic_Anomaly',
    sourceUrl: 'https://sketchfab.com/3d-models/grid-lock-d0c68c45dc454384ad42493d39842b25',
    license: 'CC-BY-4.0',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    attribution:
      'This work is based on "Grid Lock" (https://sketchfab.com/3d-models/grid-lock-d0c68c45dc454384ad42493d39842b25) by Tycho Magnetic Anomaly (https://sketchfab.com/Tycho_Magnetic_Anomaly) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    used: 'the intro',
  },
  {
    id: 'moon',
    title: 'Moon',
    author: 'Nestaeric',
    authorUrl: 'https://sketchfab.com/Nestaeric',
    sourceUrl: 'https://sketchfab.com/3d-models/moon-e6d36bb905ed42049a234e7be571d8a3',
    license: 'CC-BY-4.0',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    attribution:
      'This work is based on "Moon" (https://sketchfab.com/3d-models/moon-e6d36bb905ed42049a234e7be571d8a3) by Nestaeric (https://sketchfab.com/Nestaeric) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    used: 'the dive, the moon stage',
  },
  {
    id: 'saturn',
    title: 'Saturn',
    author: 'Nestaeric',
    authorUrl: 'https://sketchfab.com/Nestaeric',
    sourceUrl: 'https://sketchfab.com/3d-models/saturn-c09a1970148c43ad99db134a9d6d00b5',
    license: 'CC-BY-4.0',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    attribution:
      'This work is based on "Saturn" (https://sketchfab.com/3d-models/saturn-c09a1970148c43ad99db134a9d6d00b5) by Nestaeric (https://sketchfab.com/Nestaeric) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    used: 'the dive, the gas giant',
  },
  {
    id: 'onigiri',
    title: 'Onigiri',
    author: 'NestaEric',
    authorUrl: 'https://sketchfab.com/Nestaeric',
    sourceUrl: 'https://sketchfab.com/3d-models/onigiri-6b52802c8b174df2a09f1775a7c69f89',
    license: 'CC-BY-4.0',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    attribution:
      'This work is based on "Onigiri" (https://sketchfab.com/3d-models/onigiri-6b52802c8b174df2a09f1775a7c69f89) by NestaEric (https://sketchfab.com/Nestaeric) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    used: 'the dive, an object you fall past',
  },
]

/**
 * Models handed over without their Sketchfab export paperwork. They are loaded
 * by the site and named here as pending so the omission is on the record
 * rather than hidden.
 */
export const CREDITS_PENDING = [
  { id: 'bloody_bunny', used: 'the dive, the companion' },
  { id: 'sneakers', used: 'the wardrobe, runner 01' },
  { id: 'groove_bags', used: 'the wardrobe, the tote and the mini' },
]

/**
 * Downloaded and still sitting in public/models, but no longer loaded by any
 * component. The black hole, the spirals and the hallway are all drawn with
 * shaders now, so these are kept only as source records in case they return.
 * Deleting them from public/ is safe and saves about 5 MB from every build.
 */
export const UNUSED = [
  {
    id: 'blackhole2',
    file: 'blackhole2.glb',
    sourceUrl: 'https://sketchfab.com/3d-models/black-hole-e410da98b1e5445eae2acafaaa53587d',
    author: 'NestaEric',
    authorUrl: 'https://sketchfab.com/Nestaeric',
    license: 'CC-BY-4.0',
  },
  {
    id: 'spirals',
    file: 'spirals.glb',
    sourceUrl: 'https://sketchfab.com/3d-models/dimensional-spirals-4493060a89be41c9af86191e78578fc3',
    author: 'Tycho Magnetic Anomaly',
    authorUrl: 'https://sketchfab.com/Tycho_Magnetic_Anomaly',
    license: 'CC-BY-4.0',
  },
  {
    id: 'errie',
    file: 'errie.glb',
    sourceUrl: 'https://sketchfab.com/3d-models/errie-dimension-baked-b01fb0729b004bdd8da7b28d942aac1e',
    author: 'abhayexe',
    authorUrl: 'https://sketchfab.com/abhayexe',
    license: 'Sketchfab Standard',
  },
  {
    id: 'backrooms',
    file: 'backrooms.glb',
    sourceUrl: 'https://sketchfab.com/3d-models/backrooms-vr-1a5c397f0a43408fa38b09ea5c041149',
    author: 'VTX',
    authorUrl: 'https://sketchfab.com/VTX_car',
    license: 'CC-BY-4.0',
  },
  {
    id: 'blackhole',
    file: 'blackhole.glb',
    sourceUrl: '',
    author: '',
    authorUrl: '',
    license: 'unknown, source not recorded',
  },
]
