/**
 * "추천"을 정하는 규칙. 빌리면 아끼는 돈이 크고, 빌릴 수 있는 곳이 많은 물건이 먼저다.
 * 클릭이나 인구통계는 쓰지 않는다. 사는 값이나 요금을 모르면 아끼는 돈을 0으로 본다.
 * @param {{ key: string, price: number | null, low: number | null, places: number }[]} list
 * @returns {string[]}
 */
export function recommend(list) {
  const score = (x) => (x.price != null && x.low != null ? Math.max(0, x.price - x.low) : 0) * Math.log2(1 + x.places);
  return list.filter((x) => x.places > 0).sort((a, b) => score(b) - score(a) || b.places - a.places).map((x) => x.key);
}
/** 한 번 요금으로 몇 번을 넘기면 사는 편이 싼지. 무료이거나 값을 모르면 null */
export function breakEven(price, fee) {
  return price && fee?.per?.[1] > 0 ? Math.ceil(price / fee.per[1]) : null;
}
