// 이번 주 GenRank 수치를 data/app/genrank.json에 저장한다. 답변 원문 전체는 저장하지 않는다.
import fs from 'node:fs';
import { fetchWeek, latestWeek } from '../lib/genrank-core.mjs';
try { process.loadEnvFile('.env.local'); } catch {}
const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY가 없습니다. .env.local을 확인하세요.'); process.exit(1); }
const data = await fetchWeek(key, await latestWeek(key));
fs.writeFileSync('data/app/genrank.json', JSON.stringify(data, null, 1));
console.log(data.week, `답 ${data.answers}개, 대여 언급 ${data.mentions}개`);
for (const [k, v] of Object.entries(data.items)) console.log(k, v.answers, v.price, v.named.slice(0, 3).map((t) => `${t.name}(${t.answers})`).join(', '), v.mentions.map((m) => `\n   ${m.model}: ${m.quote}`).join(''));
