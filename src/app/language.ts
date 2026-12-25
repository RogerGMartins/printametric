/** A browser preference, independent of saved projects. */
export type Choice='en'|'it'|'auto';
export const languageKey='printametric.language';
export function language(choice:Choice,browser:string){
  return choice==='auto'?(/^it(?:-|$)/i.test(browser)?'it':'en'):choice;
}
export function initialLanguage(browser:Pick<Window,'localStorage'>):{choice:Choice;failed:boolean}{
  try{
    const value=browser.localStorage.getItem(languageKey);
    return {choice:value==='it'||value==='en'?value:'auto',failed:false};
  }catch{return {choice:'auto',failed:true};}
}
