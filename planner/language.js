// Labels shared by the sign-in page and the planner. The language preference
// belongs to the browser and never enters a saved plan or the undo history.
const Locale = (() => {
  const languages = ['en','ja','zh-Hans','zh-Hant'];
  const names = ['English','日本語','简体中文','繁體中文'];
  const preference = 'c0n-823-language';
  const messages = {
  language: ["Language","言語","语言","語言"],
  zone: ["WARZONE 823  /  SEASON 7","戦域 823  /  シーズン 7","823 战区  /  第 7 赛季","823 戰區  /  第 7 賽季"],
  planner: ["Route planner","ルート計画","路线规划","路線規劃"],
  appTitle: ["C0N · Season 7 route planner","C0N · シーズン7 ルート計画","C0N · 第7赛季路线规划","C0N · 第7賽季路線規劃"],
  loginTitle: ["C0N Route planner","C0N ルート計画","C0N 路线规划","C0N 路線規劃"],
  signIn: ["Sign in","ログイン","登录","登入"],
  signOut: ["Sign out","ログアウト","退出登录","登出"],
  loginIntro: ["Sign in with the shared C0N and 9q6 login.","C0N・9q6 共通のアカウントでログインしてください。","请使用 C0N 和 9q6 的共用账号登录。","請使用 C0N 和 9q6 的共用帳號登入。"],
  username: ["Username","ユーザー名","用户名","使用者名稱"],
  password: ["Password","パスワード","密码","密碼"],
  showPassword: ["Show password","パスワードを表示","显示密码","顯示密碼"],
  hidePassword: ["Hide password","パスワードを隠す","隐藏密码","隱藏密碼"],
  loginHelp: ["Need the login? Ask a C0N or 9q6 officer.","ログイン情報は C0N または 9q6 の幹部にご確認ください。","请向 C0N 或 9q6 的管理人员索取登录信息。","請向 C0N 或 9q6 的幹部索取登入資訊。"],
  loginError: ["Username or password incorrect. Please try again.","ユーザー名またはパスワードが違います。もう一度お試しください。","用户名或密码错误，请重试。","使用者名稱或密碼錯誤，請再試一次。"],
  openError: ["Could not open this plan. Reload and try again.","計画を開けませんでした。再読み込みしてお試しください。","无法打开方案，请刷新后重试。","無法開啟方案，請重新整理後再試。"],
  httpsError: ["Use a modern browser and open the HTTPS link to sign in.","最新のブラウザで HTTPS リンクを開いてください。","请使用新版浏览器打开 HTTPS 链接登录。","請使用新版瀏覽器開啟 HTTPS 連結登入。"],
  required: ["Please fill in this field.","この欄を入力してください。","请填写此项。","請填寫此欄位。"],
  numberError: ["Enter a whole number from {0} to {1}.","{0}～{1} の整数を入力してください。","请输入 {0} 到 {1} 之间的整数。","請輸入 {0} 到 {1} 之間的整數。"],
  };
  function detect(tags) {
    for(const tag of tags) {
      if(/^en(?:-|$)/i.test(tag))return 'en';
      if(/^ja(?:-|$)/i.test(tag))return 'ja';
      if(/^zh(?:-|$)/i.test(tag)){
        return /-Hant\b/i.test(tag) || (!/-Hans\b/i.test(tag)&&/-(TW|HK|MO)\b/i.test(tag)) ? 'zh-Hant' : 'zh-Hans';
      }
    }
    return 'en';
  }
  function initial(){
    if(typeof window==='undefined')return 'en';
    try{
      const parentLanguage=window.frameElement?.dataset.plannerLanguage;
      if(languages.includes(parentLanguage))return parentLanguage;
      const saved=localStorage.getItem(preference);
      if(languages.includes(saved))return saved;
    }catch{}
    return detect(navigator.languages || [navigator.language]);
  }
  let current=initial();
  function set(language,persist=false){
    if(!languages.includes(language))return;
    current=language;
    if(persist)try{localStorage.setItem(preference,current)}catch{}
  }
  function text(key,...values){
    const row=messages[key];
    if(!row)throw Error('Missing translation for '+key);
    return row[languages.indexOf(current)].replace(/\{(\d+)\}/g,(_,i)=>values[i]);
  }
  function add(rows){Object.assign(messages,rows);return text}
  function mount(onChange) {
    const select=document.querySelector('#language');
    for(const [i,code] of languages.entries()){
      const option=new Option(names[i],code);
      option.lang=code;
      select.add(option);
    }
    const labels=[...document.querySelectorAll('[data-msg],[data-aria],[data-title]')];
    function update(){
      document.documentElement.lang=current;
      select.value=current;
      select.setAttribute('aria-label',text('language'));
      select.title=text('language')+' · '+names[select.selectedIndex];
      for(const node of labels){
        const {msg,aria,title}=node.dataset;
        if(msg)node.textContent=text(msg);
        if(aria)node.setAttribute('aria-label',text(aria));
        if(title)node.title=text(title);
      }
      document.querySelectorAll('input').forEach(field=>field.setCustomValidity(''));
    }
    select.onchange=()=>{
      set(select.value,true);
      update();
      onChange();
    };
    document.addEventListener('invalid',e=>{
      const field=e.target;
      if(field.validity.valueMissing)field.setCustomValidity(text('required'));
      else if(field.type==='number')field.setCustomValidity(text('numberError',field.min,field.max));
    },true);
    document.addEventListener('input',e=>e.target.setCustomValidity?.(''),true);
    update();
    return update;
  }
  return {languages,messages,detect,set,text,add,mount,get current(){return current}};
})();
if(typeof module!=='undefined')module.exports=Locale;
