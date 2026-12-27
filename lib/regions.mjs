/** 지역 이름과 대략의 중심 좌표. 좌표는 가까운 지역을 고를 때만 쓴다. */
const R = (key, sido, name, lat, lon) => ({ key, sido, name, lat, lon });
export const REGIONS = [
  R('seoul-yangcheon', '서울', '양천구', 37.517, 126.866), R('seoul-dongdaemun', '서울', '동대문구', 37.574, 127.04),
  R('seoul-seongbuk', '서울', '성북구', 37.589, 127.017), R('seoul-guro', '서울', '구로구', 37.495, 126.887),
  R('seoul-yongsan', '서울', '용산구', 37.532, 126.99), R('seoul-gwanak', '서울', '관악구', 37.478, 126.951),
  R('incheon-namdong', '인천', '남동구', 37.447, 126.731), R('incheon-gyeyang', '인천', '계양구', 37.537, 126.738),
  R('gyeonggi-gwacheon', '경기', '과천시', 37.429, 126.988),
  R('gyeonggi-suwon', '경기', '수원시', 37.263, 127.029), R('gyeonggi-yangju', '경기', '양주시', 37.785, 127.046),
  R('daejeon-seo', '대전', '서구', 36.355, 127.384),
  R('daegu-dalseo', '대구', '달서구', 35.83, 128.533), R('daegu-seo', '대구', '서구', 35.872, 128.559),
  R('gwangju-seo', '광주', '서구', 35.152, 126.89), R('gwangju-gwangsan', '광주', '광산구', 35.14, 126.794),
  R('gwangju-nam', '광주', '남구', 35.133, 126.902), R('jeonnam-gwangyang', '전남', '광양시', 34.941, 127.696),
  R('gyeongbuk-pohang', '경북', '포항시', 36.019, 129.343), R('gyeongbuk-gyeongju', '경북', '경주시', 35.856, 129.225),
  R('gyeongbuk-gimcheon', '경북', '김천시', 36.14, 128.114), R('gyeongbuk-andong', '경북', '안동시', 36.568, 128.73),
  R('gyeongbuk-gumi', '경북', '구미시', 36.12, 128.344), R('gyeongbuk-yeongju', '경북', '영주시', 36.806, 128.624),
  R('gyeongbuk-yeongcheon', '경북', '영천시', 35.973, 128.939), R('gyeongbuk-sangju', '경북', '상주시', 36.411, 128.159),
  R('gyeongbuk-mungyeong', '경북', '문경시', 36.587, 128.187), R('gyeongbuk-gyeongsan', '경북', '경산시', 35.825, 128.741),
  R('gyeongbuk-yeongyang', '경북', '영양군', 36.667, 129.112), R('gyeongbuk-yeongdeok', '경북', '영덕군', 36.415, 129.366),
  R('gyeongbuk-goryeong', '경북', '고령군', 35.726, 128.263), R('gyeongbuk-chilgok', '경북', '칠곡군', 35.996, 128.402),
  R('gyeongbuk-uljin', '경북', '울진군', 36.993, 129.4), R('gyeongbuk-yecheon', '경북', '예천군', 36.658, 128.453),
  R('gyeongbuk-ulleung', '경북', '울릉군', 37.484, 130.906), R('gyeongbuk-cheongdo', '경북', '청도군', 35.647, 128.734),
];
export const fullName = (r) => `${r.sido} ${r.name}`;
export function km(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
