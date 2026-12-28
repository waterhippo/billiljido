/** 화면을 그리기 전에 저장해 둔 밝기를 입힌다. 고른 적이 없으면 기기 설정을 따른다 */
export const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;
