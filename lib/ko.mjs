/** 받침이 있는지. 한글이 아니면 없다고 본다 */
export const closed = (s) => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
/** 낱말에 맞는 조사를 붙인다: josa('텐트', '을', '를') → 텐트를 */
export const josa = (s, yes, no) => s + (closed(s) ? yes : no);
