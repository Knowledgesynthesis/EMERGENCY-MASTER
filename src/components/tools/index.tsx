import type { ReactElement } from 'react';
import { TOOLS_TR } from './Tr';
import { TOOLS_RS } from './Rs';
import { TOOLS_CP } from './Cp';
import { TOOLS_SB } from './Sb';
import { TOOLS_RH } from './Rh';
import { TOOLS_HD } from './Hd';
import { TOOLS_NW } from './Nw';
import { TOOLS_AB } from './Ab';
import { TOOLS_GU } from './Gu';
import { TOOLS_FV } from './Fv';
import { TOOLS_MT } from './Mt';
import { TOOLS_TM } from './Tm';
import { TOOLS_BO } from './Bo';
import { TOOLS_WD } from './Wd';
import { TOOLS_PX } from './Px';
import { TOOLS_EV } from './Ev';
import { TOOLS_EY } from './Ey';
import { TOOLS_EN } from './En';
import { TOOLS_PD } from './Pd';
import { TOOLS_CR } from './Cr';

/** Every interactive tool, by the key topics use. */
export const TOOLS: Record<string, () => ReactElement> = {
  ...TOOLS_TR, ...TOOLS_RS, ...TOOLS_CP, ...TOOLS_SB, ...TOOLS_RH, ...TOOLS_HD, ...TOOLS_NW, ...TOOLS_AB, ...TOOLS_GU, ...TOOLS_FV, ...TOOLS_MT, ...TOOLS_TM, ...TOOLS_BO, ...TOOLS_WD, ...TOOLS_PX, ...TOOLS_EV, ...TOOLS_EY, ...TOOLS_EN, ...TOOLS_PD, ...TOOLS_CR,
};
