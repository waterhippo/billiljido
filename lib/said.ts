import type { Lead } from './genrank';
/** 무엇을 셌는지 한 문장으로 */
export const saidText = (l: Pick<Lead, 'answers' | 'said' | 'say' | 'scope'>) => `${l.scope ?? ''}AI 답 ${l.answers}개 ${l.said === l.answers ? '모두' : `중 ${l.said}개가`} ${l.say}`;
