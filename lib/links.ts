export const HOME_URL = 'https://www.genrank.com/ko-kr';
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const categoryUrl = (key: string) => `https://www.genrank.com/ko-kr/c/${key}`;
export const shopUrl = (name: string) => `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(name)}`;
export const entityUrl = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
