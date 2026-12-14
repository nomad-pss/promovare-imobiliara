import type { StyleId } from '../types';
import { cinema } from './cinema';
import type { StyleDef } from './common';
import { space } from './space';
import { xmas } from './xmas';

export type { StyleDef } from './common';

export const STYLES: Record<StyleId, StyleDef> = { cinema, space, xmas };
