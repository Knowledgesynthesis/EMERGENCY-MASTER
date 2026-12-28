import type { SelfTest } from './types';
import { TESTS as tr } from './tr';
import { TESTS as rs } from './rs';
import { TESTS as cp } from './cp';
import { TESTS as sb } from './sb';
import { TESTS as rh } from './rh';
import { TESTS as hd } from './hd';
import { TESTS as nw } from './nw';
import { TESTS as ab } from './ab';
import { TESTS as gu } from './gu';
import { TESTS as fv } from './fv';
import { TESTS as mt } from './mt';
import { TESTS as tm } from './tm';
import { TESTS as bo } from './bo';
import { TESTS as wd } from './wd';
import { TESTS as px } from './px';
import { TESTS as ev } from './ev';
import { TESTS as ey } from './ey';
import { TESTS as en } from './en';
import { TESTS as pd } from './pd';
import { TESTS as cr } from './cr';

export type { SelfTest };
/** Hand-worked numbers every formula must reproduce; run by scripts/check-content.ts before each build. */
export const SELF_TESTS: SelfTest[] = [...tr, ...rs, ...cp, ...sb, ...rh, ...hd, ...nw, ...ab, ...gu, ...fv, ...mt, ...tm, ...bo, ...wd, ...px, ...ev, ...ey, ...en, ...pd, ...cr];
