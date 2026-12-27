import type { AiItem } from '@/lib/ai';
import { weekText, type Item } from '@/lib/data';
import { categoryUrl, entityUrl, questionUrl } from '@/lib/links';

export function Evidence({ item, data, week }: { item: Item; data: AiItem; week: string }) {
  if (!data.answers) return <section className="proof"><h2>AI는 뭐라고 했을까요</h2><p>이번 측정에는 {item.name} 추천을 물은 답이 없습니다.</p></section>;
  return (
    <section className="proof">
      <h2>{item.name} 추천을 물으면, AI 답 {data.answers}개 중 {data.mentions.length ? `${data.mentions.length}개만 빌리는 방법을 말했습니다` : '빌리라는 답은 없었습니다'}</h2>
      <p className="muted">{weekText(week)}, 출처: <a href={categoryUrl(item.category)}>GenRank.com</a></p>
      {data.mentions.map((m, i) => (
        <figure key={i} className="quote"><blockquote>{m.quote}</blockquote>
          <figcaption>{m.model}의 답. <a href={questionUrl(m.slug)}>GenRank에서 원문 보기</a></figcaption></figure>
      ))}
      <div className="proof-cols">
        <div><h3>AI에게 물은 말</h3>
          <ul className="lines">{data.questions.map((q) => <li key={q.slug}><a href={questionUrl(q.slug)}>{q.text}</a> <span className="muted">답 {q.answers}개</span></li>)}</ul></div>
        <div><h3>대신 사라고 많이 말한 이름</h3>
          <ul className="lines">{data.named.map((n) => <li key={n.slug}><a href={entityUrl(n.slug)}>{n.name}</a> <span className="muted">{data.answers}개 답 중 {n.answers}개</span></li>)}</ul></div>
        {data.same.length > 0 && <div><h3>AI가 말한 이름인데, 빌릴 수도 있습니다</h3>
          <ul className="lines">{data.same.map((s) => <li key={s.slug}><a href={entityUrl(s.slug)}>{s.name}</a> <span className="muted">{s.where}, 목록 이름 “{s.model}”</span></li>)}</ul></div>}
      </div>
    </section>
  );
}
