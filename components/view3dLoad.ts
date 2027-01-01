import { setView3DLoader } from '../utils/view3d';

const parts = (wait: number): ReturnType<typeof both> => both().catch((e) => { if (wait > 60000) throw e; return new Promise<void>((r) => { setTimeout(r, wait); }).then(() => parts(wait * 2)); });
const both = () => Promise.all([import('../game/drawn3d/index'), import('../game/drawn3d/walk')]);

setView3DLoader(() => parts(2000));
