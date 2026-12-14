import type { StyleId } from '../types';
import { cinema } from './cinema';
import type { StyleDef } from './common';
import { blackfriday, halloween, love, newyear } from './holidays';
import { autumn, easter, spring, summer } from './seasons';
import { space } from './space';
import { xmas } from './xmas';

export type { StyleDef } from './common';

export const STYLES: Record<StyleId, StyleDef> = { cinema, space, xmas, halloween, newyear, love, spring, easter, summer, autumn, blackfriday };
