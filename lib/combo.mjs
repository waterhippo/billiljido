/** 준비물을 어디서 몇 개나 빌릴 수 있는지, 돈은 얼마나 다른지. 모르는 요금은 0원으로 보지 않는다. */

/** 물건을 하나씩 한 번 빌릴 때의 합. year: 연회비, unknown: 요금을 모르는 물건 */
export function sumFees(stocks) {
  const out = { low: 0, high: 0, known: [], unknown: [], year: [] };
  for (const { key, fee, place } of stocks) {
    if (fee?.per) { out.low += fee.per[0]; out.high += fee.per[1]; out.known.push(key); }
    else if (fee?.year != null) out.year.push({ key, place, fee: fee.year });
    else out.unknown.push(key);
  }
  return out;
}

/**
 * 한 곳에서 해결하는 물건이 많은 순. 같으면 먼저 찾기로 한 제품, 이름이 가까운 정도, 요금을 아는지, 요금 순.
 * 두 곳은 한 곳보다 더 많이 해결할 때만 낸다. 물건 하나는 한 곳에만 맡긴다.
 * @param {any[]} places @param {string[]} keys
 * @param {(place: any, key: string) => number} near 이름이 가까운 정도. 클수록 가깝다
 */
export function combosFor(places, keys, near = () => 0) {
  const worth = (p, k) => { const f = p.items[k].fee; return [near(p, k), f?.per ? 2 : f ? 1 : 0, -(f?.per?.[1] ?? 0)]; };
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i]; return 0; };
  const make = (group) => {
    const assign = {};
    for (const k of keys) {
      const [first] = group.filter((p) => p.items[k]).sort((a, b) => cmp(worth(a, k), worth(b, k)));
      if (first) assign[k] = first.id;
    }
    const solved = keys.filter((k) => assign[k]);
    const fees = sumFees(solved.map((k) => ({ key: k, place: assign[k], fee: group.find((p) => p.id === assign[k]).items[k].fee })));
    const closest = solved.reduce((s, k) => s + near(group.find((p) => p.id === assign[k]), k), 0);
    return { id: group.map((p) => p.id).join('+'), places: group, assign, solved, missing: keys.filter((k) => !assign[k]), fees, order: [solved.length, closest, fees.known.length, -fees.high, group.filter((p) => p.phone).length] };
  };
  const sort = (list) => list.sort((a, b) => cmp(a.order, b.order));
  const singles = sort(places.filter((p) => keys.some((k) => p.items[k])).map((p) => make([p])));
  const most = singles[0]?.solved.length ?? 0;
  if (!most || most === keys.length) return { singles, pairs: [] };
  const pairs = [];
  for (let i = 0; i < singles.length; i++) for (let j = i + 1; j < singles.length; j++) {
    if (singles[i].solved.length + singles[j].solved.length <= most) continue;
    const c = make([singles[i].places[0], singles[j].places[0]]);
    if (c.solved.length > most) pairs.push(c);
  }
  return { singles, pairs: sort(pairs).slice(0, 3) };
}

/**
 * 빌리기로 한 물건 가운데 사는 가격과 한 번 요금을 모두 아는 것만 견준다.
 * @param {{ key: string, price: number | null, fee: any }[]} list
 */
export function difference(list) {
  const both = list.filter((x) => x.price != null && x.fee?.per);
  const left = list.filter((x) => !both.includes(x)).map((x) => ({ key: x.key, why: x.price == null ? 'price' : x.fee ? 'year' : 'fee' }));
  if (!both.length) return { keys: [], left, buy: 0, rent: [0, 0], range: null };
  const buy = both.reduce((s, x) => s + x.price, 0), rent = [0, 1].map((i) => both.reduce((s, x) => s + x.fee.per[i], 0));
  return { keys: both.map((x) => x.key), left, buy, rent, range: [buy - rent[1], buy - rent[0]] };
}
