/** 답에 나온 이름과 대여 목록에 적힌 이름을 한 줄로 잇는다 */
export const Matching = ({ rows, place }: { rows: { name: string; answers: number; model: string }[]; place: string }) => (
  <table className="matching">
    <thead><tr><th scope="col">AI 답에 나온 이름</th><th scope="col">{place} 보유 목록</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.name}><th scope="row">{r.name} <small>답 {r.answers}개</small></th><td>{r.model}</td></tr>)}</tbody>
  </table>
);
