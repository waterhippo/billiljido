/** 긴 인용은 줄여서 보여 준다 */
export const cut = (s: string) => (s.length > 130 ? `${s.slice(0, 130)}…` : s);
