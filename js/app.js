// ===== 全局错误兜底 =====
window.addEventListener('error', function(e){
  console.error('[言] 全局错误:', e.message, e.filename, e.lineno);
});
window.addEventListener('unhandledrejection', function(e){
  console.error('[言] 未处理的 Promise 错误:', e.reason);
});

// ===== UTILITIES =====
function debounce(fn,ms){var t;return function(){var a=arguments,c=this;clearTimeout(t);t=setTimeout(function(){fn.apply(c,a)},ms)}}
function throttle(fn,ms){var last=0;return function(){var now=Date.now();if(now-last>=ms){last=now;fn.apply(this,arguments)}}}

// ===== STATE =====
const state = {
  currentPage: 'home',
  homeTab: 'foryou',
  notifTab: 'all',
  exploreTab: 'foryou',
  profileTab: 'posts',
  theme: 'dark',
  user: { name:'王坤', handle:'@wangkun', bio:'我在中国 我是中国人，有没有交朋友', location:'中国 湖北', joinedDate:'2023年7月', followers:7, following:64, posts:392, liked:1562, verified:false }, // 兜底默认值，运行时优先使用 currentUser()
  notifCount: 3,
  currentUser: null,
  modalTweet: null,
  quoteTweetId: null,
  editingTweetId: null,
  likers: [],
  // 分页状态
  homePage: 0,
  homePageSize: 8,
  homeHasMore: true,
  notifPage: 0,
  notifPageSize: 10,
  notifHasMore: true,
  explorePage: 0,
  explorePageSize: 15,
  exploreHasMore: true,
  listTab: 'joined',
  selectedLocation: null // 当前选中的发帖位置
};

var COMMUNITIES_DATA = [
  {id:1,name:'AI爱好者社区',desc:'探讨人工智能最新发展，交流AI技术应用',members:'12.3万',avatar:'AI',avatarBg:'linear-gradient(135deg,#667eea,#764ba2)',joined:false,posts:'8.9k'},
  {id:2,name:'前端开发者联盟',desc:'分享前端技术栈，React/Vue/Angular开发者聚集地',members:'8.7万',avatar:'前',avatarBg:'linear-gradient(135deg,#4facfe,#00f2fe)',joined:true,posts:'6.2k'},
  {id:3,name:'创业投资圈',desc:'创业者和投资人交流平台，分享融资经验',members:'5.4万',avatar:'创',avatarBg:'linear-gradient(135deg,#f093fb,#f5576c)',joined:false,posts:'4.1k'},
  {id:4,name:'摄影爱好者',desc:'用镜头记录生活，分享摄影技巧和作品',members:'9.2万',avatar:'摄',avatarBg:'linear-gradient(135deg,#43e97b,#38f9d7)',joined:true,posts:'7.8k'},
  {id:5,name:'产品经理茶馆',desc:'产品经理的深夜食堂，聊聊需求和用户体验',members:'3.8万',avatar:'产',avatarBg:'linear-gradient(135deg,#fa709a,#fee140)',joined:false,posts:'2.9k'},
  {id:6,name:'金融科技前沿',desc:'区块链、数字货币、金融科技最新资讯',members:'6.1万',avatar:'金',avatarBg:'linear-gradient(135deg,#a18cd1,#fbc2eb)',joined:false,posts:'3.5k'},
  {id:7,name:'设计师工坊',desc:'UI/UX设计师交流社区，分享设计灵感和工具',members:'7.5万',avatar:'设',avatarBg:'linear-gradient(135deg,#ffecd2,#fcb69f)',joined:false,posts:'5.3k'},
  {id:8,name:'程序员之家',desc:'程序员的避风港，代码之外的温暖社区',members:'15.6万',avatar:'程',avatarBg:'linear-gradient(135deg,#a1c4fd,#c2e9fb)',joined:true,posts:'12.1k'}
];

var GIF_DATA=[
  {id:'applause',label:'👏 鼓掌',emoji:'👏',color:'#1a73e8',keywords:'鼓掌 掌声 clap applause'},
  {id:'fire',label:'🔥 火焰',emoji:'🔥',color:'#e53935',keywords:'火焰 火 fire hot'},
  {id:'heart',label:'❤️ 爱心',emoji:'❤️',color:'#c62828',keywords:'爱心 爱 heart love'},
  {id:'laugh',label:'😂 笑哭',emoji:'😂',color:'#f9a825',keywords:'笑 大笑 哈哈 laugh lol'},
  {id:'thumbsup',label:'👍 点赞',emoji:'👍',color:'#2e7d32',keywords:'点赞 赞 good thumbs up'},
  {id:'celebrate',label:'🎉 庆祝',emoji:'🎉',color:'#6a1b9a',keywords:'庆祝 派对 celebrate party'},
  {id:'cool',label:'😎 酷',emoji:'😎',color:'#0277bd',keywords:'酷 cool sunglasses'},
  {id:'thinking',label:'🤔 思考',emoji:'🤔',color:'#4e342e',keywords:'思考 想 think hmm'},
  {id:'wave',label:'👋 打招呼',emoji:'👋',color:'#00838f',keywords:'打招呼 嗨 wave hello hi'},
  {id:'strong',label:'💪 强',emoji:'💪',color:'#bf360c',keywords:'强 力量 strong muscle'},
  {id:'100',label:'💯 满分',emoji:'💯',color:'#e65100',keywords:'满分 100 perfect'},
  {id:'rocket',label:'🚀 起飞',emoji:'🚀',color:'#1565c0',keywords:'起飞 火箭 rocket launch'},
  {id:'dance',label:'💃 跳舞',emoji:'💃',color:'#ad1457',keywords:'跳舞 舞蹈 dance'},
  {id:'sleep',label:'😴 睡觉',emoji:'😴',color:'#283593',keywords:'睡觉 困 sleep zzz'},
  {id:'angry',label:'😡 生气',emoji:'😡',color:'#b71c1c',keywords:'生气 angry mad'},
  {id:'ok',label:'👌 OK',emoji:'👌',color:'#33691e',keywords:'ok 好 okGood 可以'},
  {id:'bye',label:'👋 再见',emoji:'👋',color:'#37474f',keywords:'再见 拜拜 bye goodbye'},
  {id:'yes',label:'✅ 同意',emoji:'✅',color:'#1b5e20',keywords:'同意 是 yes agree'},
  {id:'no',label:'❌ 不',emoji:'❌',color:'#b71c1c',keywords:'不 拒绝 no nope'},
  {id:'wow',label:'😱 哇',emoji:'😱',color:'#7c4dff',keywords:'哇 wow 震惊 amazing'},
];



// ===== UTILITIES =====
// ===== AUTH INIT =====
// 页面加载时根据登录状态初始化 UI
(function initAuth(){
  document.addEventListener('DOMContentLoaded', function(){
    applyAuthUI();
    // 游客模式：直接显示主页，不强制登录
    if(!isLoggedIn()){
      // 侧边栏显示登录按钮
      renderGuestSidebar();
    } else {
      renderLoggedInSidebar();
    }
    // 默认导航到主页
    navigate('home');
  });
})();

function applyAuthUI(){
  const loggedIn = isLoggedIn();
  const sidebar = document.getElementById('sidebar');
  if(sidebar) sidebar.style.display = '';
  const sbR = document.getElementById('sidebarRight');
  if(sbR) sbR.style.display = '';
}

// 游客模式：侧边栏显示登录入口
function renderGuestSidebar(){
  const userMenu = document.getElementById('userMenu');
  if(userMenu){
    userMenu.outerHTML = `
    <div class="guest-menu" id="guestMenu" style="margin-bottom:12px;display:flex;flex-direction:column;gap:8px;padding:12px 0">
      <button class="abtn" onclick="openAuthModal()" style="width:calc(100% - 8px);margin:0 auto;padding:12px;border-radius:var(--r);font-size:15px;font-weight:700;cursor:pointer">登录</button>
      <div style="font-size:13px;color:var(--text2);text-align:center;padding:0 8px">登录以发帖、点赞和关注</div>
    </div>`;
  }
  // 更新发帖按钮行为：未登录时弹登录提示
  const postBtn = document.querySelector('.post-btn');
  if(postBtn) postBtn.onclick = function(){ openLoginPrompt(); };
}

// 已登录：侧边栏显示用户信息
function renderLoggedInSidebar(){
  const user = currentUser();
  if(!user) return;
  const guestMenu = document.getElementById('guestMenu');
  if(guestMenu){
    guestMenu.outerHTML = `
    <div class="user-menu" id="userMenu" onclick="toggleUserDropdown(event)">
      <div class="av" style="background:${user.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)'}">${(user.name||'用').slice(0,1)}</div>
      <div class="user-menu-text">
        <div class="un">${user.name||'用户'}</div>
        <div class="uh">${user.handle||''}</div>
      </div>
      <span class="dots">···</span>
    </div>`;
  }
  // 恢复发帖按钮
  const postBtn = document.querySelector('.post-btn');
  if(postBtn) postBtn.onclick = function(){ openPostModal(); };
  // 更新 state.user 以便兼容旧代码
  if(state) state.user = { name:user.name, handle:user.handle, bio:user.bio||'', location:user.location||'', joinedDate:user.joinedDate||'', followers:user.followers||0, following:user.following||0, posts:user.posts||0, verified:user.verified||false };
}

// 登录拦截：需要登录的操作前调用，返回 true 表示已登录
function requireLogin(actionDesc){
  if(isLoggedIn()) return true;
  openLoginPrompt();
  return false;
}

// ===== AUTH MODAL 控制 =====
function openAuthModal(tab){
  // 已登录则跳过
  if(isLoggedIn()) return;
  tab = tab || 'email';
  switchAuthTab(tab);
  document.getElementById('authModal').classList.add('active');
  // 重置手机号步骤
  document.getElementById('authPhoneStep1').style.display = '';
  document.getElementById('authPhoneStep2').style.display = 'none';
  document.getElementById('authPhoneStep3').style.display = 'none';
  document.getElementById('authSuccessPanel').style.display = 'none';
  // 重置输入框
  document.getElementById('authPhoneInput').value = '';
  document.getElementById('authEmailInput').value = '';
  document.getElementById('authPasswordInput').value = '';
  // 清空验证码
  document.querySelectorAll('#authCodeInputs .code-input').forEach(i=>i.value='');
  // 重置邮箱子面板（默认显示登录）
  switchEmailSub('login');
  validatePhoneInput();
  validateEmailInput();
  window._pendingPhoneUser = null;
}
function closeAuthModal(){
  document.getElementById('authModal').classList.remove('active');
}
function switchAuthTab(tab){
  const tabPhone = document.getElementById('authTabPhone');
  const tabEmail = document.getElementById('authTabEmail');
  const phonePanel = document.getElementById('authPhonePanel');
  const emailPanel = document.getElementById('authEmailPanel');
  if(tab === 'phone'){
    tabPhone.classList.add('active'); tabPhone.style.color = 'var(--text)'; tabPhone.style.fontWeight='800'; tabPhone.style.borderBottom='3px solid var(--accent)';
    tabEmail.classList.remove('active'); tabEmail.style.color = 'var(--text2)'; tabEmail.style.fontWeight='500'; tabEmail.style.borderBottom='3px solid transparent';
    phonePanel.style.display = '';
    emailPanel.style.display = 'none';
  } else {
    tabEmail.classList.add('active'); tabEmail.style.color = 'var(--text)'; tabEmail.style.fontWeight='800'; tabEmail.style.borderBottom='3px solid var(--accent)';
    tabPhone.classList.remove('active'); tabPhone.style.color = 'var(--text2)'; tabPhone.style.fontWeight='500'; tabPhone.style.borderBottom='3px solid transparent';
    phonePanel.style.display = 'none';
    emailPanel.style.display = '';
  }
}
function openLoginPrompt(){
  document.getElementById('loginPromptModal').classList.add('active');
}
function closeLoginPrompt(){
  document.getElementById('loginPromptModal').classList.remove('active');
}

// ===== 手机号登录流程 =====
function validatePhoneInput(){
  const phone = document.getElementById('authPhoneInput').value.trim();
  const btn = document.getElementById('authPhoneNextBtn');
  if(isValidPhone(phone)){
    btn.style.opacity = '1'; btn.style.cursor = 'pointer'; btn.disabled = false;
    document.getElementById('authPhoneError').style.display = 'none';
  } else {
    btn.style.opacity = '.5'; btn.style.cursor = 'default'; btn.disabled = true;
  }
}
function authPhoneNext(){
  const phone = document.getElementById('authPhoneInput').value.trim();
  if(!isValidPhone(phone)) return;
  // 检查是否已注册
  const users = getUsers();
  const isRegistered = !!users[phone];
  // 发送验证码（验证码会显示在页面顶部蓝色横幅中）
  const code = sendVerifyCode(phone);
  // 显示 step2
  document.getElementById('authPhoneStep1').style.display = 'none';
  document.getElementById('authPhoneStep2').style.display = '';
  document.getElementById('authPhoneDisplay').textContent = phone;
  // 清空验证码输入
  document.querySelectorAll('#authCodeInputs .code-input').forEach(inp=>inp.value='');
  document.getElementById('authCodeInputs').children[0].focus();
  document.getElementById('authCodeError').style.display = 'none';
  // 启动倒计时
  startCountdown(60);
  // 如果是已注册：提示"登录"，未注册：提示"注册"
  document.getElementById('authCodeVerifyBtn').textContent = isRegistered ? '登录' : '注册并登录';
}
let _countdownTimer = null;
function startCountdown(seconds){
  const btn = document.getElementById('authResendBtn');
  const cd = document.getElementById('authCountdown');
  btn.style.display = 'none';
  cd.style.display = '';
  let left = seconds;
  cd.textContent = left + '秒后重新发送';
  if(_countdownTimer) clearInterval(_countdownTimer);
  _countdownTimer = setInterval(function(){
    left--;
    if(left <= 0){
      clearInterval(_countdownTimer);
      btn.style.display = '';
      cd.style.display = 'none';
    } else {
      cd.textContent = left + '秒后重新发送';
    }
  }, 1000);
}
function authResendCode(){
  const phone = document.getElementById('authPhoneInput').value.trim();
  const code = sendVerifyCode(phone);
  startCountdown(60);
  document.getElementById('authCodeError').style.display = 'none';
}
// 验证码输入自动跳转（使用 data-idx 属性）
function codeInput(el){
  el.value = el.value.replace(/[^0-9]/g,'');
  const idx = parseInt(el.dataset.idx);
  if(el.value.length === 1 && idx < 5){
    document.querySelectorAll('#authCodeInputs .code-input')[idx+1].focus();
  }
  // 自动验证：6位填满时自动验证
  const inputs = document.querySelectorAll('#authCodeInputs .code-input');
  const allFilled = Array.from(inputs).every(i=>i.value.length===1);
  if(allFilled) authVerifyCode();
}
function codeBack(evt, el){
  const idx = parseInt(el.dataset.idx);
  if(evt.key === 'Backspace' && el.value.length === 0 && idx > 0){
    document.querySelectorAll('#authCodeInputs .code-input')[idx-1].focus();
  }
}
function authVerifyCode(){
  const inputs = document.querySelectorAll('#authCodeInputs .code-input');
  const code = Array.from(inputs).map(i=>i.value).join('');
  const phone = document.getElementById('authPhoneInput').value.trim();
  const users = getUsers();
  const isRegistered = !!users[phone];
  if(code.length < 6){
    showAuthCodeError('请输入完整的6位验证码');
    return;
  }
  if(!verifyCode(phone, code)){
    showAuthCodeError('验证码错误或已过期');
    return;
  }
  // 验证码正确
  if(isRegistered){
    // 已注册：直接登录（手机号登录用验证码替代密码）
    const loginResult = authLoginByPhone(phone);
    if(loginResult.ok){
      onAuthSuccess(loginResult.user);
    } else {
      showAuthCodeError(loginResult.msg);
    }
  } else {
    // 新用户：先创建账号，再引导设置昵称
    const regResult = authRegister(phone, '_phone_verify', 'phone');
    if(regResult.ok){
      // 显示设置昵称步骤
      document.getElementById('authPhoneStep2').style.display = 'none';
      document.getElementById('authPhoneStep3').style.display = '';
      document.getElementById('authPhoneNameInput').focus();
      validatePhoneNameInput();
      // 把新注册的用户存入 session（等设置完昵称再正式激活）
      window._pendingPhoneUser = regResult.user;
    } else {
      showAuthCodeError(regResult.msg);
    }
  }
}
function showAuthCodeError(msg){
  const el = document.getElementById('authCodeError');
  el.textContent = msg;
  el.style.display = '';
}
// 手机号验证码登录（验证码已在上面验证过，这里直接设置 session）
function authLoginByPhone(phone){
  const users = getUsers();
  const user = users[phone];
  if(!user) return { ok: false, msg: '账号不存在' };
  const sessionUser = { ...user };
  delete sessionUser.password;
  // 调用 auth.js 的 setSession
  setSession(sessionUser);
  return { ok: true, user: sessionUser };
}
// 手机号注册：验证昵称输入
function validatePhoneNameInput(){
  const name = document.getElementById('authPhoneNameInput').value.trim();
  const btn = document.getElementById('authPhoneNameBtn');
  const ok = name.length >= 1;
  btn.style.opacity = ok ? '1' : '.5';
  btn.style.cursor = ok ? 'pointer' : 'default';
  btn.disabled = !ok;
}
// 手机号注册：确认昵称，完成注册
function authPhoneSetName(){
  const name = document.getElementById('authPhoneNameInput').value.trim();
  if(!name){ document.getElementById('authPhoneNameError').textContent='请输入昵称'; document.getElementById('authPhoneNameError').style.display=''; return; }
  if(window._pendingPhoneUser){
    updateCurrentUser({ name: name });
    const user = currentUser();
    window._pendingPhoneUser = null;
    onAuthSuccess(user);
  }
}
// 手机号注册：跳过昵称设置
function authPhoneSkipName(){
  const pending = window._pendingPhoneUser;
  if(pending){
    setSession(pending);
    window._pendingPhoneUser = null;
    onAuthSuccess(pending);
  }
}
function onAuthSuccess(user){
  const u = user || currentUser();
  // 关闭所有弹窗
  closeAuthModal();
  closeLoginPrompt();
  // 同步登录状态：更新侧边栏、刷新当前页面
  renderLoggedInSidebar();
  // 回到主页并重新渲染（确保 compose 区域、内容等都以登录态显示）
  navigate('home');
  // 顶部短暂提示欢迎
  showToast('欢迎，' + (u ? (u.name || u.handle) : ''));
}

// 顶部 Toast 提示（1.5秒后消失）
// ===== SHOW TOAST (defined at bottom of file) =====
// ===== 邮箱登录/注册 =====
// 切换邮箱子面板：login | register
function switchEmailSub(sub){
  const loginSub = document.getElementById('authEmailLoginSub');
  const regSub = document.getElementById('authEmailRegSub');
  if(!loginSub || !regSub) return;
  if(sub === 'register'){
    loginSub.style.display = 'none';
    regSub.style.display = '';
    // 重置注册表单
    document.getElementById('authRegNameInput').value = '';
    document.getElementById('authRegEmailInput').value = '';
    document.getElementById('authRegPwInput').value = '';
    document.getElementById('authRegPw2Input').value = '';
    document.getElementById('authRegError').style.display = 'none';
    validateRegInput();
  } else {
    regSub.style.display = 'none';
    loginSub.style.display = '';
    document.getElementById('authEmailError').style.display = 'none';
    validateEmailInput();
  }
}

// 邮箱登录表单验证
function validateEmailInput(){
  const email = document.getElementById('authEmailInput') ? document.getElementById('authEmailInput').value.trim() : '';
  const pw = document.getElementById('authPasswordInput') ? document.getElementById('authPasswordInput').value : '';
  const loginBtn = document.getElementById('authEmailLoginBtn');
  if(!loginBtn) return;
  const ok = isValidEmail(email) && pw.length >= 1;
  loginBtn.style.opacity = ok ? '1' : '.5';
  loginBtn.style.cursor = ok ? 'pointer' : 'default';
  loginBtn.disabled = !ok;
  if(!ok) { const e = document.getElementById('authEmailError'); if(e) e.style.display = 'none'; }
}

// 注册表单验证
function validateRegInput(){
  const name = document.getElementById('authRegNameInput') ? document.getElementById('authRegNameInput').value.trim() : '';
  const email = document.getElementById('authRegEmailInput') ? document.getElementById('authRegEmailInput').value.trim() : '';
  const pw = document.getElementById('authRegPwInput') ? document.getElementById('authRegPwInput').value : '';
  const pw2 = document.getElementById('authRegPw2Input') ? document.getElementById('authRegPw2Input').value : '';
  const btn = document.getElementById('authRegBtn');
  if(!btn) return;
  const ok = name.length >= 1 && isValidEmail(email) && isValidPassword(pw) && pw === pw2;
  btn.style.opacity = ok ? '1' : '.5';
  btn.style.cursor = ok ? 'pointer' : 'default';
  btn.disabled = !ok;
  if(!ok) { const e = document.getElementById('authRegError'); if(e) e.style.display = 'none'; }
}

// 密码显示/隐藏（通用，传入 inputId）
function togglePwVisibility(inputId, btn){
  const inp = document.getElementById(inputId);
  if(!inp) return;
  if(inp.type === 'password'){
    inp.type = 'text'; btn.textContent = '隐藏';
  } else {
    inp.type = 'password'; btn.textContent = '显示';
  }
}

// 邮箱登录
async function authEmailAction(action){
  const email = document.getElementById('authEmailInput').value.trim();
  const pw = document.getElementById('authPasswordInput').value;
  const errEl = document.getElementById('authEmailError');
  if(!isValidEmail(email)){ errEl.textContent='请输入有效的邮箱'; errEl.style.display=''; return; }
  if(!pw){ errEl.textContent='请输入密码'; errEl.style.display=''; return; }
  const loginResult = await authLogin(email, pw, 'email');
  if(!loginResult.ok){
    errEl.textContent = loginResult.msg; errEl.style.display=''; return;
  }
  onAuthSuccess(loginResult.user);
}

// 邮箱注册（新版：含昵称和确认密码）
async function authDoRegister(){
  const name = document.getElementById('authRegNameInput').value.trim();
  const email = document.getElementById('authRegEmailInput').value.trim();
  const pw = document.getElementById('authRegPwInput').value;
  const pw2 = document.getElementById('authRegPw2Input').value;
  const errEl = document.getElementById('authRegError');
  if(!name){ errEl.textContent='请输入昵称'; errEl.style.display=''; return; }
  if(!isValidEmail(email)){ errEl.textContent='请输入有效的邮箱'; errEl.style.display=''; return; }
  if(!isValidPassword(pw)){ errEl.textContent='密码至少6位'; errEl.style.display=''; return; }
  if(pw !== pw2){ errEl.textContent='两次密码不一致'; errEl.style.display=''; return; }
  const regResult = await authRegister(email, pw, 'email', name);
  if(!regResult.ok){
    errEl.textContent = regResult.msg; errEl.style.display=''; return;
  }
  onAuthSuccess(regResult.user);
}

function closeAuthModalAndRefresh(){
  closeAuthModal();
  // 刷新当前页面
  if(state && state.currentPage) navigate(state.currentPage);
}
// 相对时间格式化
function formatTime(createdAt){
  if(!createdAt) return '';
  const now = Date.now();
  const diff = now - createdAt;
  if(diff < 60000) return '刚刚';
  if(diff < 3600000) return Math.floor(diff/60000) + '分钟前';
  if(diff < 86400000) return Math.floor(diff/3600000) + '小时前';
  if(diff < 604800000) return Math.floor(diff/86400000) + '天前';
  const d = new Date(createdAt);
  return (d.getMonth()+1) + '月' + d.getDate() + '日';
}
// 添加通知到 DB.notifications（保留用于本地操作反馈，不依赖 mock 数据）
function addNotification(type, text, extra){
  const u = currentUser();
  if(!u) return;
  // 通知由后端 API 管理，此函数保留但不生成 mock 数据
  const src = { name: u.name, handle: u.handle, avatar: u.avatar, avatarBg: u.avatarBg };
  const notif = {
    id: Date.now(),
    type: type, // 'like','retweet','reply','follow','mention'
    name: src.name,
    handle: src.handle,
    avatar: src.avatar,
    avatarBg: src.avatarBg,
    text: text,
    time: '刚刚',
    createdAt: Date.now(),
    unread: true,
    ...extra
  };
  DB.notifications.unshift(notif);
  LS.save();
  // 更新侧边栏通知徽章
  if(typeof updateSidebarBadges === 'function') updateSidebarBadges();
}
function f(n){if(n>=10000)return(n/10000).toFixed(1)+'万';if(n>=1000)return(n/1000).toFixed(1)+'k';return n}
function vSvg(){return'<svg viewBox="0 0 24 24"><path d="M20.884 13.19c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z"/></svg>'}
function vbSvg(){return'<svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88z"/></svg>'}
function rSvg(){return'<svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 7.501 3.858 7.501 7.501 0 3.808-2.851 7.091-6.056 7.765 .005.099.01.197.01.297 0 1.68-1.072 2.96-2.584 3.063C11.51 21.954 11.013 22 10.5 22c-4.394 0-8.75-3.519-8.75-8.5 0-1.085.225-2.107.625-3.025-.001-.075-.014-.155-.014-.237C2.361 10 2.056 10 1.75 10z"/></svg>'}
function cSvg(){return'<svg viewBox="0 0 24 24"><path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z"/></svg>'}
function shSvg(){return'<svg viewBox="0 0 24 24"><path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"/></svg>'}
function viewsSvg(){return'<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>'}

// ===== TWEET RENDER =====
function renderTweet(t, showReply=false){
  const likedD = t.liked ? ' liked' : '';
  const rtD = t.retweeted ? ' retweeted' : '';
  const media = t.media && t.media.length > 0 ? renderMedia(t) : '';
  const poll = t.poll ? renderPoll(t.poll) : '';
  const quoteHtml = t.quoteTweet ? renderQuoteTweet(t.quoteTweet) : '';
  const replyForm = showReply ? `
    <div class="reply-input" style="border-top:1px solid var(--border)">
      <div class="av" style="background:${(currentUser()&&currentUser().avatarBg)||'linear-gradient(135deg,#667eea,#764ba2)'}">${(currentUser()&&currentUser().name&&currentUser().name.slice(0,1))||state.user.name.slice(0,1)}</div>
      <textarea class="ri-textarea" placeholder="发一条回复..." id="replyText-${t.id}"></textarea>
      <button class="pb" onclick="submitReply(${t.id})" style="align-self:flex-end">回复</button>
    </div>` : '';
  return `
  <div class="tweet" id="tweet-${t.id}" onclick="navigate('post',${t.id})">
    ${t.retweeted ? '<div class="retweet-indicator"><svg width="14" height="14" fill="var(--green)" viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88z"/></svg> 你已转帖</div>' : ''}
    <div class="ta" style="background:${t.avatarBg}" onclick="event.stopPropagation();navigate('user','${t.handle}')">${t.avatar}</div>
    <div class="tbdy">
      <div class="th">
        <span class="tn" onclick="event.stopPropagation();navigate('user','${t.handle}')">${t.name}</span>
        ${t.verified ? `<span class="vb"><svg viewBox="0 0 24 24"><path fill="var(--accent)" d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.441c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816z"/></svg></span>` : ''}
        <span class="thandle">${t.handle}</span>
        <span class="tt">· ${formatTime(t.createdAt)}</span>
        <button class="more-btn" onclick="event.stopPropagation();openMoreMenu(${t.id},event)" style="position:relative"><svg viewBox="0 0 24 24"><path d="M3 12c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm9 2c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/></svg></button>
      </div>
      <div class="ttxt">${formatTweetText(t.text)}</div>
      ${t.location ? `<div class="tweet-location" style="display:inline-flex;align-items:center;gap:4px;font-size:13px;color:var(--accent);margin-top:4px;cursor:pointer" onclick="event.stopPropagation();navigate('map')"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg> ${t.location}</div>`:''}
      ${media}
      ${poll}
      ${quoteHtml}
      <div class="tactions">
        <button class="ab" title="回复" onclick="event.stopPropagation();openReplyModal(${t.id})">${rSvg()}<span class="ac">${f(t.replies)}</span></button>
        <button class="ab rt${rtD}" title="转帖" onclick="event.stopPropagation();doRetweet(${t.id},this)">${vbSvg()}<span class="ac">${f(t.retweets)}</span></button>
        <button class="ab like${likedD}" title="点赞" onclick="event.stopPropagation();doLike(${t.id},this)">${vSvg()}<span class="ac" id="lk-${t.id}" style="cursor:pointer" onclick="event.stopPropagation();openLikersModal(${t.id})">${f(t.likes)}</span></button>
        <button class="ab" title="分享" onclick="event.stopPropagation();openShareModal(${t.id})">${viewsSvg()}<span class="ac">${t.views}</span></button>
        <button class="ab" title="收藏" onclick="event.stopPropagation();openMoreMenu(${t.id},event)"><svg viewBox="0 0 24 24" fill="var(--text2)"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5z"/></svg></button>
      </div>
    </div>
  </div>`;
}

// HTML 转义（防止 XSS）
function escapeHtml(str){
  if(!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// 格式化推文文本
function formatTweetText(text){
  if(!text) return '';
  // 提取 GIF 标记（在 escapeHtml 之前处理，避免被转义）
  let gifHtml = '';
  text = text.replace(/\[GIF:([^\]]+)\]/g, function(_, id){
    const gif = GIF_DATA.find(g=>g.id===id);
    if(gif){
      var emoji = gif.emoji || gif.label.split(' ')[0];
      gifHtml += `<div style="margin-top:8px;font-size:64px;line-height:1">${emoji}</div>`;
    }
    return ''; // 从文本中移除标记
  });
  text = text.trim();
  // 第一步：转义 HTML 特殊字符（防止 XSS）
  const escaped = escapeHtml(text);
  // 第二步：处理换行
  const withBreaks = escaped.replace(/\n/g,'<br>');
  // 第三步：话题高亮
  const withTopics = withBreaks.replace(/#(\S+)/g, function(_, tag){
    return '<a href="#" onclick="event.preventDefault();event.stopPropagation();navigate(\'topic\',\'' + encodeURIComponent(tag) + '\')" style="color:var(--accent)">#' + tag + '</a>';
  });
  // 第四步：@提及高亮
  const withMentions = withTopics.replace(/@(\S+)/g, function(_, mention){
    return '<a href="#" onclick="event.preventDefault();event.stopPropagation();navigate(\'user\',\'' + encodeURIComponent(mention) + '\')" style="color:var(--accent)">@' + mention + '</a>';
  });
  return withMentions + gifHtml;
}

// ===== SKELETON LOADING =====
function renderSkeleton(count){
  var html='';
  for(var i=0;i<(count||3);i++){
    html+='<div class="skeleton-tweet"><div class="skeleton skeleton-avatar"></div><div class="skeleton-lines"><div class="skeleton skeleton-line w60"></div><div class="skeleton skeleton-line w40"></div><div class="skeleton skeleton-line w80"></div></div></div>';
  }
  return html;
}

// ===== LIGHTBOX =====
var _lightboxImages=[];
var _lightboxIndex=0;
function openLightbox(imgs,startIndex){
  _lightboxImages=imgs;
  _lightboxIndex=startIndex||0;
  renderLightbox();
}
function renderLightbox(){
  var existing=document.getElementById('lightboxOverlay');
  if(existing) existing.remove();
  var img=_lightboxImages[_lightboxIndex];
  var overlay=document.createElement('div');
  overlay.id='lightboxOverlay';
  overlay.className='lightbox-overlay';
  overlay.onclick=function(e){if(e.target===overlay)closeLightbox()};
  overlay.innerHTML='<button class="lightbox-close" onclick="closeLightbox()">&times;</button>'
    +(_lightboxImages.length>1?'<button class="lightbox-nav prev" onclick="event.stopPropagation();navLightbox(-1)">&#8249;</button>':'')
    +(_lightboxImages.length>1?'<button class="lightbox-nav next" onclick="event.stopPropagation();navLightbox(1)">&#8250;</button>':'')
    +'<img src="'+img+'" onclick="event.stopPropagation()">';
  document.body.appendChild(overlay);
  overlay.focus();
}
function closeLightbox(){var o=document.getElementById('lightboxOverlay');if(o)o.remove()}
function navLightbox(dir){
  _lightboxIndex+=dir;
  if(_lightboxIndex<0) _lightboxIndex=_lightboxImages.length-1;
  if(_lightboxIndex>=_lightboxImages.length) _lightboxIndex=0;
  renderLightbox();
}

// ===== MEDIA RENDER =====
function renderMedia(t){
  if(!t.media || !t.media.length) return '';
  const imgs = t.media;
  const count = imgs.length;
  const urls = imgs.filter(m=>m.url).map(m=>m.url);
  const onclick = urls.length>0?` onclick="openLightbox(${JSON.stringify(urls).replace(/"/g,'&quot;')},0)" style="cursor:pointer"`:'';
  const renderImg = (m, style, idx) => {
    var clickHandler = m.url ? ` onclick="event.stopPropagation();openLightbox(${JSON.stringify(urls).replace(/"/g,'&quot;')},${idx})" style="cursor:pointer"` : '';
    if(m.url) return `<div style="${style}overflow:hidden;border-radius:0"${clickHandler}><img src="${m.url}" style="width:100%;height:100%;object-fit:cover" alt="" loading="lazy"></div>`;
    return `<div style="${style}">${m.icon||'📷'}</div>`;
  };
  if(count === 1){
    if(imgs[0].url) return `<div class="tmedia"${onclick}><div class="media-single" style="width:100%;border-radius:16px;overflow:hidden"><img src="${imgs[0].url}" style="width:100%;max-height:400px;object-fit:cover;display:block" alt="" loading="lazy"></div></div>`;
    return `<div class="tmedia"><div class="media-single" style="width:100%;height:280px;background:${imgs[0].bg};border-radius:16px;display:flex;align-items:center;justify-content:center;overflow:hidden">
      <div style="font-size:64px">${imgs[0].icon||'📷'}</div>
    </div></div>`;
  }
  if(count === 2){
    return `<div class="tmedia" style="display:grid;grid-template-columns:1fr 1fr;gap:2px;border-radius:16px;overflow:hidden">
      ${imgs.map((m,i)=>renderImg(m, `height:200px;background:${m.bg||''};display:flex;align-items:center;justify-content:center;font-size:48px`, i)).join('')}
    </div>`;
  }
  if(count === 3){
    return `<div class="tmedia" style="display:grid;grid-template-columns:1fr 1fr;gap:2px;border-radius:16px;overflow:hidden">
      ${renderImg(imgs[0], `grid-row:span 2;height:100%;min-height:200px;background:${imgs[0].bg||''};display:flex;align-items:center;justify-content:center;font-size:48px`)}
      ${imgs.slice(1).map(m=>renderImg(m, `height:100px;background:${m.bg||''};display:flex;align-items:center;justify-content:center;font-size:40px`)).join('')}
    </div>`;
  }
  return `<div class="tmedia" style="display:grid;grid-template-columns:1fr 1fr;gap:2px;border-radius:16px;overflow:hidden">
    ${imgs.map(m=>renderImg(m, `height:160px;background:${m.bg||''};display:flex;align-items:center;justify-content:center;font-size:48px`)).join('')}
  </div>`;
}

// ===== QUOTE TWEET RENDER =====
function renderQuoteTweet(quoteId){
  const qt=DB.tweets.find(x=>x.id===quoteId);
  if(!qt) return '';
  return `
    <div class="quote-tweet-card" onclick="event.stopPropagation();navigate('post',${qt.id})" style="margin-top:12px;padding:12px;border:1px solid var(--border);border-radius:16px;cursor:pointer;transition:background .2s">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
        <div class="ta" style="background:${qt.avatarBg};width:20px;height:20px;font-size:10px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${qt.avatar}</div>
        <span style="font-weight:700;font-size:13px">${qt.name}</span>
        ${qt.verified?'<span class="vb" style="transform:scale(.85)"><svg viewBox="0 0 24 24"><path fill="var(--accent)" d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.441c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816z"/></svg></span>':''}
        <span style="color:var(--text2);font-size:13px">${qt.handle}</span>
        <span style="color:var(--text2);font-size:13px">· ${formatTime(qt.createdAt)}</span>
      </div>
      <div style="font-size:14px;color:var(--text);line-height:1.5">${escapeHtml(qt.text.length>120?qt.text.slice(0,120)+'...':qt.text)}</div>
    </div>
  `;
}

// ===== POLL RENDER =====
function renderPoll(poll){
  const totalVotes = poll.options.reduce((s,o)=>s+(o.votes||0),0);
  const hasVoted = poll.voted !== undefined && poll.voted !== null;
  return `
    <div class="poll-card" style="margin-top:12px;border:1px solid var(--border);border-radius:16px;overflow:hidden">
      ${poll.options.map((o,i)=>{
        const pct = totalVotes > 0 ? Math.round((o.votes/totalVotes)*100) : 0;
        const isVoted = hasVoted && poll.voted === i;
        return `
        <div class="poll-option${isVoted?' voted':''}" onclick="event.stopPropagation();votePoll(this)" data-tweetid="${poll.tweetId}" data-index="${i}" style="padding:12px 16px;border-bottom:1px solid var(--border);cursor:pointer;position:relative;overflow:hidden;min-height:48px;display:flex;align-items:center;transition:background .2s">
          ${hasVoted ? `<div style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;background:var(--accent);opacity:.15;border-radius:0 9999px 9999px 0;transition:width .6s ease"></div>` : ''}
          <div style="position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;width:100%;gap:12px">
            <span style="font-size:15px;font-weight:${isVoted?'700':'400'};flex:1">${o.label}</span>
            ${hasVoted ? `<span style="font-size:15px;font-weight:700;color:${isVoted?'var(--accent)':'var(--text)'}">${pct}%</span>` : ''}
          </div>
        </div>`;
      }).join('')}
      <div style="padding:8px 16px;font-size:13px;color:var(--text2)">${f(totalVotes)} 票 · ${poll.endsIn||'还剩23小时'}</div>
    </div>
  `;
}
function votePoll(el){
  const tweetId = parseInt(el.dataset.tweetid);
  const optIndex = parseInt(el.dataset.index);
  const t = DB.tweets.find(x=>x.id===tweetId);
  if(!t || !t.poll) return;
  if(t.poll.voted !== undefined && t.poll.voted !== null) return; // 已投票
  t.poll.voted = optIndex;
  t.poll.options[optIndex].votes = (t.poll.options[optIndex].votes||0) + 1;
  LS.save();
  // 重新渲染当前帖子
  const tweetEl = document.getElementById('tweet-'+tweetId);
  if(tweetEl) tweetEl.outerHTML = renderTweet(t);
}

// ===== PAGES =====
function navigate(page, param){
  state.currentPage = page;
  document.getElementById('sidebar').style.display = '';
  document.getElementById('sidebarRight').style.display = 'flex';
  const ap = document.getElementById('authPage');
  if(ap){ ap.classList.remove('active'); ap.innerHTML = ''; }
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const navMap = {home:'nav-home',explore:'nav-explore',notifications:'nav-notif',messages:'nav-messages',bookmarks:'nav-bookmarks',profile:'nav-profile',settings:'nav-settings',map:'nav-map'};
  if(navMap[page]) document.getElementById(navMap[page])?.classList.add('active');
  window.scrollTo(0,0);

  switch(page){
    case 'home': renderHome(); break;
    case 'explore': renderExplore(); break;
    case 'notifications': renderNotifications(); break;
    case 'messages': renderMessages(); break;
    case 'bookmarks': renderBookmarks(); break;
    case 'profile': renderProfile(param); break;
    case 'settings': renderSettings(); break;
    case 'post': renderPostDetail(param); break;
    case 'user': renderUserProfile(param); break;
    case 'search': renderSearch(param); break;
    case 'trending': renderTrending(); break;
    case 'auth': renderAuth(); break;
    case 'lists': renderLists(); break;
    case 'topics': renderTopics(); break;
    case 'topic': renderTopicPage(param); break;
    case 'communities': renderCommunities(); break;
    case 'monetization': renderMonetization(); break;
    case 'ads': renderAds(); break;
    case 'spaces': renderSpaces(); break;
    case 'following': renderFollowing(); break;
    case 'followers': renderFollowers(); break;
    case 'help': renderHelp(); break;
    case 'premium': renderPremium(); break;
    case 'accessibility': renderAccessibility(); break;
    case 'terms': renderTerms(); break;
    case 'privacy': renderPrivacy(); break;
    case 'cookies': renderCookies(); break;
    case 'listDetail': renderListDetail(param); break;
    case 'map': renderMap(); break;
    default: renderHome();
  }
  closeAllDropdowns();
}

// ===== HOME PAGE =====
function renderHome(){
  const main = document.getElementById('mainContent');
  if(!main) return;
  const u = currentUser() || state.user;
  const forYouActive = state.homeTab !== 'following';
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="padding:0 16px;flex-direction:column;align-items:stretch;gap:0">
        <div style="display:flex;align-items:center;gap:20px;padding:12px 0">
          <div class="page-title" style="font-size:20px;font-weight:800">主页</div>
        </div>
        <div class="tab-row" style="border-bottom:none">
          <div class="tab ${forYouActive?'active':''}" onclick="switchHomeTab('foryou')">为你推荐</div>
          <div class="tab ${!forYouActive?'active':''}" onclick="switchHomeTab('following')">正在关注</div>
        </div>
      </div>
      ${isLoggedIn() ? `
      <div class="compose">
        <div class="av" style="background:${currentUser()&&currentUser().avatarBg||'linear-gradient(135deg,#667eea,#764ba2)'}">${currentUser()&&currentUser().name?currentUser().name.slice(0,1):'我'}</div>
        <div class="ca">
          <textarea class="cin" placeholder="有什么新鲜事？" id="homeCompose" oninput="updateComposeBtn();updateCharCount('homeCompose','homeCharCount')" maxlength="500"></textarea>
          <div class="compose-media-preview" id="homeMediaPreview" style="display:none;margin-bottom:8px"></div>
          <div class="ctb">
            <div class="ctools">
              <button class="tb" title="媒体" onclick="document.getElementById('mediaFileInput').click()"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M3 5.5C3 4.12 4.12 3 5.5 3h13C19.88 3 21 4.12 21 5.5v13c0 1.38-1.12 2.5-2.5 2.5h-13C4.12 21 3 19.88 3 18.5v-13zM5.5 5c-.28 0-.5.22-.5.5v9.09l3.4-3.4a.5.5 0 0 1.7 0l3.06 3.06 2.63-1.32a.5.5 0 0 1.48.04l2.23 1.63V5.5c0-.28-.22-.5-.5-.5h-12zM9 8.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"></path></svg></button>
              <button class="tb" title="GIF" onclick="toggleGif('home')"><svg viewBox="0 0 24 24"><path d="M19 10.5V8.8h-4.4v6.4h1.7v-2h2v-1.7h-2v-1H19zm-7.3-1.7h1.7v6.4h-1.7V8.8zm-3.6 1.6c.4 0 .9.2 1.2.5l1.2-1C9.9 9.2 9 8.8 8.1 8.8c-1.8 0-3.2 1.4-3.2 3.2s1.4 3.2 3.2 3.2c1 0 1.8-.4 2.4-1.1v-2.5H7.7v1.2h1.2v.6c-.2.1-.5.2-.8.2-.9 0-1.6-.7-1.6-1.6 0-.8.7-1.6 1.6-1.6z"></path></svg></button>
              <button class="tb" title="投票" onclick="openPollModal()"><svg viewBox="0 0 24 24"><path d="M18 5h-1V3a1 1 0 0 0-2 0v2h-2V3a1 1 0 1 0-2 0v2H9V3a1 1 0 0 0-2 0v2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 0 0 0 2-2V7a2 0 0 0-2-2zM6 19V9h12v10H6zm3-7h2v5H9v-5zm4-3h2v8h-2V9z"></path></svg></button>
              <button class="tb" onclick="toggleEmoji('home')" title="表情"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM8.5 9a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-8 6c.6.8 1.6 1.5 3 1.5s2.4-.7 3-1.5l-1-.7c-.3.4-1 .8-2 .8s-1.7-.4-2-.8l-1 .7z"></path></svg></button>
              <button class="tb" onclick="openScheduleModal()" title="安排"><svg viewBox="0 0 24 24"><path d="M7 11h2v2H7v-2zm4 0h2v2h-2v-2zm4 0h2v2h-2v-2zM19 4h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9 2-2-2zm0 16H5V9h14v11z"></path></svg></button>
              <button class="tb" onclick="openLocationModal()" title="位置"><svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"></path></svg></button>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <button class="tb reply-scope-btn" onclick="toggleReplyScope()" title="所有人可以回复">
                <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM8.46 14.45l-1.36-.62c.28-.61.41-1.24.4-1.86-.02-1.47-.75-3-1.06-3.38.67-.34 3-1.35 5.6-.33 3.35 1.34 3.58 5.01 3.58 5.74H8.46z"></path></svg>
                <span style="font-size:13px;font-weight:600;color:var(--accent);margin-left:4px">所有人可以回复</span>
              </button>
              <span id="homeCharCount" style="font-size:13px;color:var(--text2);display:none;min-width:28px;text-align:right"></span>
              <button class="pb" id="homePostBtn" disabled onclick="homePost()">发帖</button>
            </div>
          </div>
          <div class="emoji-picker" id="homeEmojiPicker"></div>
          <div class="gif-picker" id="homeGifPicker">
            <input class="gif-search" placeholder="搜索 GIF" oninput="filterGifs(this.value,'homeGifGrid')">
            <div class="gif-grid" id="homeGifGrid"></div>
          </div>
        </div>
      </div>` : `
      <div class="compose" style="cursor:pointer;padding:16px;display:flex;align-items:center;justify-content:space-between" onclick="openAuthModal()">
        <span style="font-size:20px;color:var(--text2)">有什么新鲜事？</span>
        <button class="abtn" style="width:auto;padding:10px 20px;font-size:15px;pointer-events:none">发帖</button>
      </div>`}
      <div id="homeFeed">${forYouActive ? renderForYouFeed() : renderFollowingFeed()}</div>
    </div>
  `;
  initEmojiPicker();
  initHomeEmojiPicker();
  // 渲染 GIF 网格（避免在 innerHTML 模板里访问 GIF_DATA）
  if(isLoggedIn() && typeof GIF_DATA !== 'undefined'){
    const grid = document.getElementById('homeGifGrid');
    if(grid) renderGifGrid(GIF_DATA, grid);
  }
}

function renderPromoCard(){
  return `
    <div class="tweet" style="cursor:default">
      <div style="padding:0 16px 4px 52px;font-size:13px;color:var(--text2);display:flex;align-items:center;gap:6px">
        <svg width="14" height="14" fill="var(--text2)" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm2.07-7.75l-.9.92C12.45 11.9 12 13.5 12 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg>
        <span>推广内容</span>
      </div>
      <div style="display:flex;gap:12px;padding:0 16px 12px">
        <div style="width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#1a73e8,#4285f4);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#fff;flex-shrink:0">IB</div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-weight:700;font-size:15px">盈透证券</span>
            <span style="color:var(--text2);font-size:15px">@IBKR</span>
            <span style="color:var(--text2);font-size:15px">· 赞助</span>
          </div>
          <div style="margin-top:4px;font-size:15px;line-height:1.6">选择盈透证券，全球交易一站式服务<br>立即注册，享受免费试用！</div>
          <div style="margin-top:8px;padding:12px;border:1px solid var(--border);border-radius:12px">
            <div style="font-size:14px;color:var(--text2)">盈透证券香港有限公司受香港证监会监管。投资有风险，入市需谨慎。</div>
            <div style="margin-top:4px;font-size:13px;color:var(--text2)">来自 interactivebrokers.com.hk</div>
          </div>
          <div class="tactions" style="margin-top:12px">
            <button class="ab"><svg viewBox="0 0 24 24"><path d="M1.751 10c0-1.381 1.119-2.5 2.5-2.5h15c1.381 0 2.5 1.119 2.5 2.5v13c0 1.381-1.119 2.5-2.5 2.5h-15c-1.381 0-2.5-1.119-2.5-2.5v-13z"/></svg><span class="ac">12</span></button>
            <button class="ab"><svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88z"/></svg><span class="ac">9</span></button>
            <button class="ab"><svg viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91z"/></svg><span class="ac">182</span></button>
            <button class="ab"><svg viewBox="0 0 24 24"><path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z"/></svg><span class="ac">408万</span></button>
          </div>
        </div>
      </div>
    </div>`;
}

function renderForYouFeed(){
  const promoted = renderPromoCard();

  // 如果 API 可用，异步加载（Django 用 session cookie，不需要 _apiUser）
  if(typeof PostsAPI !== 'undefined'){
    loadForYouFromAPI();
    return promoted + '<div id="apiLoading">' + renderSkeleton(3) + '</div>';
  }

  // 回退：使用本地 DB 数据
  const muted = DB.mutedUsers || [];
  const blocked = DB.blockedUsers || [];
  const visibleTweets = DB.tweets.filter(t => !muted.includes(t.handle) && !blocked.includes(t.handle));
  visibleTweets.sort((a,b)=> (b.createdAt||0) - (a.createdAt||0));
  const start = 0;
  const end = (state.homePage + 1) * state.homePageSize;
  const pageTweets = visibleTweets.slice(start, end);
  state.homeHasMore = end < visibleTweets.length;
  return promoted + pageTweets.map(t=>renderTweet(t)).join('') + renderLoadMoreBtn('home');
}

// 从 API 加载帖子
async function loadForYouFromAPI(){
  try {
    const data = await PostsAPI.list(state.homePage, state.homePageSize);
    const feed = document.getElementById('homeFeed');
    if(!feed) return;
    const promoted = renderPromoCard();
    // PostsAPI.list 已通过 formatPost 转换为前端格式，直接使用
    const tweets = data.posts;
    state.homeHasMore = data.hasMore;
    feed.innerHTML = promoted + tweets.map(t=>renderTweet(t)).join('') + (data.hasMore ? renderLoadMoreBtn('home') : '');
    initEmojiPicker();
    initHomeEmojiPicker();
  } catch(err) {
    console.error('[言] API 加载失败:', err.message);
    const feed = document.getElementById('homeFeed');
    if(feed) {
      feed.innerHTML = '<div class="empty-state"><h3>加载失败</h3><p>' + err.message + '</p></div>';
    }
  }
}

function renderFollowingFeed(){
  var me = isLoggedIn() ? currentUser() : null;
  if(!me) return '<div class="empty-state"><h3>请先登录</h3><p>登录后查看关注用户的动态</p></div>';
  setTimeout(function(){
    var wrap = document.getElementById('followingFeedWrap');
    if(!wrap) return;
    PostsAPI.list(0, 20).then(function(data){
      var posts = (data && data.posts) || [];
      if(posts.length > 0){
        wrap.innerHTML = posts.map(function(t){ return renderTweet(t); }).join('');
      } else {
        wrap.innerHTML = '<div class="empty-state"><h3>还没有内容</h3><p>关注更多用户，在这里看到他们的帖子</p></div>';
      }
    }).catch(function(){
      wrap.innerHTML = '<div class="empty-state"><h3>还没有内容</h3><p>关注更多用户，在这里看到他们的帖子</p></div>';
    });
  }, 0);
  return '<div id="followingFeedWrap"><div style="padding:32px;text-align:center;color:var(--text2)">加载中...</div></div>';
}

// 加载更多按钮渲染
function renderLoadMoreBtn(type){
  if(type === 'home'){
    if(!state.homeHasMore) return '<div class="load-more-container"><div style="color:var(--text2);font-size:14px;padding:16px">已加载全部内容</div></div>';
    return `<div class="load-more-container" id="homeLoadMore">
      <button class="load-more-btn" onclick="loadMoreHome()">
        <span>加载更多</span>
      </button>
    </div>`;
  }
  return '';
}

// 加载更多首页内容
async function loadMoreHome(){
  const container = document.getElementById('homeLoadMore');
  if(container){
    container.innerHTML = '<div class="loading-more"><div class="load-spinner"></div>加载中...</div>';
  }

  state.homePage++;

  // API 模式（Django 用 session cookie，不需要 _apiUser）
  if(typeof PostsAPI !== 'undefined'){
    try {
      const data = await PostsAPI.list(state.homePage, state.homePageSize);
      // PostsAPI.list 已通过 formatPost 转换为前端格式，直接使用
      const newTweets = data.posts;
      state.homeHasMore = data.hasMore;
      const feed = document.getElementById('homeFeed');
      if(feed){
        // 追加到现有内容后面
        const loadMoreContainer = feed.querySelector('.load-more-container');
        const newHtml = newTweets.map(t=>renderTweet(t)).join('');
        if(loadMoreContainer){
          loadMoreContainer.insertAdjacentHTML('beforebegin', newHtml);
          if(!data.hasMore){
            loadMoreContainer.innerHTML = '<div style="color:var(--text2);font-size:14px;padding:16px">已加载全部内容</div>';
          } else {
            loadMoreContainer.outerHTML = renderLoadMoreBtn('home');
          }
        }
        initEmojiPicker();
      }
      return;
    } catch(err) {
      console.warn('[言] API 加载更多失败:', err.message);
    }
  }

  // 本地回退
  setTimeout(()=>{
    const itemsPerPage = state.homePageSize;
    const totalToShow = (state.homePage + 1) * itemsPerPage;
    const pageTweets = DB.tweets.slice(0, totalToShow);
    state.homeHasMore = totalToShow < DB.tweets.length;

    const feed = document.getElementById('homeFeed');
    if(feed){
      const promotedHTML = renderPromoCard();

      const allTweetsHTML = pageTweets.map(t=>renderTweet(t)).join('');
      const loadMoreHTML = renderLoadMoreBtn('home');
      feed.innerHTML = promotedHTML + allTweetsHTML + loadMoreHTML;
      initEmojiPicker();
    }
  }, 500);
}

function switchHomeTab(tab){
  state.homeTab = tab;
  state.homePage = 0;
  state.homeHasMore = true;
  renderHome();
}
function updateComposeBtn(){
  const v = document.getElementById('homeCompose').value.trim();
  const btn = document.getElementById('homePostBtn');
  const hasMedia = state.composeMedia && state.composeMedia.length > 0;
  btn.disabled = (v.length === 0 && !hasMedia) || document.getElementById('homeCompose').value.length > 500;
}
// 字数计数器（通用）
function updateCharCount(textareaId, countId){
  const ta = document.getElementById(textareaId);
  const counter = document.getElementById(countId);
  if(!ta || !counter) return;
  const len = ta.value.length;
  const limit = 500;
  const remaining = limit - len;
  if(len > 0){
    counter.style.display = 'inline';
    counter.textContent = remaining;
    counter.style.color = remaining < 0 ? '#f4212e' : remaining < 50 ? '#f7a11c' : 'var(--text2)';
  } else {
    counter.style.display = 'none';
  }
}
async function homePost(){
  if(!requireLogin()) return;
  const ta = document.getElementById('homeCompose');
  const btn = document.getElementById('homePostBtn');
  if(!ta || !btn) return;
  const v = ta.value.trim();
  const hasMedia = state.composeMedia && state.composeMedia.length > 0;
  if(!v && !hasMedia) return;

  btn.disabled = true;
  btn.textContent = '发送中...';

  const u = currentUser() || {};

  // 尝试 API 发帖
  if(typeof PostsAPI !== 'undefined'){
    try {
      const media = (state.composeMedia||[]).map(m=>({url:m.url}));
      var newPost;
      if(media.length > 0){
        newPost = await PostsAPI.createWithMedia(v, state.composeMedia, state.selectedLocation);
      } else {
        newPost = await PostsAPI.create(v, media, state.selectedLocation);
      }
      // PostsAPI.create 已经通过 formatPost 转换格式
      const t = {
        id: newPost.id,
        name: newPost.name || u.name,
        handle: newPost.handle || u.handle,
        verified: !!newPost.verified,
        time: '刚刚',
        createdAt: Date.now(),
        text: newPost.text || v,
        avatar: ((newPost.name||u.name||'用')).slice(0,1),
        avatarBg: newPost.avatarBg || u.avatarBg || 'linear-gradient(135deg,#667eea,#764ba2)',
        avatarUrl: newPost.avatarUrl || null,
        likes: 0, retweets: 0, replies: 0, views: '0',
        liked: false, retweeted: false, bookmarked: false,
        media: newPost.media || []
      };
      prependTweetToFeed(t);
      ta.value = '';
      btn.disabled = false;
      btn.textContent = '发帖';
      clearComposeMedia();
      state.selectedLocation = null;
      const locTag = document.getElementById('selectedLocationTag'); if(locTag) locTag.remove();
      return;
    } catch(err) {
      console.error('[言] API 发帖失败:', err.message);
      showToast('发帖失败: ' + err.message, 'error');
      btn.disabled = false;
      btn.textContent = '发帖';
      return;
    }
  }

  // API 不可用
  showToast('服务器连接失败，无法发帖', 'error');
  btn.disabled = false;
  btn.textContent = '发帖';
  return;

  // (以下本地代码已废弃)
  const viewsOptions=['15','28','47','89','124','203'];
  const t = {id:Date.now(),name:u.name||'用户',handle:u.handle||'@user',verified:u.verified||false,time:"刚刚",createdAt:Date.now(),text:v,avatar:(u.name||'用').slice(0,1),avatarBg:u.avatarBg||"linear-gradient(135deg,#667eea,#764ba2)",likes:0,retweets:0,replies:0,views:viewsOptions[Math.floor(Math.random()*viewsOptions.length)],liked:false,retweeted:false,bookmarked:false};
  if(state.composeMedia && state.composeMedia.length > 0){
    t.media = state.composeMedia.map(m=>({url:m.url}));
  }
  if(state.selectedLocation){
    t.location = state.selectedLocation;
  }
  DB.tweets.unshift(t);
  u.posts = (u.posts||0) + 1;
  try {
    const allUsers = JSON.parse(localStorage.getItem('yan_auth_users')||'{}');
    if(allUsers[u.identifier]){ allUsers[u.identifier].posts = u.posts; localStorage.setItem('yan_auth_users', JSON.stringify(allUsers)); }
    setSession(u);
  } catch(e) { console.warn('localStorage 写入失败', e); }
  LS.save();
  ta.value = '';
  btn.disabled = true;
  btn.textContent = '发帖';
  clearComposeMedia();
  state.selectedLocation = null;
  const locTag = document.getElementById('selectedLocationTag'); if(locTag) locTag.remove();
  state.homePage = 0;
  state.homeHasMore = true;
  prependTweetToFeed(t);
}

// 将新帖插入 feed 顶部（增量更新，避免全量 renderHome）
function prependTweetToFeed(tweet){
  const feed = document.getElementById('homeFeed');
  if(!feed) return;
  // 移除"已加载全部内容"提示（如果有）
  const endMarker = feed.querySelector('.load-more-container');
  // 插入新帖
  const tweetHtml = renderTweet(tweet);
  if(endMarker){
    endMarker.insertAdjacentHTML('beforebegin', tweetHtml);
  } else {
    feed.insertAdjacentHTML('afterbegin', tweetHtml);
  }
  // 重新初始化 emoji picker
  initEmojiPicker();
  // 滚动到顶部看新帖
  window.scrollTo(0, 0);
}

// ===== LOCALSTORAGE 持久化 =====
// 为静态示例帖子计算 createdAt 时间戳（仅首次，不覆盖已有时间戳）
function fixStaticTweetTimes(){
  const now = Date.now();
  const timeMap = {
    '2小时': now - 2*3600000,
    '4小时': now - 4*3600000,
    '6小时': now - 6*3600000,
    '8小时': now - 8*3600000,
    '10小时': now - 10*3600000,
    '12小时': now - 12*3600000,
    '14小时': now - 14*3600000,
    '16小时': now - 16*3600000,
    '18小时': now - 18*3600000,
    '20小时': now - 20*3600000,
    '22小时': now - 22*3600000,
    '1天前': now - 24*3600000,
    '2天前': now - 48*3600000,
    '3天前': now - 72*3600000,
    '4天前': now - 96*3600000,
    '5天前': now - 120*3600000,
    '6天前': now - 144*3600000,
    '7天前': now - 168*3600000,
    '1周前': now - 7*86400000
  };
  // 处理月份格式
  const monthMap = {};
  for(let m=1;m<=6;m++){
    const d = new Date(now);
    d.setMonth(d.getMonth()-m);
    monthMap[(d.getMonth()+1)+'月'+(d.getDate())+'日'] = d.getTime();
  }
  Object.assign(timeMap, monthMap);
  
  DB.tweets.forEach(t => {
    if(!t.createdAt && t.time && timeMap[t.time]){
      t.createdAt = timeMap[t.time];
    }
  });
}

const LS = {
  KEY: 'yan_data_v2',
  save(){
    const safeTweets = this._buildSafeTweets();
    const tweetStates = this._buildTweetStates();
    const data = {
      _v: 2,
      tweetStates,
      bookmarks: DB.bookmarks,
      replies: DB.replies,
      following: DB.following,
      followers: DB.followers,
      notifications: (DB.notifications || []).slice(0, 30),
      messages: this._buildSafeMessages(),
      mutedUsers: DB.mutedUsers,
      blockedUsers: DB.blockedUsers,
      communities: (COMMUNITIES_DATA || []).map(c => ({id:c.id, joined:c.joined})),
      adsData: ADS_DATA,
      spacesData: SPACES_DATA,
      userTweets: safeTweets,
      searchHistory: (state.searchHistory || []).slice(0, 10)
    };
    // 直写备份 key：确保用户帖子绝不会因主 key 损坏而丢失
    try {
      localStorage.setItem('yan_utweets_bak', JSON.stringify(safeTweets));
    } catch(e) { /* 备份失败不阻塞主流程 */ }
    this._saveWithFallbacks(data, safeTweets, tweetStates);
  },
  _buildSafeTweets(){
    return DB.tweets.filter(t => t.id > 1e10).map(t => {
      const copy = {...t};
      if(copy.media && copy.media.length > 0){
        // 保留媒体记录，但将 base64 dataUrl 替换为标记（防止撑爆存储）
        copy.media = copy.media.map(m => {
          if(m.url && m.url.startsWith('data:')) return { _isLocalImg: true };
          return m;
        });
        copy._hadMedia = true;
      }
      return copy;
    });
  },
  _buildTweetStates(){
    return DB.tweets
      .filter(t => t.liked || t.retweeted || t.bookmarked || t.pinned ||
                   t.retweets > 0 || t.likes > 0 || t.replies > 0 ||
                   (t.poll && t.poll.voted !== undefined && t.poll.voted !== null))
      .map(t => ({
        id: t.id, liked: t.liked, retweeted: t.retweeted, bookmarked: t.bookmarked,
        retweets: t.retweets, likes: t.likes, replies: t.replies, pinned: t.pinned,
        poll: t.poll ? { voted: t.poll.voted, options: t.poll.options } : undefined
      }));
  },
  _buildSafeMessages(){
    return (DB.messages || []).map(m => {
      const copy = {...m};
      if(copy.messages && copy.messages.length > 50) copy.messages = copy.messages.slice(-50);
      return copy;
    });
  },
  _saveWithFallbacks(data, safeTweets, tweetStates){
    try {
      const json = JSON.stringify(data);
      localStorage.setItem(LS.KEY, json);
      console.log('[言] LS.save() 成功，数据大小:', (json.length / 1024).toFixed(1) + 'KB, userTweets:', safeTweets.length, '条');
    } catch(e) {
      LS._handleSaveError(e, safeTweets, tweetStates);
    }
  },
  _handleSaveError(e, safeTweets, tweetStates){
    console.error('[言] LS.save() 失败:', e.message, e.name);
    // 任何错误都尝试降级保存，不限于 QuotaExceededError
    // 例如 TypeError (JSON.stringify 循环引用) 也会导致主保存失败
    LS._tryMinimalSave(safeTweets, tweetStates);
  },
  _tryMinimalSave(safeTweets, tweetStates){
    try {
      const minimal = { _v:2, tweetStates, bookmarks: DB.bookmarks, userTweets: safeTweets };
      localStorage.setItem(LS.KEY, JSON.stringify(minimal));
      console.warn('[言] LS.save() 配额超限，已用精简模式保存');
      showToast('存储空间紧张，已开启精简模式', 3000);
    } catch(e2) {
      LS._tryUltraMinimalSave(safeTweets);
    }
  },
  _tryUltraMinimalSave(safeTweets){
    try {
      const ultraMin = {
        _v: 2,
        userTweets: safeTweets.map(t => ({
          id: t.id, name: t.name, handle: t.handle, verified: t.verified,
          text: t.text, time: t.time, createdAt: t.createdAt,
          avatar: t.avatar, avatarBg: t.avatarBg,
          likes: t.likes, retweets: t.retweets, replies: t.replies,
          views: t.views, liked: t.liked, bookmarked: t.bookmarked,
          location: t.location
        }))
      };
      localStorage.setItem(LS.KEY, JSON.stringify(ultraMin));
      console.warn('[言] LS.save() 极限精简模式，仅保留用户帖子文本');
      showToast('存储空间紧张，仅保存了核心数据', 3000);
    } catch(e3) {
      console.error('[言] LS.save() 全部失败，localStorage 可能已满');
      showToast('存储空间不足，部分数据可能无法保存', 4000);
    }
  },
  load(){
    try{
      const raw = localStorage.getItem(LS.KEY);
      if(!raw) return null;
      const d = JSON.parse(raw);
      if(!d._v || d._v < 2) return null;
      console.log('[言] LS.load() 成功，userTweets:', (d.userTweets?.length||0) + '条，tweetStates:', (d.tweetStates?.length||0) + '条');
      return d;
    }catch(e){
      console.error('[言] LS.load() 失败:', e.message);
      return null;
    }
  },
  clear(){ try{ localStorage.removeItem(LS.KEY); localStorage.removeItem('yan_data_v1'); localStorage.removeItem('yan_utweets_bak'); }catch(e){} }
};

// 启动时加载持久化数据
(function loadPersistedData(){
  // 为静态帖子补充动态时间戳
  fixStaticTweetTimes();
  
  // 清除旧版本缓存
  try{ localStorage.removeItem('yan_data_v1'); }catch(e){}

  const saved = LS.load();
  if(saved){
    // 【先】把用户自己发的新帖追加进去（必须先于 tweetStates 合并）
    // 注意：userTweets 已按发帖顺序降序排列（最新在前），需要反向 unshift 保持正确顺序
    let utweets = saved.userTweets;
    // 主 key 没有 userTweets？尝试备份 key 恢复
    if(!utweets || utweets.length === 0){
      try {
        const bak = localStorage.getItem('yan_utweets_bak');
        if(bak){ utweets = JSON.parse(bak); console.log('[言] 从备份恢复了 '+utweets.length+' 条用户帖子'); }
      } catch(e){}
    }
    if(utweets && utweets.length > 0){
      const toInsert = utweets.filter(ut => !DB.tweets.find(x=>x.id===ut.id));
      // 从旧到新依次 unshift，确保最新帖子在最前面
      for(let i = toInsert.length - 1; i >= 0; i--){
        DB.tweets.unshift(toInsert[i]);
      }
      console.log('[言] 已恢复 '+toInsert.length+' 条用户帖子');
    }
    // 【后】把用户互动状态合并回 db.js 的帖子（现在 DB.tweets 已包含用户新帖）
    if(saved.tweetStates){
      let matched = 0, unmatched = 0;
      saved.tweetStates.forEach(s=>{
        const t = DB.tweets.find(x=>x.id===s.id);
        if(t){
          matched++;
          t.liked = s.liked;
          t.retweeted = s.retweeted;
          t.bookmarked = s.bookmarked;
          t.retweets = s.retweets;
          t.likes = s.likes;
          t.replies = s.replies;
          if(s.pinned) t.pinned = s.pinned;
          if(s.poll && t.poll){ t.poll.voted = s.poll.voted; t.poll.options = s.poll.options; }
        } else {
          unmatched++;
        }
      });
      console.log('[言] tweetStates 合并完成，匹配:'+matched+', 未匹配:'+unmatched);
    }
    if(saved.bookmarks) DB.bookmarks = saved.bookmarks;
    if(saved.replies) DB.replies = saved.replies;
    if(saved.following) DB.following = saved.following;
    if(saved.followers) DB.followers = saved.followers;
    if(saved.notifications) DB.notifications = saved.notifications;
    if(saved.messages) DB.messages = saved.messages;
    if(saved.mutedUsers) DB.mutedUsers = saved.mutedUsers;
    if(saved.blockedUsers) DB.blockedUsers = saved.blockedUsers;
    if(saved.searchHistory) state.searchHistory = saved.searchHistory;
    else {
      // 兼容旧版单独存储
      try {
        const sh = localStorage.getItem('yan_search_history');
        if(sh) state.searchHistory = JSON.parse(sh);
      } catch(e){}
    }
    if(saved.communities) saved.communities.forEach(sc => {
      const c = COMMUNITIES_DATA.find(x => x.id === sc.id);
      if(c) c.joined = sc.joined;
    });
    if(saved.adsData) { ADS_DATA.length = 0; ADS_DATA.push(...saved.adsData); }
    if(saved.spacesData) { SPACES_DATA.length = 0; SPACES_DATA.push(...saved.spacesData); }
    console.log('[言] v2 数据加载完成');
  }
})();

// 重置数据（清除 localStorage，刷新恢复默认）
function resetData(){
  LS.clear();
  location.reload();
}

// ===== SIDEBAR TREND FILTER =====
const TREND_DATA = {
  all: [
    {cat:'科技 · 趋势', name:'#AI大模型', count:'12.3万 条帖子'},
    {cat:'娱乐 · 趋势', name:'#新剧热播', count:'9.8万 条帖子'},
    {cat:'体育 · 趋势', name:'#世界杯预选赛', count:'7.2万 条帖子'},
    {cat:'财经 · 趋势', name:'#A股行情', count:'5.6万 条帖子'},
    {cat:'科技 · 趋势', name:'#开源项目', count:'4.3万 条帖子'}
  ],
  tech: [
    {cat:'科技 · 趋势', name:'#AI大模型', count:'12.3万 条帖子'},
    {cat:'科技 · 趋势', name:'#开源项目', count:'4.3万 条帖子'},
    {cat:'科技 · 趋势', name:'#编程语言', count:'3.1万 条帖子'},
    {cat:'科技 · 趋势', name:'#云计算', count:'2.8万 条帖子'},
    {cat:'科技 · 趋势', name:'#量子计算', count:'1.9万 条帖子'}
  ],
  ent: [
    {cat:'娱乐 · 趋势', name:'#新剧热播', count:'9.8万 条帖子'},
    {cat:'娱乐 · 趋势', name:'#演唱会', count:'6.5万 条帖子'},
    {cat:'娱乐 · 趋势', name:'#电影上映', count:'5.2万 条帖子'},
    {cat:'娱乐 · 趋势', name:'#综艺', count:'4.1万 条帖子'},
    {cat:'娱乐 · 趋势', name:'#游戏', count:'3.7万 条帖子'}
  ],
  sport: [
    {cat:'体育 · 趋势', name:'#世界杯预选赛', count:'7.2万 条帖子'},
    {cat:'体育 · 趋势', name:'#NBA季后赛', count:'5.9万 条帖子'},
    {cat:'体育 · 趋势', name:'#欧冠', count:'4.6万 条帖子'},
    {cat:'体育 · 趋势', name:'#奥运', count:'3.8万 条帖子'},
    {cat:'体育 · 趋势', name:'#马拉松', count:'2.3万 条帖子'}
  ],
  fin: [
    {cat:'财经 · 趋势', name:'#A股行情', count:'5.6万 条帖子'},
    {cat:'财经 · 趋势', name:'#加密货币', count:'4.4万 条帖子'},
    {cat:'财经 · 趋势', name:'#美股收盘', count:'3.9万 条帖子'},
    {cat:'财经 · 趋势', name:'#房产', count:'3.2万 条帖子'},
    {cat:'财经 · 趋势', name:'#基金净值', count:'2.5万 条帖子'}
  ]
};

function filterTrends(cat){
  document.querySelectorAll('.trend-tab').forEach(t => t.classList.remove('active'));
  document.querySelector('.trend-tab[data-cat="'+cat+'"]').classList.add('active');
  const list = TREND_DATA[cat] || TREND_DATA.all;
  const html = list.map(t => '<div class="trend-item" onclick="navigate(\'topic\',\''+t.name.replace('#','')+'\')" ><div style="display:flex;justify-content:space-between"><span class="tm">'+t.cat+'</span><span style="color:var(--text2)">···</span></div><div class="tn2">'+t.name+'</div><div class="tc">'+t.count+'</div></div>').join('');
  document.getElementById('trendList').innerHTML = html;
}

// ===== EXPLORE PAGE =====
function renderExplore(){
  const main = document.getElementById('mainContent');
  const tab = state.exploreTab;
  const tabs = [
    {key:'foryou',label:'为你推荐'},
    {key:'trending',label:'热门'},
    {key:'news',label:'新闻'},
    {key:'sports',label:'体育'},
    {key:'entertainment',label:'娱乐'}
  ];
  let trends = getTrendsByTab(tab);
  let content = '';
  
  if(tab==='foryou'){
    // 为你推荐：热门推文
    content = DB.tweets.slice(0,6).map(t=>renderTweet(t)).join('');
  } else if(tab==='trending'){
    // 热门趋势列表
    content = trends.map(t=>renderTrendItem(t)).join('');
  } else if(tab==='news'){
    // 新闻：带图标的卡片
    content = `
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">科技 · 今日要闻</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">ChatGPT 发布重大更新：新增多模态交互能力</div>
        <div style="font-size:14px;color:var(--text2);line-height:1.5">OpenAI 宣布 ChatGPT 将支持语音、图像和视频交互，用户可以更自然地与 AI 对话...</div>
      </div>
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">财经 · 实时</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">A股三大指数集体上涨，沪指重返 3400 点</div>
        <div style="font-size:14px;color:var(--text2);line-height:1.5">今日开盘后，A股市场表现强劲，科技股和新能源板块领涨...</div>
      </div>
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">国际 · 刚刚</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">联合国气候峰会达成历史性协议</div>
        <div style="font-size:14px;color:var(--text2);line-height:1.5">各国代表在峰会上承诺减少碳排放，共同应对气候变化挑战...</div>
      </div>
    `;
  } else if(tab==='sports'){
    content = `
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">足球 · 世界杯预选赛</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">中国男足 3:1 战胜对手，成功晋级世界杯！</div>
        <div style="display:flex;align-items:center;gap:12px;font-size:14px;color:var(--text2)">
          <span>12.3万 讨论</span><span>8.9万 关注</span>
        </div>
      </div>
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">NBA · 季后赛</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">湖人队横扫太阳队，晋级西部决赛</div>
        <div style="display:flex;align-items:center;gap:12px;font-size:14px;color:var(--text2)">
          <span>5.6万 讨论</span><span>3.2万 关注</span>
        </div>
      </div>
    `;
  } else if(tab==='entertainment'){
    content = `
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">电影 · 热门</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">《阿凡达3》定档明年春节，全球首映礼阵容曝光</div>
        <div style="font-size:14px;color:var(--text2);line-height:1.5">詹姆斯·卡梅隆携主演亮相发布会，透露续集将带来前所未有的视觉体验...</div>
      </div>
      <div style="padding:16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('trending')">
        <div style="font-size:13px;color:var(--text2);margin-bottom:8px">音乐 · 新歌</div>
        <div style="font-size:17px;font-weight:800;line-height:1.4;margin-bottom:8px">周杰伦新专辑《最伟大的作品2》正式发布</div>
        <div style="font-size:14px;color:var(--text2);line-height:1.5">暌违六年，周杰伦携新专辑回归，首日销量突破百万...</div>
      </div>
    `;
  }
  
  main.innerHTML = `
    <div class="ct" style="position:sticky;top:0;z-index:10;background:var(--bg)">
      <div style="padding:8px 16px">
        <div class="sbw" style="width:100%">
          <svg viewBox="0 0 24 24"><path d="M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904 1.178-1.177 1.904-2.801 1.904-4.596 0-3.59-2.91-6.5-6.5-6.5z"/></svg>
          <input class="sin" id="exploreSearchInput" placeholder="搜索" onkeydown="if(event.key==='Enter'&&this.value.trim())searchExplore(this.value.trim())" oninput="handleExploreLiveSearch(this.value)">
        </div>
      </div>
      <div class="explore-tabs-inner" style="padding:0 8px;border-bottom:1px solid var(--border)">
        ${tabs.map(t=>`<div class="explore-tab ${tab===t.key?'active':''}" onclick="switchExploreTab('${t.key}')">${t.label}</div>`).join('')}
      </div>
    </div>
    <div>
      ${content}
    </div>
  `;
}
function getTrendsByTab(tab){
  const allTrends = [
    {cat:'科技 · 趋势',name:'#Automation',posts:'23.4万'},
    {cat:'',name:'Freedom',region:'中国香港'},
    {cat:'',name:'#Peatwasu',posts:'12.1万'},
    {cat:'',name:'Starship',region:'全球'},
    {cat:'',name:'#InterLink',posts:'8.9万'},
    {cat:'科技 · 趋势',name:'#AI大模型',posts:'12.3万'},
    {cat:'娱乐 · 趋势',name:'#新剧热播',posts:'9.8万'},
    {cat:'体育 · 趋势',name:'#世界杯预选赛',posts:'7.2万'},
    {cat:'财经 · 趋势',name:'#A股行情',posts:'5.6万'},
    {cat:'科技 · 趋势',name:'#开源项目',posts:'4.3万'},
    {cat:'科技 · 趋势',name:'native mcp',posts:'3.8万'},
    {cat:'',name:'Excellent',region:'全球'},
    {cat:'',name:'Shanghai',region:'中国'},
    {cat:'科技 · 趋势',name:'#ChatGPT5',posts:'15.6万'},
    {cat:'娱乐 · 趋势',name:'#演唱会',posts:'6.7万'},
    {cat:'财经 · 趋势',name:'#比特币',posts:'4.2万'},
    {cat:'体育 · 趋势',name:'#NBA季后赛',posts:'3.9万'},
    {cat:'科技 · 趋势',name:'#SpaceX',posts:'2.8万'}
  ];
  if(tab==='news') return allTrends.filter(t=>t.name.includes('AI')||t.name.includes('ChatGPT')||t.name.includes('mcp'));
  if(tab==='sports') return allTrends.filter(t=>t.name.includes('世界杯')||t.name.includes('NBA'));
  if(tab==='entertainment') return allTrends.filter(t=>t.name.includes('演唱会')||t.name.includes('剧'));
  if(tab==='trending') return allTrends.slice(0, 12);
  return allTrends;
}
function renderTrendItem(t){
  const topLine = t.cat ? `<div class="explore-trend-cat">${t.cat}</div>` : (t.region ? `<div class="explore-trend-cat">${t.region}</div>` : '');
  const postsLine = t.posts ? `<div class="explore-trend-cat">${t.posts} 条帖子</div>` : '';
  return `
    <div class="explore-trend-item" onclick="navigate('topic','${t.name.replace('#','')}')">
      <div class="explore-trend-info">
        ${topLine}
        <div class="explore-trend-name">${t.name}</div>
        ${postsLine}
      </div>
      <button class="explore-trend-more" onclick="event.stopPropagation()">
        <svg viewBox="0 0 24 24"><path d="M3 12c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm9 2c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/></svg>
      </button>
    </div>`;
}
function switchExploreTab(tab){
  state.exploreTab = tab;
  renderExplore();
}
function switchExploreFilter(el,cat){
  document.querySelectorAll('.explore-filter').forEach(f=>f.classList.remove('active'));
  el.classList.add('active');
}
function searchExplore(q){
  if(!q) return;
  navigate('search',q);
}

// ===== NOTIFICATIONS =====
function renderNotifications(){
  const main = document.getElementById('mainContent');
  state.notifCount = 0;
  const nb = document.getElementById('notif-badge');
  if(nb){ nb.querySelector('.b').style.display = 'none'; }
  const tab = state.notifTab;
  const allActive = tab==='all'?'active':'';
  const menActive = tab==='mentions'?'active':'';
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="justify-content:space-between">
        <div class="page-title">通知</div>
        <div style="display:flex;align-items:center;gap:8px">
          <button class="back-btn" style="display:flex" onclick="openNotifSettings()" title="设置">
          <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58z"/></svg>
        </button>
      </div>
      <div class="tab-row" style="border-bottom:none">
        <div class="tab ${allActive}" onclick="switchNotifTab('all')">全部</div>
        <div class="tab ${menActive}" onclick="switchNotifTab('mentions')">提及</div>
      </div>
    </div>
    ${tab==='all'?renderPushNotifCard():''}
    <div id="notifContent"><div style="text-align:center;padding:40px;color:var(--text2)">加载中...</div></div>
  `;
  loadNotifications();
}

async function loadNotifications(){
  const area = document.getElementById('notifContent');
  if(!area) return;
  const tab = state.notifTab;
  try {
    if(typeof NotificationsAPI !== 'undefined'){
      const data = await NotificationsAPI.list();
      let notifs = data.notifications || data || [];
      if(tab==='mentions') notifs = notifs.filter(n=>n.type==='mention'||n.type==='reply');
      const hasUnread = notifs.some(n=>!n.is_read);
      // 渲染已读按钮
      if(hasUnread){
        const header = document.querySelector('.main-header');
        if(header){
          const btn = document.createElement('button');
          btn.className = 'back-btn';
          btn.style.cssText = 'display:flex;width:auto;padding:0 12px;border-radius:9999px;font-size:13px;font-weight:600;color:var(--accent);border:1px solid var(--border)';
          btn.textContent = '全部已读';
          btn.onclick = markAllNotificationsRead;
          header.querySelector('div[style]').prepend(btn);
        }
      }
      if(notifs.length === 0){
        area.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24"><path d="M19.993 9.042C19.48 5.017 16.054 2 11.996 2s-7.49 3.021-7.999 7.051L2.866 18H7.1c.463 2.282 2.481 4 4.9 4s4.437-1.718 4.9-4h4.236l-1.143-8.958z"/></svg><h3>暂无通知</h3><p>当有人与你互动时，你会在这里看到通知。</p></div>';
        return;
      }
      area.innerHTML = notifs.map(n=>{
        return renderAPINotifItem(n);
      }).join('');
      return;
    }
  } catch(e){
    console.error('Failed to load notifications:', e);
  }
  // 本地回退
  let n = DB.notifications;
  if(tab==='mentions') n = n.filter(x=>x.type==='mention'||x.type==='reply');
  if(n.length===0){
    area.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24"><path d="M19.993 9.042C19.48 5.017 16.054 2 11.996 2s-7.49 3.021-7.999 7.051L2.866 18H7.1c.463 2.282 2.481 4 4.9 4s4.437-1.718 4.9-4h4.236l-1.143-8.958z"/></svg><h3>暂无通知</h3><p>当有人与你互动时，你会在这里看到通知。</p></div>';
  } else {
    area.innerHTML = n.map(notif=>renderNotifItem(notif)).join('');
  }
}

function renderAPINotifItem(n){
  const typeIcons = {
    like: '<svg viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91z"/></svg>',
    follow: '<svg viewBox="0 0 24 24"><path d="M5.651 19h12.698c-.337-1.8-1.023-3.21-1.945-4.19C15.318 13.65 13.838 13 12 13s-3.317.65-4.404 1.81c-.922.98-1.608 2.39-1.945 4.19zM12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm11 5h-2v-2h-2v2h-2v2h2v2h2v-2h2v-2z"/></svg>',
    retweet: '<svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 14.12l-4.432-4.14 1.364-1.46 2.068 1.97V2h2v9.45l2.068-1.97 1.364 1.46-4.432 4.14z"/></svg>',
    reply: '<svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 7.501 3.858 7.501 7.501 0 3.808-2.851 7.091-6.056 7.765.005.099.01.197.01.297 0 1.68-1.072 2.96-2.584 3.063C11.51 21.954 11.013 22 10.5 22c-4.394 0-8.75-3.519-8.75-8.5 0-1.085.225-2.107.625-3.025-.001-.075-.014-.155-.014-.237C2.361 10 2.056 10 1.75 10z"/></svg>',
    mention: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>'
  };
  const iconHtml = typeIcons[n.type] || typeIcons.mention;
  const avatar = n.sender_avatar
    ? `<img src="${n.sender_avatar}" style="width:40px;height:40px;border-radius:50%;object-fit:cover" onerror="this.outerHTML='<div style=\\'width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#667eea,#764ba2);display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:16px\\'>${(n.sender_name||'?')[0].toUpperCase()}</div>'">`
    : `<div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#667eea,#764ba2);display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:16px">${(n.sender_name||'?')[0].toUpperCase()}</div>`;
  const actionText = {like:'赞了你的帖子',follow:'关注了你',retweet:'转发了你的帖子',reply:'回复了你',mention:'提及了你'};
  return `
    <div class="notif ${n.is_read?'':'unread'}" onclick="handleAPINotif(${n.id},'${n.type}',${n.post_id||'null'})">
      <div class="notif-layout">
        <div class="notif-icon-col">
          <div class="nicon ${n.type}">${iconHtml}</div>
          ${avatar}
        </div>
        <div class="nbody" style="padding-top:2px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span style="font-weight:700;font-size:15px">${escapeHtml(n.sender_name||'')}</span>
            <span style="color:var(--text2);font-size:15px">@${escapeHtml(n.sender_name||'')}</span>
            <span style="color:var(--text2);font-size:15px">· ${formatTime(n.created_at)}</span>
          </div>
          <div class="ntext">${actionText[n.type]||n.content||''}</div>
          ${n.post_content?`<div class="ntarget">${escapeHtml(n.post_content.slice(0,80))}</div>`:''}
        </div>
      </div>
    </div>`;
}

function handleAPINotif(id, type, postId){
  // 标记已读
  if(typeof NotificationsAPI !== 'undefined'){
    NotificationsAPI.markRead().catch(()=>{});
  }
  if(postId){
    navigate('post', postId);
  }
}

async function markAllNotificationsRead(){
  try {
    if(typeof NotificationsAPI !== 'undefined'){
      await NotificationsAPI.markRead();
    }
  } catch(e){}
  renderNotifications();
}
function showNotifFilterMenu(){
  body.innerHTML='<div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M19.993 9.042C19.48 5.017 16.054 2 11.996 2s-7.49 3.021-7.999 7.051L2.866 18H7.1c.463 2.282 2.481 4 4.9 4s4.437-1.718 4.9-4h4.236l-1.143-8.958z"/></svg> 所有通知</div><div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M5.651 19h12.698c-.337-1.8-1.023-3.21-1.945-4.19C15.318 13.65 13.838 13 12 13s-3.317.65-4.404 1.81c-.922.98-1.608 2.39-1.945 4.19z"/></svg> 新粉丝</div><div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91z"/></svg> 喜欢</div><div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88z"/></svg> 转帖</div><div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 7.501 3.858 7.501 7.501 0 3.808-2.851 7.091-6.056 7.765 .005.099.01.197.01.297 0 1.68-1.072 2.96-2.584 3.063C11.51 21.954 11.013 22 10.5 22c-4.394 0-8.75-3.519-8.75-8.5 0-1.085.225-2.107.625-3.025-.001-.075-.014-.155-.014-.237C2.361 10 2.056 10 1.75 10z"/></svg> 回复和提及</div><div class="d-divider"></div><div class="d-item" onclick="openNotifSettings()"><svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg> 通知设置</div>';
  document.getElementById('moreModal').classList.add('active');
}
function renderPushNotifCard(){
  return `
    <div class="push-notif-card" id="pushNotifCard">
      <button class="push-notif-close" onclick="document.getElementById('pushNotifCard').style.display='none'">
        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>
      <h3>推送通知</h3>
      <p>开启推送通知，不错过 言 上每一条正在发生的动态。</p>
      <button class="push-notif-btn" onclick="document.getElementById('pushNotifCard').style.display='none'">打开通知</button>
    </div>`;
}
function renderNotifItem(notif){
  const typeIcons = {
    like: `<svg viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91z"/></svg>`,
    follow: `<svg viewBox="0 0 24 24"><path d="M5.651 19h12.698c-.337-1.8-1.023-3.21-1.945-4.19C15.318 13.65 13.838 13 12 13s-3.317.65-4.404 1.81c-.922.98-1.608 2.39-1.945 4.19zM12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm11 5h-2v-2h-2v2h-2v2h2v2h2v-2h2v-2z"/></svg>`,
    retweet: `<svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 14.12l-4.432-4.14 1.364-1.46 2.068 1.97V2h2v9.45l2.068-1.97 1.364 1.46-4.432 4.14z"/></svg>`,
    reply: `<svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 7.501 3.858 7.501 7.501 0 3.808-2.851 7.091-6.056 7.765.005.099.01.197.01.297 0 1.68-1.072 2.96-2.584 3.063C11.51 21.954 11.013 22 10.5 22c-4.394 0-8.75-3.519-8.75-8.5 0-1.085.225-2.107.625-3.025-.001-.075-.014-.155-.014-.237C2.361 10 2.056 10 1.75 10z"/></svg>`,
    mention: `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>`
  };
  const iconClass = notif.type;
  const extraIcon = notif.extra?.icon==='star'?`<div class="nicon mention"><svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg></div>`:'';
  const avatars = notif.multi && notif.others ? `
    <div class="notif-avatars-multi">
      <div class="ta" style="background:${notif.avatarBg}">${notif.avatar}</div>
      ${notif.others.map(o=>`<div class="ta" style="background:${o.avatarBg}">${o.avatar}</div>`).join('')}
    </div>` : `
    <div class="ta" style="background:${notif.avatarBg};width:40px;height:40px;font-size:16px">${notif.avatar}</div>`;
  return `
    <div class="notif ${notif.unread?'unread':''}" onclick="handleNotif(${notif.id},'${notif.type}')">
      <div class="notif-layout">
        <div class="notif-icon-col">
          <div class="nicon ${iconClass}">${typeIcons[notif.type]||typeIcons.mention}</div>
          ${extraIcon}
          ${notif.type!=='follow'?avatars:''}
        </div>
        <div class="nbody" style="padding-top:2px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span style="font-weight:700;font-size:15px">${notif.name}</span>
            <span style="color:var(--text2);font-size:15px">${notif.handle}</span>
            <span style="color:var(--text2);font-size:15px">· ${formatTime(notif.createdAt||notif.time)}</span>
          </div>
          <div class="ntext">${notif.text}</div>
          ${notif.target?`<div class="ntarget">${notif.target}</div>`:''}
        </div>
      </div>
      <button class="notif-more" onclick="event.stopPropagation();openNotifMore(event)">
        <svg viewBox="0 0 24 24"><path d="M3 12c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm9 2c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 0c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/></svg>
      </button>
    </div>`;
}
function switchNotifTab(tab){
  state.notifTab = tab;
  renderNotifications();
}
function markAllNotificationsRead(){
  DB.notifications.forEach(n=>{ n.unread = false; });
  LS.save();
  renderNotifications();
}
function openNotifMore(e){
  e.stopPropagation();
  // 移除已有的菜单
  document.querySelectorAll('.notif-context-menu').forEach(m=>m.remove());
  const btn = e.currentTarget;
  const notifEl = btn.closest('.notif');
  if(!notifEl) return;
  // 从 onclick 属性中提取通知 id
  const onclickAttr = notifEl.getAttribute('onclick')||'';
  const idMatch = onclickAttr.match(/handleNotif\((\d+)/);
  const notifId = idMatch ? parseInt(idMatch[1]) : null;
  const menu = document.createElement('div');
  menu.className = 'notif-context-menu';
  menu.style.cssText = 'position:absolute;right:0;top:100%;background:var(--bg3);border:1px solid var(--border);border-radius:12px;overflow:hidden;z-index:300;min-width:160px;box-shadow:0 4px 12px rgba(0,0,0,.4)';
  menu.innerHTML = `
    <div class="d-item" onclick="deleteNotification(${notifId});this.parentElement.remove()" style="color:#f4212e">删除此通知</div>
  `;
  btn.style.position = 'relative';
  btn.appendChild(menu);
  setTimeout(()=>{
    document.addEventListener('click',function rm(ev){
      if(!menu.contains(ev.target)){
        menu.remove();
        document.removeEventListener('click',rm);
      }
    });
  },10);
}
function deleteNotification(id){
  DB.notifications = DB.notifications.filter(n=>n.id!==id);
  LS.save();
  renderNotifications();
}
function handleNotif(id,type){
  const n = DB.notifications.find(x=>x.id===id);
  if(n && n.unread){ n.unread = false; LS.save(); updateSidebarBadges(); }
  if(type==='follow') navigate('user', n.handle);
  else if(type==='like'||type==='retweet'||type==='reply'||type==='mention'){
    // 跳转到对应帖子（通知里有 tweetId 的话）
    if(n && n.tweetId) navigate('post', n.tweetId);
    else navigate('home');
  }
}

// ===== MESSAGES =====
let activeChat = null;
let _conversations = []; // API 缓存的对话列表

function renderMessages(){
  activeChat = null;
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="msg-layout" style="border-right:none">
      <div class="msg-list">
        <div class="msg-list-header">消息 <button style="background:var(--accent);color:#fff;border:none;border-radius:50%;width:36px;height:36px;cursor:pointer;font-size:20px;font-weight:300;display:inline-flex;align-items:center;justify-content:center" onclick="openNewMsgModal()" title="发起新对话">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M2.25 6.75c0-1.24 1.01-2.25 2.25-2.25h15c1.24 0 2.25 1.01 2.25 2.25v10.5c0 1.24-1.01 2.25-2.25 2.25H4.5c-1.24 0-2.25-1.01-2.25-2.25V6.75zm14.25 1.5l-6.75 4.5-6.75-4.5v9h13.5v-9z"/></svg>
        </button></div>
        <div class="msg-search">
          <div class="sbw">
            <svg viewBox="0 0 24 24"><path d="M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904 1.178-1.177 1.904-2.801 1.904-4.596 0-3.59-2.91-6.5-6.5-6.5z"/></svg>
            <input class="sin" placeholder="搜索私信" oninput="filterMsgList(this.value)" id="msgSearchInput">
          </div>
        </div>
        <div id="msgListItems">
          <div class="empty-state" style="padding:40px"><h3>加载中...</h3></div>
        </div>
      </div>
      <div class="msg-chat" id="chatArea">
        <div class="empty-state" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center">
          <svg viewBox="0 0 24 24" style="width:64px;height:64px"><path d="M1.998 5.5c0-1.381 1.119-2.5 2.5-2.5h15c1.381 0 2.5 1.119 2.5 2.5v13c0 1.381-1.119 2.5-2.5 2.5h-15c-1.381 0-2.5-1.119-2.5-2.5v-13z"/></svg>
          <h3 style="margin-top:16px">选择对话开始聊天</h3>
          <p style="margin-top:8px">从左侧选择一个对话</p>
        </div>
      </div>
    </div>
  `;
  // 从 API 加载对话列表
  loadConversations();
}

async function loadConversations(){
  const area = document.getElementById('msgListItems');
  if(!area) return;
  try {
    if(typeof MessagesAPI !== 'undefined'){
      _conversations = await MessagesAPI.list();
      area.innerHTML = renderMsgListItems(_conversations);
      return;
    }
  } catch(e){
    console.error('Failed to load conversations:', e);
  }
  // 本地回退
  _conversations = DB.messages || [];
  area.innerHTML = renderMsgListItems(_conversations);
}

function openChat(id){
  document.querySelectorAll('.msg-item').forEach(m=>m.classList.remove('active'));
  document.getElementById('msg-'+id)?.classList.add('active');
  // 先从缓存中找到对话
  const conv = _conversations.find(c=>c.id===id);
  if(!conv) return;
  activeChat = {
    _conversationId: id,
    other_user: conv.other_user,
    unread_count: conv.unread_count || 0
  };
  const avatar = conv.other_user?.avatar
    ? `<img src="${conv.other_user.avatar}" style="width:40px;height:40px;border-radius:50%;object-fit:cover" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#667eea,#764ba2);display:none;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:16px">${(conv.other_user?.username||'?')[0].toUpperCase()}</div>`
    : `<div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#667eea,#764ba2);display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:16px">${(conv.other_user?.username||'?')[0].toUpperCase()}</div>`;
  const area = document.getElementById('chatArea');
  area.innerHTML = `
    <div class="msg-chat-header">
      <button class="back-btn" style="display:none" onclick="navigate('messages')">
        <svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
      </button>
      ${avatar}
      <div class="msg-chat-name">${conv.other_user?.username||'未知'}<span>@${conv.other_user?.username||''}</span></div>
      <button style="margin-left:auto;background:none;border:none;color:var(--text2);cursor:pointer;padding:8px" onclick="deleteConversation(${id})" title="删除对话">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-3.5l-1-1zM18 7H6v12c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7z"/></svg>
      </button>
    </div>
    <div class="chat-body" id="chatBody">
      <div style="text-align:center;padding:20px;color:var(--text2)">加载消息中...</div>
    </div>
    <div class="msg-chat-input" style="position:relative">
      <div class="emoji-picker" id="emojiPicker">
        <button class="emoji-btn" onclick="insertEmoji('😀')">😀</button>
        <button class="emoji-btn" onclick="insertEmoji('😂')">😂</button>
        <button class="emoji-btn" onclick="insertEmoji('😍')">😍</button>
        <button class="emoji-btn" onclick="insertEmoji('👍')">👍</button>
        <button class="emoji-btn" onclick="insertEmoji('🙏')">🙏</button>
        <button class="emoji-btn" onclick="insertEmoji('🎉')">🎉</button>
        <button class="emoji-btn" onclick="insertEmoji('🔥')">🔥</button>
        <button class="emoji-btn" onclick="insertEmoji('💯')">💯</button>
        <button class="emoji-btn" onclick="insertEmoji('😊')">😊</button>
        <button class="emoji-btn" onclick="insertEmoji('🤔')">🤔</button>
        <button class="emoji-btn" onclick="insertEmoji('👏')">👏</button>
        <button class="emoji-btn" onclick="insertEmoji('💪')">💪</button>
      </div>
      <div class="chat-tools">
        <button class="chat-tool" onclick="toggleEmojiPicker()" title="表情">
          <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
        </button>
        <button class="chat-tool" onclick="sendImageMsg()" title="图片">
          <svg viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
        </button>
      </div>
      <textarea class="chat-textarea" id="chatInput" placeholder="输入消息..." rows="1" oninput="autoGrow(this);toggleSendBtn()" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendMsg()}"></textarea>
      <button class="chat-send" id="chatSendBtn" onclick="sendMsg()" disabled>发送</button>
    </div>
  `;
  // 从 API 加载消息
  loadChatMessages(id);
}

async function loadChatMessages(conversationId){
  const body = document.getElementById('chatBody');
  if(!body) return;
  try {
    if(typeof MessagesAPI !== 'undefined'){
      const messages = await MessagesAPI.getMessages(conversationId, null, 50);
      body.innerHTML = renderAPIMessages(messages);
      body.scrollTop = body.scrollHeight;
      return;
    }
  } catch(e){
    console.error('Failed to load messages:', e);
    body.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text2)">加载失败，请重试</div>';
    return;
  }
  // 本地回退
  const chat = DB.messages.find(m=>m.id===conversationId);
  if(chat){
    body.innerHTML = renderChatMessages(chat.messages || []);
    body.scrollTop = body.scrollHeight;
  }
}

function renderAPIMessages(messages){
  if(!messages || messages.length === 0){
    return '<div style="text-align:center;padding:20px;color:var(--text2)">暂无消息，发送一条开始聊天吧</div>';
  }
  const cu = currentUser();
  const myId = cu ? (cu.user_id || cu.id) : null;
  return messages.map((m,i)=>{
    const isSent = m.sender_id === myId;
    const timeStr = formatTime(m.created_at);
    const showDate = i===0 || (i>0 && getDateKeyISO(messages[i-1].created_at) !== getDateKeyISO(m.created_at));
    const dateHtml = showDate ? '<div class="chat-date">' + getDateLabelISO(m.created_at) + '</div>' : '';
    if(m.image){
      return `${dateHtml}
        <div style="display:flex;flex-direction:column;align-items:${isSent?'flex-end':'flex-start'}">
          <img src="${m.image}" style="max-width:200px;max-height:200px;border-radius:16px;object-fit:cover;cursor:pointer" onclick="this.style.maxWidth=this.style.maxWidth==='100%'?'200px':'100%'" />
          <div class="chat-time${isSent&&m.is_read?' seen':''}">${timeStr}${isSent&&m.is_read?' · 已读':''}</div>
        </div>`;
    }
    return `${dateHtml}
      <div style="display:flex;flex-direction:column;align-items:${isSent?'flex-end':'flex-start'}">
        <div class="chat-bubble ${isSent?'sent':'received'}">${escapeHtml(m.content)}</div>
        <div class="chat-time${isSent&&m.is_read?' seen':''}">${timeStr}${isSent&&m.is_read?' · 已读':''}</div>
      </div>`;
  }).join('');
}

function getDateKeyISO(isoStr){
  if(!isoStr) return 'unknown';
  const d = new Date(isoStr);
  const now = new Date();
  if(d.toDateString() === now.toDateString()) return 'today';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate()-1);
  if(d.toDateString() === yesterday.toDateString()) return 'yesterday';
  return d.toDateString();
}

function getDateLabelISO(isoStr){
  if(!isoStr) return '';
  const d = new Date(isoStr);
  const now = new Date();
  if(d.toDateString() === now.toDateString()) return '今天';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate()-1);
  if(d.toDateString() === yesterday.toDateString()) return '昨天';
  const weekdays = ['周日','周一','周二','周三','周四','周五','周六'];
  const diffDays = Math.floor((now - d) / 86400000);
  if(diffDays < 7) return weekdays[d.getDay()];
  return d.toLocaleDateString('zh-CN');
}
function getDateKey(timeStr){
  if(timeStr.includes('今天')) return 'today';
  if(timeStr.includes('昨天')) return 'yesterday';
  if(timeStr.includes('周一')||timeStr.includes('周二')||timeStr.includes('周三')||timeStr.includes('周四')||timeStr.includes('周五')||timeStr.includes('周六')||timeStr.includes('周日')) return 'week';
  return 'other';
}
function getDateLabel(timeStr){
  if(timeStr.includes('今天')) return '今天';
  if(timeStr.includes('昨天')) return '昨天';
  if(timeStr.includes('周一')) return '周一';
  if(timeStr.includes('周二')) return '周二';
  if(timeStr.includes('周三')) return '周三';
  if(timeStr.includes('周四')) return '周四';
  if(timeStr.includes('周五')) return '周五';
  if(timeStr.includes('周六')) return '周六';
  if(timeStr.includes('周日')) return '周日';
  return '更早';
}
function toggleEmojiPicker(){
  document.getElementById('emojiPicker').classList.toggle('show');
}
function toggleSendBtn(){
  const input = document.getElementById('chatInput');
  const btn = document.getElementById('chatSendBtn');
  btn.disabled = !input.value.trim();
}
function autoGrow(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,120)+'px'}
function sendMsg(){
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if(!text||!activeChat) return;

  // 优先走 API 发送消息
  if(typeof MessagesAPI !== 'undefined' && activeChat._conversationId){
    MessagesAPI.sendMessage(activeChat._conversationId, text).then(function(msg){
      // 消息已发送，渲染到界面
      var body = document.getElementById('chatBody');
      var div = document.createElement('div');
      div.className = 'chat-msg sent';
      div.innerHTML = '<div class="chat-bubble sent">' + escapeHtml(text) + '<span class="chat-time">' + formatTime(Date.now()) + '</span></div>';
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;
    }).catch(function(err){
      showToast('发送失败: ' + err.message, 'error');
    });
    input.value = '';
    input.style.height = '42px';
    document.getElementById('chatSendBtn').disabled = true;
    return;
  }

  // 本地回退
  const now = new Date();
  const timeStr = now.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
  activeChat.messages.push({sent:true,text,time:timeStr,seen:true});
  activeChat.time = timeStr;
  activeChat.preview = text;
  const body = document.getElementById('chatBody');
  const div = document.createElement('div');
  div.innerHTML = renderChatMessages([activeChat.messages[activeChat.messages.length-1]]);
  body.appendChild(div.lastElementChild);
  body.scrollTop = body.scrollHeight;
  input.value = '';
  input.style.height = '42px';
  document.getElementById('chatSendBtn').disabled = true;
  LS.save();
}

async function deleteConversation(conversationId){
  if(!confirm('确定删除此对话？')) return;
  try {
    if(typeof MessagesAPI !== 'undefined'){
      await MessagesAPI.deleteConversation(conversationId);
      showToast('对话已删除');
    }
  } catch(e){
    console.error('Delete conversation failed:', e);
  }
  _conversations = _conversations.filter(c=>c.id !== conversationId);
  activeChat = null;
  navigate('messages');
}

// ===== BOOKMARKS =====
function renderBookmarks(){
  const main = document.getElementById('mainContent');
  const u = currentUser() || state.user;
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:20px">
          <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
          <div>
            <div class="page-title">书签</div>
            <div style="font-size:13px;color:var(--text2)">${u.handle}</div>
          </div>
        </div>
      </div>
    </div>
    <div id="bookmarksContent"><div style="text-align:center;padding:40px;color:var(--text2)">加载中...</div></div>
  `;
  loadBookmarks();
}

async function loadBookmarks(){
  const area = document.getElementById('bookmarksContent');
  if(!area) return;
  try {
    if(typeof BookmarksAPI !== 'undefined'){
      const result = await BookmarksAPI.list(1, 20);
      if(!result.posts || result.posts.length === 0){
        area.innerHTML = `
          <div class="empty-state">
            <svg viewBox="0 0 24 24"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5z"/></svg>
            <h3>还没有书签</h3>
            <p>保存帖子以便稍后阅读，只需点击帖子上的书签图标即可</p>
          </div>`;
        return;
      }
      area.innerHTML = result.posts.map(t=>renderTweet(t)).join('');
      return;
    }
  } catch(e){
    console.error('Failed to load bookmarks:', e);
  }
  // 本地回退
  if(DB.bookmarks.length===0){
    area.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5z"/></svg>
        <h3>还没有书签</h3>
        <p>保存帖子以便稍后阅读，只需点击帖子上的书签图标即可</p>
      </div>`;
  } else {
    area.innerHTML = DB.bookmarks.map(id=>DB.tweets.find(t=>t.id===id)).filter(Boolean).map(t=>renderTweet(t)).join('');
  }
}
function bookmark(id,btn){
  const t = DB.tweets.find(x=>x.id===id);
  if(!t) return;
  t.bookmarked = !t.bookmarked;
  if(t.bookmarked){
    if(!DB.bookmarks.includes(id)) DB.bookmarks.unshift(id);
    showToast('已保存到书签');
  } else {
    DB.bookmarks = DB.bookmarks.filter(x=>x!==id);
    showToast('已从书签移除');
  }
  const svg = btn.querySelector('svg');
  if(svg) svg.setAttribute('fill', t.bookmarked ? 'var(--accent)' : 'var(--text2)');
}
function clearAllBookmarks(){
  // 显示确认操作
  const toast = document.getElementById('globalToast');
  const existing = document.getElementById('confirmBookmarkClear');
  if(existing){existing.remove();return;}
  const div = document.createElement('div');
  div.id = 'confirmBookmarkClear';
  div.style.cssText = 'position:fixed;bottom:140px;left:50%;transform:translateX(-50%);background:var(--bg2);border:1px solid var(--border);color:var(--text);padding:16px 24px;border-radius:16px;z-index:9999;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,.4);min-width:280px';
  div.innerHTML = `<div style="font-size:15px;font-weight:600;margin-bottom:12px">确认清除全部书签？</div><div style="display:flex;gap:12px;justify-content:center"><button onclick="document.getElementById('confirmBookmarkClear').remove()" style="padding:8px 20px;border-radius:9999px;border:1px solid var(--border);background:transparent;color:var(--text);cursor:pointer;font-size:14px">取消</button><button onclick="document.getElementById('confirmBookmarkClear').remove();DB.bookmarks.forEach(id=>{const t=DB.tweets.find(x=>x.id===id);if(t)t.bookmarked=false;});DB.bookmarks=[];showToast('已清除全部书签');renderBookmarks();" style="padding:8px 20px;border-radius:9999px;border:none;background:#f4212e;color:#fff;cursor:pointer;font-size:14px;font-weight:700">清除</button></div>`;
  document.body.appendChild(div);
  setTimeout(()=>{if(document.getElementById('confirmBookmarkClear'))document.getElementById('confirmBookmarkClear').remove();},5000);
}
function renderPlaceholderPage(title,subtitle,icon){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">${title}</div>
      </div>
    </div>
    <div class="empty-state">
      ${icon}
      <h3>${title}</h3>
      <p>${subtitle}</p>
    </div>
  `;
}
function renderCommunities(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">社群</div>
      </div>
    </div>
    <div class="tab-row" style="border-bottom:none;padding:0 16px">
      <div class="tab active" onclick="switchCommTab(this,'all')">推荐</div>
      <div class="tab" onclick="switchCommTab(this,'joined')">我的社群</div>
    </div>
    <div id="commListArea"></div>
  `;
  // 渲染社群列表（避免 innerHTML 模板中直接引用 COMMUNITIES_DATA 导致初始化错误）
  if(typeof COMMUNITIES_DATA !== 'undefined'){
    const area = document.getElementById('commListArea');
    if(area) area.innerHTML = COMMUNITIES_DATA.map(c=>renderCommItem(c)).join('');
  }
}
function renderCommItem(c){
  return `
    <div class="tweet" style="cursor:pointer" onclick="openCommunityDetail(${c.id})">
      <div class="ta" style="background:${c.avatarBg}" onclick="event.stopPropagation()">${c.avatar}</div>
      <div class="tbdy">
        <div class="th">
          <span class="tn">${c.name}</span>
          <span class="thandle">· ${c.members} 成员</span>
        </div>
        <div class="ttxt" style="font-size:14px;color:var(--text2)">${c.desc}</div>
        <div style="display:flex;align-items:center;gap:12px;margin-top:8px">
          <span style="font-size:13px;color:var(--text2)">${c.posts} 帖子</span>
          <button class="fbtn ${c.joined?'following':''}" onclick="event.stopPropagation();toggleCommunityJoin(${c.id},this)">${c.joined?'已加入':'加入'}</button>
        </div>
      </div>
    </div>
  `;
}
function switchCommTab(el, filter){
  document.querySelectorAll('.tab-row .tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  const area = document.getElementById('commListArea');
  if(!area) return;
  const list = filter==='joined'?COMMUNITIES_DATA.filter(c=>c.joined):COMMUNITIES_DATA;
  area.innerHTML = list.length>0?list.map(c=>renderCommItem(c)).join(''):`<div class="empty-state"><h3>还没有加入任何社群</h3><p>探索推荐社群，找到志同道合的人</p></div>`;
}
function toggleCommunityJoin(id,btn){
  const c = COMMUNITIES_DATA.find(x=>x.id===id);
  if(c){c.joined=!c.joined;btn.textContent=c.joined?'已加入':'加入';btn.classList.toggle('following',c.joined);LS.save();}
}
function openCommunityDetail(id){
  const c = COMMUNITIES_DATA.find(x=>x.id===id);
  if(!c) return;
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('communities')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">${c.name}</div>
      </div>
    </div>
    <div style="padding:16px;border-bottom:1px solid var(--border)">
      <div class="av" style="width:64px;height:64px;font-size:28px;margin-bottom:12px">${c.avatar}</div>
      <div style="font-size:18px;font-weight:800">${c.name}</div>
      <div style="font-size:14px;color:var(--text2);margin-top:4px">${c.desc}</div>
      <div style="display:flex;gap:16px;margin-top:12px;font-size:14px;color:var(--text2)">
        <span><strong style="color:var(--text)">${c.members}</strong> 成员</span>
        <span><strong style="color:var(--text)">${c.posts}</strong> 帖子</span>
      </div>
      <button class="fbtn ${c.joined?'following':''}" style="margin-top:12px" onclick="toggleCommunityJoin(${c.id},this)">${c.joined?'已加入':'加入'}</button>
    </div>
    <div style="padding:12px 16px;font-size:15px;color:var(--text2)">最新帖子</div>
    ${DB.tweets.slice(0,3).map(t=>renderTweet(t)).join('')}
  `;
}
// ===== MONETIZATION =====
const MONETIZATION_DATA = [
  {id:1,title:'专业版订阅',desc:'解锁高级功能',price:'¥68/月',features:['蓝色认证标识','长帖子支持','高级数据分析','自定义导航','撤销发帖','专注模式']},
  {id:2,title:'创作者订阅',desc:'通过内容获利',price:'免费',features:['Super Follows','Super Likes','Super Retweets','Tips','订阅内容']},
  {id:3,title:'广告管理',desc:'推广你的业务',price:'¥100/天起',features:['精准投放','数据分析','多种广告形式','转化追踪']}
];
function renderMonetization(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">创作者中心</div>
      </div>
    </div>
    <div style="padding:20px 16px">
      <div style="text-align:center;margin-bottom:24px">
        <div style="font-size:32px;margin-bottom:8px">💰</div>
        <div style="font-size:20px;font-weight:800">通过你的内容获利</div>
        <div style="font-size:14px;color:var(--text2);margin-top:4px">将你的粉丝转化为收入</div>
      </div>
      ${MONETIZATION_DATA.map(m=>`
        <div style="background:var(--bg2);border-radius:16px;padding:20px;margin-bottom:16px;border:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div>
              <div style="font-size:16px;font-weight:700">${m.title}</div>
              <div style="font-size:13px;color:var(--text2)">${m.desc}</div>
            </div>
            <div style="font-size:18px;font-weight:700;color:var(--accent)">${m.price}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${m.features.map(f=>`<span style="background:var(--bg);padding:4px 10px;border-radius:12px;font-size:12px;color:var(--text2)">✓ ${f}</span>`).join('')}
          </div>
          <button class="fbtn" style="margin-top:16px;width:100%" onclick="navigate('premium');closeMoreMenu()">${m.price==='免费'?'立即开通':'立即订阅'}</button>
        </div>
      `).join('')}
      <div style="background:linear-gradient(135deg,rgba(102,126,234,.2),rgba(118,75,162,.2));border-radius:16px;padding:24px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:18px;font-weight:800">创作者收益概览</div>
        <div style="display:flex;justify-content:space-around;margin-top:20px">
          <div><div style="font-size:24px;font-weight:800;color:var(--accent)">¥0</div><div style="font-size:12px;color:var(--text2)">本月收益</div></div>
          <div><div style="font-size:24px;font-weight:800">128</div><div style="font-size:12px;color:var(--text2)">新粉丝</div></div>
          <div><div style="font-size:24px;font-weight:800">2.3k</div><div style="font-size:12px;color:var(--text2)">帖子浏览</div></div>
        </div>
      </div>
    </div>
  `;
}
// ===== ADS =====
var ADS_DATA = [
  {id:1,title:'言App推广',status:'active',budget:'¥500/天',impressions:'12.3万',clicks:2341,ctr:'1.9%',startDate:'2026-05-01',endDate:'2026-06-01'},
  {id:2,title:'新品发布预告',status:'paused',budget:'¥300/天',impressions:'8.7万',clicks:1523,ctr:'1.8%',startDate:'2026-05-10',endDate:'2026-05-20'},
  {id:3,title:'618大促活动',status:'active',budget:'¥1000/天',impressions:'45.2万',clicks:8934,ctr:'2.0%',startDate:'2026-05-15',endDate:'2026-06-18'}
];
function renderAds(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">广告中心</div>
        <button class="post-btn" onclick="openNewAdModal()">创建广告</button>
      </div>
    </div>
    <div style="padding:16px">
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
        <div style="background:var(--bg2);border-radius:12px;padding:16px;text-align:center;border:1px solid var(--border)">
          <div style="font-size:24px;font-weight:800;color:var(--accent)">¥1,800</div>
          <div style="font-size:12px;color:var(--text2);margin-top:4px">总花费</div>
        </div>
        <div style="background:var(--bg2);border-radius:12px;padding:16px;text-align:center;border:1px solid var(--border)">
          <div style="font-size:24px;font-weight:800">66.2万</div>
          <div style="font-size:12px;color:var(--text2);margin-top:4px">总曝光</div>
        </div>
        <div style="background:var(--bg2);border-radius:12px;padding:16px;text-align:center;border:1px solid var(--border)">
          <div style="font-size:24px;font-weight:800">1.93%</div>
          <div style="font-size:12px;color:var(--text2);margin-top:4px">平均点击率</div>
        </div>
      </div>
      <div style="font-size:15px;font-weight:700;margin-bottom:12px">广告活动</div>
      ${ADS_DATA.map(a=>`
        <div style="background:var(--bg2);border-radius:12px;padding:16px;margin-bottom:12px;border:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px">
            <div>
              <div style="display:flex;align-items:center;gap:8px">
                <span style="font-weight:700">${a.title}</span>
                <span style="font-size:11px;padding:2px 8px;border-radius:10px;background:${a.status==='active'?'rgba(34,197,94,.2)':'rgba(234,179,8,.2)'};color:${a.status==='active'?'#22c55e':'#eab308'}">${a.status==='active'?'投放中':'已暂停'}</span>
              </div>
              <div style="font-size:12px;color:var(--text2);margin-top:4px">${a.startDate} - ${a.endDate}</div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="fbtn" style="padding:6px 12px;font-size:12px" onclick="toggleAdStatus(${a.id})">${a.status==='active'?'暂停':'启用'}</button>
              <button class="fbtn following" style="padding:6px 12px;font-size:12px" onclick="editAd(${a.id})">编辑</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;font-size:12px">
            <div><div style="color:var(--text2)">预算</div><div style="font-weight:600">${a.budget}</div></div>
            <div><div style="color:var(--text2)">曝光</div><div style="font-weight:600">${a.impressions}</div></div>
            <div><div style="color:var(--text2)">点击</div><div style="font-weight:600">${a.clicks}</div></div>
            <div><div style="color:var(--text2)">点击率</div><div style="font-weight:600">${a.ctr}</div></div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
function toggleAdStatus(id){const a=ADS_DATA.find(x=>x.id===id);if(a)a.status=a.status==='active'?'paused':'active';renderAds();}
function editAd(id){
  const a=ADS_DATA.find(x=>x.id===id);
  if(!a)return;
  const body=document.getElementById('moreModalBody');
  if(!body){openMoreMenu();setTimeout(()=>editAd(id),100);return;}
  body.innerHTML=`
    <div style="padding:16px">
      <div style="font-size:18px;font-weight:700;margin-bottom:16px">编辑广告</div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">广告名称</label><input id="editAdName" type="text" value="${a.title}" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">预算</label><input id="editAdBudget" type="text" value="${a.budget}" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <div style="display:flex;gap:8px;margin-top:16px">
        <button class="fbtn" onclick="saveAdEdit(${a.id})" style="flex:1;background:var(--accent);color:#fff;border:none;justify-content:center">保存</button>
        <button class="fbtn" onclick="closeMoreMenu()" style="flex:1;justify-content:center">取消</button>
      </div>
    </div>
  `;
}
function saveAdEdit(id){
  const a=ADS_DATA.find(x=>x.id===id);
  if(a){
    const nameEl=document.getElementById('editAdName');
    const budgetEl=document.getElementById('editAdBudget');
    if(nameEl)a.title=nameEl.value.trim()||a.title;
    if(budgetEl)a.budget=budgetEl.value.trim()||a.budget;
  }
  LS.save();
  closeMoreMenu();
  renderAds();
}
function openNewAdModal(){
  const body=document.getElementById('moreModalBody');
  body.innerHTML=`
    <div style="padding:16px">
      <div style="font-size:18px;font-weight:700;margin-bottom:16px">创建新广告</div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">广告名称</label><input type="text" placeholder="输入广告名称" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">每日预算</label><input type="text" placeholder="¥100" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">投放日期</label><input type="date" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <button class="fbtn" id="createAdBtn" style="width:100%;margin-top:16px" onclick="createNewAd(this)">创建广告</button>
    </div>
  `;
  document.getElementById('moreModal').classList.add('active');
}
// ===== SPACES =====
var SPACES_DATA = [
  {id:1,title:'AI大模型发展趋势讨论',host:'林小雨',listeners:234,live:true,duration:'45:23',speakers:['林小雨','科技日报','程序员小张']},
  {id:2,title:'前端技术栈选择指南',host:'前端开发者社区',listeners:156,live:true,duration:'12:45',speakers:['前端开发者社区','Vue开发者','React爱好者']},
  {id:3,title:'创业融资经验分享',host:'创业老王',listeners:89,live:false,duration:'01:23:45',speakers:['创业老王','投资人老李','连续创业者']},
  {id:4,title:'摄影师分享交流会',host:'摄影师阿明',listeners:67,live:false,duration:'34:12',speakers:['摄影师阿明','摄影新手','设计爱好者']}
];
function renderSpaces(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">空间</div>
        <button class="post-btn" onclick="openCreateSpaceModal()">创建空间</button>
      </div>
    </div>
    <div class="tab-row" style="border-bottom:none;padding:0 16px">
      <div class="tab active">正在直播</div>
      <div class="tab">即将开始</div>
      <div class="tab">我的空间</div>
    </div>
    <div style="padding:16px">
      <div style="font-size:15px;font-weight:700;margin-bottom:12px">🎙️ 正在直播</div>
      ${SPACES_DATA.filter(s=>s.live).map(s=>`
        <div style="background:var(--bg2);border-radius:16px;padding:16px;margin-bottom:12px;border:1px solid var(--border);cursor:pointer" onclick="openSpace(${s.id})">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px">
            <div>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                <span style="width:8px;height:8px;background:#ef4444;border-radius:50%;animation:pulse 1.5s infinite"></span>
                <span style="font-size:12px;color:#ef4444;font-weight:600">直播中</span>
              </div>
              <div style="font-weight:700">${s.title}</div>
            </div>
            <div style="text-align:right">
              <div style="font-size:18px;font-weight:700">👥 ${s.listeners}</div>
              <div style="font-size:12px;color:var(--text2)">收听</div>
            </div>
          </div>
          <div style="font-size:13px;color:var(--text2);margin-bottom:12px">主持人：${s.host}</div>
          <div style="display:flex;gap:4px">
            ${s.speakers.map((sp,i)=>`<span style="background:var(--bg);padding:4px 8px;border-radius:12px;font-size:11px">${sp}</span>`).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
            <span style="font-size:12px;color:var(--text2)">⏱️ ${s.duration}</span>
            <button class="fbtn" onclick="event.stopPropagation();openSpace(${s.id})">立即收听</button>
          </div>
        </div>
      `).join('')}
      <div style="font-size:15px;font-weight:700;margin:20px 0 12px">📅 即将开始</div>
      ${SPACES_DATA.filter(s=>!s.live).map(s=>`
        <div style="background:var(--bg2);border-radius:16px;padding:16px;margin-bottom:12px;border:1px solid var(--border)">
          <div style="font-weight:700;margin-bottom:8px">${s.title}</div>
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="font-size:13px;color:var(--text2)">主持人：${s.host} · 👥 ${s.listeners}人感兴趣</div>
            <button class="fbtn" onclick="scheduleSpaceReminder(this,${s.id})">预约</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
function openSpace(id){
  const s=SPACES_DATA.find(x=>x.id===id);
  if(!s)return;
  const main=document.getElementById('mainContent');
  main.innerHTML=`
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('spaces')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">空间</div>
      </div>
    </div>
    <div style="padding:24px;text-align:center">
      <div style="width:80px;height:80px;background:var(--accent);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:36px">🎙️</div>
      <div style="font-size:18px;font-weight:800">${s.title}</div>
      <div style="font-size:14px;color:var(--text2);margin-top:8px">主持人：${s.host}</div>
      <div style="display:flex;justify-content:center;gap:24px;margin:20px 0;font-size:14px">
        <div><span style="font-weight:800">${s.duration}</span><br><span style="color:var(--text2)">时长</span></div>
        <div><span style="font-weight:800">${s.listeners}</span><br><span style="color:var(--text2)">收听</span></div>
      </div>
      <div style="margin:16px 0">
        ${s.speakers.map(sp=>`<div style="display:inline-block;text-align:center;margin:8px"><div class="av" style="width:48px;height:48px;font-size:18px">${sp[0]}</div><div style="font-size:11px;margin-top:4px">${sp}</div></div>`).join('')}
      </div>
      <button class="fbtn" style="width:200px;margin-top:16px" onclick="joinSpace(this)">加入收听</button>
    </div>
  `;
}
function openCreateSpaceModal(){
  const body=document.getElementById('moreModalBody');
  body.innerHTML=`
    <div style="padding:16px">
      <div style="font-size:18px;font-weight:700;margin-bottom:16px">创建空间</div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">空间标题</label><input type="text" placeholder="给你的空间起个名字" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <div style="margin-bottom:12px"><label style="font-size:13px;color:var(--text2)">话题标签</label><input type="text" placeholder="#话题" style="width:100%;padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);margin-top:4px"></div>
      <button class="fbtn" style="width:100%;margin-top:16px" onclick="createSpace(this)">开始直播</button>
    </div>
  `;
  document.getElementById('moreModal').classList.add('active');
}

// ===== USER DROPDOWN =====
function toggleUserDropdown(event){
  event.stopPropagation();
  const dropdown = document.getElementById('user-dropdown');
  if(dropdown.classList.contains('active')){
    dropdown.classList.remove('active');
    return;
  }
  closeAllDropdowns();
  const u = currentUser() || {};
  dropdown.innerHTML = `
    <div class="user-menu-header">
      <div class="av" style="width:40px;height:40px;font-size:16px;background:${u.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)'}">${(u.name||'王').slice(0,1)}</div>
      <div class="user-menu-header-info">
        <div class="user-menu-header-name">${u.name||'王坤'}</div>
        <div class="user-menu-header-handle">${u.handle||''}</div>
      </div>
    </div>
    <div class="user-menu-switch" onclick="toggleAccount()">
      切换账号
    </div>
    <div class="user-menu-divider"></div>
    <div class="user-menu-item" onclick="navigate('profile');closeAllDropdowns()">
      <svg viewBox="0 0 24 24"><path d="M5.651 19h12.698c-.337-1.8-1.023-3.21-1.945-4.19C15.318 13.65 13.838 13 12 13s-3.317.65-4.404 1.81c-.922.98-1.608 2.39-1.945 4.19z"/></svg>
      个人资料
    </div>
    <div class="user-menu-item" onclick="navigate('monetization');closeAllDropdowns()">
      <svg viewBox="0 0 24 24"><path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z"/></svg>
      专业版
    </div>
    <div class="user-menu-item" onclick="navigate('lists');closeAllDropdowns()">
      <svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>
      列表
    </div>
    <div class="user-menu-item" onclick="navigate('bookmarks');closeAllDropdowns()">
      <svg viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>
      书签
    </div>
    <div class="user-menu-item" onclick="navigate('settings');closeAllDropdowns()">
      <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
      设置和隐私
    </div>
    <div class="user-menu-item" onclick="navigate('settings');closeAllDropdowns()">
      <svg viewBox="0 0 24 24"><path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z"/></svg>
      帮助中心
    </div>
    <div class="user-menu-divider"></div>
    <div class="user-menu-item" onclick="doLogout()">
      <svg viewBox="0 0 24 24"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
      退出登录
    </div>
  `;
  dropdown.classList.add('active');
}
function doLogout(){
  closeAllDropdowns();
  authLogout();
  // 切换回游客侧边栏
  const userMenu = document.getElementById('userMenu');
  if(userMenu){
    userMenu.outerHTML = `
    <div class="guest-menu" id="guestMenu" style="margin-bottom:12px;display:flex;flex-direction:column;gap:8px;padding:12px 0">
      <button class="abtn" onclick="openAuthModal()" style="width:calc(100% - 8px);margin:0 auto;padding:12px;border-radius:var(--r);font-size:15px;font-weight:700;cursor:pointer">登录</button>
      <div style="font-size:13px;color:var(--text2);text-align:center;padding:0 8px">登录以发帖、点赞和关注</div>
    </div>`;
  }
  // 发帖按钮切回游客模式
  const postBtn = document.querySelector('.post-btn');
  if(postBtn) postBtn.onclick = function(){ openLoginPrompt(); };
  // 返回主页
  navigate('home');
  showToast('已退出登录');
}
function toggleAccount(){
  closeAllDropdowns();
  navigate('auth');
}

// ===== PROFILE =====
function renderProfile(){
  if(!isLoggedIn()){ requireLogin(); return; }
  const u = currentUser() || state.user;
  const tab = state.profileTab;
  const main = document.getElementById('mainContent');
  
  const tabs = [
    {key:'posts',label:'帖子'},
    {key:'replies',label:'回复'},
    {key:'media',label:'媒体'},
    {key:'likes',label:'喜欢'}
  ];
  
  const avatarHtml = u.avatarUrl 
    ? '<img src="' + u.avatarUrl + '" style="width:80px;height:80px;border-radius:50%;object-fit:cover">'
    : '<div class="profile-avatar" style="background:' + (u.avatarBg || 'linear-gradient(135deg,#667eea,#764ba2)') + '">' + (u.avatar || (u.name||'用').slice(0,1)) + '</div>';

  // 先渲染骨架，再异步加载帖子
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:20px">
          <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
          <div>
            <div style="font-size:17px;font-weight:800">${u.name}</div>
            <div style="font-size:13px;color:var(--text2)" id="profilePostCount">帖子</div>
          </div>
        </div>
        <button class="back-btn" style="display:flex" onclick="navigate('search')" title="搜索">
          <svg viewBox="0 0 24 24"><path d="M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904 1.178-1.177 1.904-2.801 1.904-4.596 0-3.59-2.91-6.5-6.5-6.5zM2 10.25a8.25 8.25 0 1114.59 5.28l4.69 4.69a.75.75 0 11-1.06 1.06l-4.69-4.69A8.25 8.25 0 012 10.25z"/></svg>
        </button>
      </div>
    </div>
    <div class="profile-header">
      <div class="profile-cover" style="background:linear-gradient(135deg,#1a1a2e,#16213e)"></div>
      <div class="profile-avatar-wrap">${avatarHtml}</div>
    </div>
    <div class="profile-info">
      <div style="display:flex;justify-content:flex-end;gap:8px;padding-bottom:8px">
        <button class="back-btn" style="display:flex" onclick="openSettings()" title="设置">
          <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1112 8.4a3.6 3.6 0 010 7.2z"/></svg>
        </button>
      </div>
      <div class="pi-name">${u.name}</div>
      <div class="pi-handle">${u.handle || ''}</div>
      <div class="pi-bio">${u.bio || ''}</div>
      <div class="pi-stats">
        <span class="ps"><span>${f(u.following || 0)}</span> 正在关注</span>
        <span class="ps"><span>${f(u.followers || 0)}</span> 关注者</span>
      </div>
      <div class="profile-tabs">
        ${tabs.map(t => '<div class="profile-tab' + (t.key === tab ? ' active' : '') + '" onclick="switchProfileTab(\'' + t.key + '\')">' + t.label + '</div>').join('')}
      </div>
    </div>
    <div id="profileContent">
      <div style="text-align:center;padding:20px;color:var(--text2)">加载中...</div>
    </div>
  `;
  
  // 异步加载帖子
  loadProfileContent(tab, u);
}

async function loadProfileContent(tab, u){
  const cont = document.getElementById('profileContent');
  if(!cont) return;
  
  try {
    if(tab === 'posts'){
      const data = await UsersAPI.posts(u.handle, 0);
      const posts = data.posts || [];
      const countEl = document.getElementById('profilePostCount');
      if(countEl) countEl.textContent = posts.length + ' 帖子';
      cont.innerHTML = posts.length > 0 
        ? posts.map(t => renderTweet(t)).join('')
        : '<div class="empty-state"><h3>还没有帖子</h3><p>发布你的第一条帖子吧！</p></div>';
    } else if(tab === 'likes'){
      // 喜欢的帖子需要通过用户 ID 获取
      if(u._djangoUserId){
        const resp = await apiRequest('users/likes/' + u._djangoUserId + '/');
        const posts = (resp.posts || []).map(formatPost);
        cont.innerHTML = posts.length > 0
          ? posts.map(t => renderTweet(t)).join('')
          : '<div class="empty-state"><h3>还没有喜欢的帖子</h3></div>';
      } else {
        cont.innerHTML = '<div class="empty-state"><h3>还没有喜欢的帖子</h3></div>';
      }
    } else {
      // replies, media 暂时显示空
      cont.innerHTML = '<div class="empty-state"><h3>暂无数据</h3></div>';
    }
  } catch(err) {
    console.warn('[言] 加载个人帖子失败:', err.message);
    cont.innerHTML = '<div class="empty-state"><h3>加载失败</h3></div>';
  }
}

function switchProfileTab(tab){state.profileTab=tab;renderProfile();}
function renderProfileReply(r){
  const parent = r.parentTweet;
  return `
    <div class="tweet reply-view">
      <div class="ta"><div class="av" style="background:${r.avatarBg}">${r.avatar}</div></div>
      <div class="tbdy">
        <div class="th">
          <span class="tn">${r.name}</span>
          <span class="thandle">${r.handle}</span>
          <span class="tdot">·</span>
          <span class="ttime">${formatTime(r.createdAt||r.time)}</span>
        </div>
        <div class="reply-to-line" style="color:var(--text2);font-size:13px;margin:2px 0 4px">回复 <span style="color:var(--accent)">${parent.handle}</span></div>
        <div class="ttext">${r.text}</div>
        ${parent.text?`<div class="quote-tweet-card mini" style="margin-top:8px"><div style="display:flex;align-items:center;gap:8px"><div class="av" style="background:${parent.avatarBg};width:24px;height:24px;font-size:12px">${parent.avatar}</div><div><span style="font-size:13px;font-weight:600">${parent.name}</span> <span style="color:var(--text2);font-size:12px">${parent.handle}</span></div></div><div style="font-size:13px;color:var(--text2);margin-top:4px">${parent.text.length>80?parent.text.slice(0,80)+'...':parent.text}</div></div>`:''}
        <div class="tact">
          <span class="tac"><svg viewBox="0 0 24 24"><path d="M14.046 2.242l-4.148-.01h-.002c-4.374 0-7.8 3.427-7.8 7.802 0 4.098 3.186 7.206 7.465 7.37v3.828c0 .108.044.286.12.403.142.225.384.347.632.347.138 0 .277-.038.402-.118.264-.168 6.473-4.14 8.088-5.506 1.902-1.61 3.04-3.97 3.043-6.312v-.017c-.006-4.367-3.43-7.787-7.8-7.788z"/></svg><span>${f(r.likes||0)}</span></span>
          <span class="tac" onclick="doLikeReply(${r.id},${r.tweetId||r.replyTo},this)"><svg viewBox="0 0 24 24"><path d="M12 21.638h-.014C9.403 21.59 1.95 14.856 1.95 8.478c0-3.064 2.525-5.754 5.403-5.754 2.29 0 3.83 1.351 4.647 2.529.816-1.178 2.356-2.529 4.646-2.529 2.878 0 5.404 2.69 5.404 5.754 0 6.378-7.453 13.112-10.063 13.16H12z"/></svg></span>
          <span class="tac"><svg viewBox="0 0 24 24"><path d="M17.53 7.47l-5-5c-.293-.293-.768-.293-1.06 0l-5 5c-.294.293-.294.768 0 1.06s.767.294 1.06 0l3.72-3.72V15c0 .414.336.75.75.75s.75-.336.75-.75V4.81l3.72 3.72c.146.147.338.22.53.22s.384-.072.53-.22c.293-.293.293-.767 0-1.06z"/></svg></span>
          <span class="tac"><svg viewBox="0 0 24 24"><path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"/></svg></span>
        </div>
      </div>
    </div>`;
}
function renderVerifyBanner(){
  return `
    <div class="verif-banner" id="verifBanner">
      <div class="verif-banner-content">
        <h3>你尚未通过认证 <span style="color:var(--accent);display:inline-flex;vertical-align:middle"><svg width="18" height="18" viewBox="0 0 24 24"><path fill="var(--accent)" d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.441c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816z"/></svg></span></h3>
        <p>通过认证即可获得推广回复、分析、免广告浏览等功能。立即升级你的个人资料。</p>
        <button class="verif-banner-btn" onclick="navigate('premium')">获得认证</button>
      </div>
      <button class="verif-banner-close" onclick="document.getElementById('verifBanner').style.display='none'">
        <svg viewBox="0 0 24 24"><path d="M10.59 12L4.54 5.96l1.42-1.42L12 10.59l6.04-6.05 1.42 1.42L13.41 12l6.05 6.04-1.42 1.42L12 13.41l-6.04 6.05-1.42-1.42L10.59 12z"/></svg>
      </button>
    </div>
  `;
}

// ===== USER PROFILE =====
function renderUserProfile(handle){
  const main = document.getElementById('mainContent');
  main.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text2)">加载中...</div>';
  
  (async function(){
    try {
      const u = await UsersAPI.get(handle);
      if(!u){
        main.innerHTML = '<div class="empty-state"><h3>用户不存在</h3></div>';
        return;
      }
      const postsData = await UsersAPI.posts(handle, 0);
      const userPosts = postsData.posts || [];
      
      const avatarHtml = u.avatarUrl 
        ? '<img src="' + u.avatarUrl + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">'
        : '<div class="profile-avatar" style="background:' + u.avatarBg + '">' + u.avatar + '</div>';
      
      main.innerHTML = `
        <div class="ct">
          <div class="main-header" style="justify-content:space-between">
            <div style="display:flex;align-items:center;gap:20px">
              <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
              <div>
                <div style="font-size:17px;font-weight:800">${u.name}</div>
                <div style="font-size:13px;color:var(--text2)">${f(u.posts)} 帖子</div>
              </div>
            </div>
          </div>
        </div>
        <div class="profile-header">
          <div class="profile-cover" style="background:linear-gradient(135deg,#1a1a2e,#16213e)"></div>
          <div class="profile-avatar-wrap">
            ${avatarHtml}
          </div>
        </div>
        <div class="profile-info">
          <div style="display:flex;justify-content:flex-end;gap:8px;padding-bottom:8px">
            <button class="fbtn" id="followBtn-${handle}" onclick="toggleUserFollow('${handle}',this)">${u.is_following ? '已关注' : '关注'}</button>
          </div>
          <div class="pi-name">${u.name}</div>
          <div class="pi-handle">${u.handle}</div>
          <div class="pi-bio">${u.bio || ''}</div>
          <div class="pi-stats">
            <span class="ps"><span>${f(u.following)}</span> 正在关注</span>
            <span class="ps"><span>${f(u.followers)}</span> 关注者</span>
          </div>
        </div>
        <div id="userProfileContent">
          ${userPosts.length > 0 ? userPosts.map(t => renderTweet(t)).join('') : '<div class="empty-state"><h3>还没有帖子</h3></div>'}
        </div>
      `;
    } catch(err) {
      console.warn('[言] 加载用户资料失败:', err.message);
      main.innerHTML = '<div class="empty-state"><h3>加载失败</h3><p>' + err.message + '</p></div>';
    }
  })();
}

function switchUserProfileTab(el, tab, handle){
  document.querySelectorAll('.profile-tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  const cont = document.getElementById('userProfileContent');
  if(!cont) return;
  const userTweets = DB.tweets.filter(t=>t.handle===handle);
  let html = '';
  if(tab==='posts'){
    html = userTweets.length>0?userTweets.map(t=>renderTweet(t)).join(''):'<div class="empty-state"><h3>还没有帖子</h3></div>';
  } else if(tab==='media'){
    const mediaTweets = userTweets.filter(t=>t.media&&t.media.length>0);
    html = mediaTweets.length>0?mediaTweets.map(t=>renderTweet(t)).join(''):'<div class="empty-state"><h3>还没有媒体内容</h3></div>';
  } else if(tab==='replies'){
    const replyIds = userTweets.map(t=>t.id);
    const all = replyIds.flatMap(id=>(DB.replies[id]||[]).map(r=>({...r,tweetId:id,parentTweet:DB.tweets.find(tw=>tw.id===id)})));
    html = all.length>0?all.map(r=>renderProfileReply(r)).join(''):'<div class="empty-state"><h3>还没有回复</h3></div>';
  } else if(tab==='likes'){
    // likes tab: 展示当前登录用户点赞过的该用户的帖子（仅对登录用户有效）
    const isOwnProfile = isLoggedIn() && (currentUser()||{}).handle === handle;
    if(isOwnProfile){
      const liked = DB.tweets.filter(t=>t.liked);
      html = liked.length>0?liked.map(t=>renderTweet(t)).join(''):'<div class="empty-state"><h3>还没有喜欢的内容</h3><p>浏览帖子时点击❤️即可收藏</p></div>';
    } else {
      html = '<div class="empty-state"><h3>此功能仅对自己可见</h3><p>登录后查看你喜欢的内容</p></div>';
    }
  }
  cont.innerHTML = html;
}
function toggleUserFollow(handle,btn){
  const text = btn.textContent.trim();
  const isNowFollowing = text !== '正在关注';
  if(text==='关注'){btn.textContent='正在关注';btn.classList.add('following');btn.classList.remove('fbtn');btn.style.cssText='background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700'}
  else{btn.textContent='关注';btn.classList.remove('following');btn.style.cssText=''}
  // 持久化关注状态
  saveFollowState(handle, isNowFollowing);
}
function sendMsgToUser(handle){
  const cleanHandle = handle.replace('@','');
  // 优先从 API 缓存查找
  const existingConv = _conversations.find(c=>c.other_user?.username === cleanHandle);
  if(existingConv){
    navigate('messages');
    setTimeout(()=>openChat(existingConv.id),100);
  } else {
    openNewMsgModal();
    document.getElementById('newMsgRecipient').value = cleanHandle;
  }
}

// ===== POST DETAIL =====
function renderPostDetail(id){
  const main = document.getElementById('mainContent');
  main.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text2)">加载中...</div>';
  
  (async function(){
    try {
      const result = await PostsAPI.get(id);
      if(!result.post){
        main.innerHTML = '<div class="empty-state"><h3>帖子不存在</h3></div>';
        return;
      }
      const t = result.post;
      const replies = result.replies || [];
      const cu = currentUser();
      
      main.innerHTML = `
        <div class="ct">
          <div class="main-header">
            <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
            <div class="page-title">帖子</div>
          </div>
        </div>
        ${renderTweet(t)}
        ${cu ? `
        <div class="reply-input">
          <div class="av" style="background:${cu.avatarBg || 'linear-gradient(135deg,#667eea,#764ba2)'}">${(cu.name || '用').slice(0,1)}</div>
          <textarea class="ri-textarea" placeholder="发一条回复..." id="replyTextMain" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&event.ctrlKey){submitMainReply(${id})}"></textarea>
          <button class="pb" onclick="submitMainReply(${id})" style="align-self:flex-end">回复</button>
        </div>` : `
        <div class="reply-input" style="display:flex;align-items:center;justify-content:center;padding:20px">
          <span style="color:var(--text2);font-size:14px">💬 <a href="javascript:openLoginPrompt()" style="color:var(--accent);text-decoration:none">登录</a>后参与讨论</span>
        </div>`}
        <div id="repliesArea">
          ${replies.map(r => `
            <div class="reply-item">
              <div class="ta" style="background:${r.avatarBg || 'linear-gradient(135deg,#667eea,#764ba2)'};width:36px;height:36px;font-size:14px">${r.avatar || '?'}</div>
              <div class="tbdy">
                <div class="th">
                  <span class="tn">${r.name}</span>
                  <span class="thandle">${r.handle}</span>
                  <span class="tt">· ${r.time}</span>
                </div>
                <div class="ttxt">${r.text}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      state.modalTweet = t;
    } catch(err) {
      console.warn('[言] 加载帖子详情失败:', err.message);
      main.innerHTML = '<div class="empty-state"><h3>加载失败</h3><p>' + err.message + '</p></div>';
    }
  })();
}
// 回复帖子 — API 优先
async function submitMainReply(id){
  if(!requireLogin()) return;
  const text = document.getElementById('replyTextMain').value.trim();
  if(!text) return;
  const u = currentUser() || {};

  // API 模式（Django session 认证）
  if(typeof PostsAPI !== 'undefined'){
    try {
      const reply = await PostsAPI.reply(id, text);
      const r = {
        id: reply.id, replyTo: id,
        name: reply.name || u.name, handle: reply.handle || u.handle,
        avatar: ((reply.name||u.name||'用')).slice(0,1),
        avatarBg: reply.avatar_bg || u.avatarBg || 'linear-gradient(135deg,#667eea,#764ba2)',
        time: '刚刚', createdAt: Date.now(), text: reply.content || text,
        likes: 0, liked: false
      };
      const area = document.getElementById('repliesArea');
      const div = document.createElement('div');
      div.className='reply-item';
      div.innerHTML=`<div class="ta" style="background:${r.avatarBg};width:36px;height:36px;font-size:14px">${r.avatar}</div><div class="tbdy"><div class="th"><span class="tn">${r.name}</span><span class="thandle">${r.handle}</span><span class="tt">· 刚刚</span></div><div class="ttxt">${r.text}</div><div class="tactions"><button class="ab" onclick="doLikeReply(${r.id},${id},this)">${vSvg()}<span class="ac">0</span></button></div></div>`;
      area.appendChild(div);
      document.getElementById('replyTextMain').value='';
      return;
    } catch(err) {
      console.warn('[言] API 回复失败，回退本地:', err.message);
    }
  }

  // 本地回退
  if(!DB.replies[id]) DB.replies[id]=[];
  const r = {id:Date.now(),replyTo:id,name:u.name||'用户',handle:u.handle||'@user',avatar:(u.name||'用').slice(0,1),avatarBg:u.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)',time:'刚刚',createdAt:Date.now(),text,likes:0,liked:false};
  DB.replies[id].push(r);
  const t = DB.tweets.find(x=>x.id===id);
  if(t) t.replies++;
  LS.save();
  if(t && t.handle !== u.handle){
    addNotification('reply','回复了你的帖子：'+(text.length>20?text.slice(0,20)+'...':text),{target:t.text.length>20?t.text.slice(0,20)+'...':t.text,tweetId:t.id});
  }
  const area = document.getElementById('repliesArea');
  const div = document.createElement('div');
  div.className='reply-item';
  div.innerHTML=`<div class="ta" style="background:${r.avatarBg};width:36px;height:36px;font-size:14px">${r.avatar}</div><div class="tbdy"><div class="th"><span class="tn">${r.name}</span><span class="thandle">${r.handle}</span><span class="tt">· ${formatTime(r.createdAt||r.time)}</span></div><div class="ttxt">${r.text}</div><div class="tactions"><button class="ab" onclick="doLikeReply(${r.id},${id},this)">${vSvg()}<span class="ac">0</span></button></div></div>`;
  area.appendChild(div);
  document.getElementById('replyTextMain').value='';
}
function doLikeReply(rid, tid, btn){
  const rs = DB.replies[tid]||[];
  const r = rs.find(x=>x.id===rid);
  if(r){r.liked=!r.liked;r.likes+=r.liked?1:-1;LS.save();const sp=btn.querySelector('span');sp.textContent=r.likes;btn.classList.toggle('liked',r.liked)}
}
function submitReply(id){submitMainReply(id)}

// ===== SETTINGS =====
function renderSettings(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">设置和隐私</div>
      </div>
    </div>
    <div class="settings-list">
      <div class="settings-section">
        <div class="settings-section-title">账户</div>
        <div class="settings-item" onclick="navigate('auth')">
          <div class="settings-item-info"><h3>${isLoggedIn() ? currentUser().name + ' (' + currentUser().handle + ')' : '登录'}</h3><p>管理你的账号信息</p></div>
          <svg width="20" height="20" fill="var(--text2)" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
        </div>
        ${isLoggedIn() ? `
        <div class="settings-item" onclick="navigate('premium')">
          <div class="settings-item-info"><h3>订阅 Premium</h3><p>解锁高级功能，广告减少</p></div>
          <svg width="20" height="20" fill="var(--text2)" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
        </div>
        <div class="settings-item" onclick="handleLogout()" style="color:#f4212e">
          <div class="settings-item-info"><h3 style="color:#f4212e">退出登录</h3><p>退出当前账号</p></div>
          <svg width="20" height="20" fill="#f4212e" viewBox="0 0 24 24"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
        </div>` : `
        <div class="settings-item" onclick="navigate('auth')">
          <div class="settings-item-info"><h3>登录或注册</h3><p>加入「言」，开始你的社交之旅</p></div>
          <svg width="20" height="20" fill="var(--text2)" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
        </div>`}
      </div>
      <div class="settings-section">
        <div class="settings-section-title">外观</div>
        <div class="settings-item">
          <div class="settings-item-info"><h3>主题</h3><p>自定义应用外观</p></div>
          <div class="theme-options">
            <div class="theme-opt dark ${state.theme==='dark'?'active':''}" onclick="setTheme('dark',this)" title="深色"></div>
            <div class="theme-opt light ${state.theme==='light'?'active':''}" onclick="setTheme('light',this)" title="浅色"></div>
            <div class="theme-opt dim ${state.theme==='dim'?'active':''}" onclick="setTheme('dim',this)" title="暗淡"></div>
          </div>
        </div>
      </div>
      <div class="settings-section">
        <div class="settings-section-title">隐私和安全</div>
        <div class="settings-item">
          <div class="settings-item-info"><h3>允许回复</h3><p>控制谁能回复你的帖子</p></div>
          <select style="background:var(--bg2);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:6px 12px;font-size:14px">
            <option>所有人</option><option>关注的人</option><option>仅限提及</option>
          </select>
        </div>
        <div class="settings-item" onclick="this.querySelector('.settings-toggle').classList.toggle('on')">
          <div class="settings-item-info"><h3>标记为敏感内容</h3><p>在你发布的图片和视频上添加警告</p></div>
          <button class="settings-toggle"></button>
        </div>
        <div class="settings-item" onclick="this.querySelector('.settings-toggle').classList.toggle('on')">
          <div class="settings-item-info"><h3>显示浏览记录</h3><p>其他人能看到你浏览了哪些帖子</p></div>
          <button class="settings-toggle on"></button>
        </div>
      </div>
      <div class="settings-section">
        <div class="settings-section-title">通知</div>
        <div class="settings-item" onclick="this.querySelector('.settings-toggle').classList.toggle('on')">
          <div class="settings-item-info"><h3>新回复通知</h3><p>有人回复你的帖子时通知</p></div>
          <button class="settings-toggle on"></button>
        </div>
        <div class="settings-item" onclick="this.querySelector('.settings-toggle').classList.toggle('on')">
          <div class="settings-item-info"><h3>新粉丝通知</h3><p>有人关注你时通知</p></div>
          <button class="settings-toggle on"></button>
        </div>
        <div class="settings-item" onclick="this.querySelector('.settings-toggle').classList.toggle('on')">
          <div class="settings-item-info"><h3>私信通知</h3><p>收到私信时通知</p></div>
          <button class="settings-toggle on"></button>
        </div>
      </div>
      <div class="settings-section">
        <div class="settings-section-title">内容</div>
        <div class="settings-item">
          <div class="settings-item-info"><h3>语言</h3><p>中文</p></div>
          <svg width="20" height="20" fill="var(--text2)" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
        </div>
      </div>
      <div class="settings-section">
        <div class="settings-section-title">开发者</div>
        <div class="settings-item">
          <div class="settings-item-info"><h3>版本</h3><p>言 v1.0.0</p></div>
        </div>
        <div class="settings-item">
          <div class="settings-item-info"><h3>GitHub</h3><p>coolkun999/yan</p></div>
          <svg width="20" height="20" fill="var(--text2)" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
        </div>
      </div>
    </div>
  `;
}
function setTheme(theme,el){
  state.theme=theme;
  document.querySelectorAll('.theme-opt').forEach(e=>e.classList.remove('active'));
  if(el) el.classList.add('active');
  document.documentElement.className='';
  if(theme==='light') document.documentElement.classList.add('theme-light');
  if(theme==='dim') document.documentElement.classList.add('theme-dim');
  try{localStorage.setItem('yan_theme',theme)}catch(e){}
}
(function(){
  try{var t=localStorage.getItem('yan_theme');if(t){state.theme=t;setTheme(t)}}catch(e){}
})();

// ===== SEARCH =====
let _searchTab = 'all';
// 搜索结果缓存（避免 tab 切换重复请求）
let _searchCache = { q: null, posts: [], users: [] };

function renderSearch(q=''){
  const main = document.getElementById('mainContent');
  // 渲染搜索框骨架（立即同步）
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div style="flex:1">
          <div class="search-box" style="position:static;padding:0">
            <div class="sbw">
              <svg viewBox="0 0 24 24"><path d="M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904 1.178-1.177 1.904-2.801 1.904-4.596 0-3.59-2.91-6.5-6.5-6.5z"/></svg>
              <input class="sin" placeholder="搜索" id="searchInput" value="${q}" oninput="doSearch(this.value)" onkeydown="if(event.key==='Enter')doSearch(this.value)" autofocus>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div id="searchResults">${q ? '<div style="padding:32px;text-align:center;color:var(--text2)">搜索中...</div>' : _buildSearchEmpty()}</div>
  `;
  if(!q) return;
  // 如果缓存命中，直接渲染（tab 切换时）
  if(_searchCache.q === q){
    _renderSearchResults(q, _searchCache.posts, _searchCache.users);
    return;
  }
  // 并行请求帖子和用户
  Promise.all([
    PostsAPI.search(q).catch(()=>({ posts: [] })),
    UsersAPI.search(q).catch(()=>[]),
  ]).then(function(results){
    var postsRes = results[0];
    var usersRes = results[1];
    var tweetResults = postsRes.posts || [];
    var userResults = Array.isArray(usersRes) ? usersRes : [];
    _searchCache = { q: q, posts: tweetResults, users: userResults };
    _renderSearchResults(q, tweetResults, userResults);
  }).catch(function(e){
    var r = document.getElementById('searchResults');
    if(r) r.innerHTML = '<div class="empty-state"><h3>搜索失败</h3><p>网络异常，请稍后重试</p></div>';
  });
}

function _buildSearchEmpty(){
  var histHtml = '';
  if(state.searchHistory && state.searchHistory.length > 0){
    histHtml = `<div style="padding:12px 16px"><div style="display:flex;justify-content:space-between;align-items:center;padding:0 0 12px"><div style="font-size:15px;font-weight:700">搜索历史</div><button onclick="state.searchHistory=[];renderSearch()" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:13px">清除</button></div>${state.searchHistory.map(k=>`<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--border)"><svg viewBox="0 0 24 24" width="16" height="16" fill="var(--text2)"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/></svg><span style="flex:1;cursor:pointer" onclick="document.getElementById('searchInput').value='${k}';navigate('search','${k}')">${k}</span><button onclick="event.stopPropagation();state.searchHistory=state.searchHistory.filter(h=>h!=='${k}');renderSearch()" style="background:none;border:none;color:var(--text2);cursor:pointer">✕</button></div>`).join('')}</div>`;
  }
  return `<div class="empty-state"><h3>搜索「言」</h3><p>输入关键词搜索帖子或用户</p></div>
    ${histHtml}
    <div style="padding:12px 16px"><div class="wt" style="padding:0 0 12px">推荐搜索</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${['AI大模型','前端开发','Vue 4.0','创业','科技新闻'].map(k=>`<div style="background:var(--bg2);padding:8px 16px;border-radius:20px;font-size:14px;cursor:pointer" onclick="document.getElementById('searchInput').value='${k}';navigate('search','${k}')">${k}</div>`).join('')}
      </div>
    </div>`;
}

function _renderSearchResults(q, tweetResults, userResults){
  var container = document.getElementById('searchResults');
  if(!container) return;
  var hasResults = tweetResults.length > 0 || userResults.length > 0;
  var totalCount = tweetResults.length + userResults.length;
  var tabTweets = _searchTab==='all'||_searchTab==='tweets' ? tweetResults : [];
  var tabUsers = _searchTab==='all'||_searchTab==='users' ? userResults : [];
  var qE = q.replace(/'/g,"\\'");
  container.innerHTML = `
    <div style="padding:12px 16px;font-size:14px;color:var(--text2)">"${escapeHtml(q)}" 的搜索结果 · ${totalCount} 条</div>
    <div class="tab-row" style="padding:0 16px;border-bottom:1px solid var(--border)">
      <div class="tab ${_searchTab==='all'?'active':''}" onclick="_searchTab='all';_renderSearchResults('${qE}',_searchCache.posts,_searchCache.users)">全部${totalCount>0?' · '+totalCount:''}</div>
      <div class="tab ${_searchTab==='users'?'active':''}" onclick="_searchTab='users';_renderSearchResults('${qE}',_searchCache.posts,_searchCache.users)">用户${userResults.length>0?' · '+userResults.length:''}</div>
      <div class="tab ${_searchTab==='tweets'?'active':''}" onclick="_searchTab='tweets';_renderSearchResults('${qE}',_searchCache.posts,_searchCache.users)">帖子${tweetResults.length>0?' · '+tweetResults.length:''}</div>
    </div>
    ${!hasResults ? '<div class="empty-state"><h3>未找到结果</h3><p>试试其他关键词</p></div>' : `
      ${tabUsers.length>0?`
        <div style="padding:12px 16px 8px;font-size:15px;font-weight:700">用户</div>
        ${tabUsers.slice(0, _searchTab==='users'?50:5).map(u=>`
          <div class="fi" style="padding:12px 16px;cursor:pointer" onclick="navigate('user','${u.handle}')">
            ${u.avatarUrl ? `<img src="${u.avatarUrl}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="fa" style="background:${u.avatarBg};width:44px;height:44px;font-size:16px;display:none">${u.avatar}</div>` : `<div class="fa" style="background:${u.avatarBg};width:44px;height:44px;font-size:16px">${u.avatar}</div>`}
            <div class="fi-info">
              <div class="fi-name">${escapeHtml(u.name)}</div>
              <div class="fi-handle">${escapeHtml(u.handle)}</div>
              ${u.bio?`<div style="font-size:13px;color:var(--text2);margin-top:2px">${escapeHtml(u.bio.slice(0,60))}${u.bio.length>60?'...':''}</div>`:''}
              <div style="font-size:12px;color:var(--text2);margin-top:2px">${u.followers||0} 关注者</div>
            </div>
          </div>
        `).join('')}
      `:''}
      ${tabTweets.length>0?`
        <div style="padding:12px 16px 8px;font-size:15px;font-weight:700">帖子</div>
        ${tabTweets.map(t=>renderTweet(t)).join('')}
      `:''}
    `}
  `;
}

let _searchTimer = null;
function doSearch(q){
  // 实时搜索：300ms 防抖，输入少于2字不触发
  clearTimeout(_searchTimer);
  if(q.length < 2){ if(state.currentPage==='search') navigate('search',''); return; }
  _searchTab = 'all'; // 新搜索重置 tab
  _searchTimer = setTimeout(()=>{
    if(!state.searchHistory) state.searchHistory = [];
    state.searchHistory = state.searchHistory.filter(h=>h!==q);
    state.searchHistory.unshift(q);
    state.searchHistory = state.searchHistory.slice(0,10);
    // 持久化搜索历史
    try { localStorage.setItem('yan_search_history', JSON.stringify(state.searchHistory)); } catch(e){}
    navigate('search', q);
  }, 300);
}

// ===== TRENDING =====
function renderTrending(){
  const main = document.getElementById('mainContent');
  const trends = [
    {cat:'科技',name:'#AI大模型',count:'12.3万'}, {cat:'娱乐',name:'#新剧热播',count:'9.8万'},
    {cat:'体育',name:'#世界杯预选赛',count:'7.2万'}, {cat:'财经',name:'#A股行情',count:'5.6万'},
    {cat:'科技',name:'#开源项目',count:'4.3万'}, {cat:'游戏',name:'#黑神话悟空',count:'3.9万'},
    {cat:'科技',name:'#Vue4发布',count:'3.2万'}, {cat:'娱乐',name:'#电影推荐',count:'2.8万'},
    {cat:'财经',name:'#比特币',count:'2.5万'}, {cat:'体育',name:'#NBA',count:'2.1万'}
  ];
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">热门话题</div>
      </div>
    </div>
    ${trends.map(t=>`
      <div class="trend-item" style="padding:16px;cursor:pointer" onclick="navigate('topic','${t.name}')">
        <div class="tm">${t.cat} 趋势</div>
        <div class="tn2" style="font-size:18px">${t.name}</div>
        <div class="tc">${t.count} 条帖子</div>
      </div>
    `).join('')}
  `;
}

// ===== LISTS =====
const LISTS_DATA = [
  {id:1,name:'前端开发者',members:1234,description:'分享前端技术和最佳实践',following:false},
  {id:2,name:'AI爱好者',members:5678,description:'人工智能相关讨论',following:true},
  {id:3,name:'创业者联盟',members:901,description:'创业者和投资人社区',following:false}
];
function renderLists(){
  const main = document.getElementById('mainContent');
  const activeTab = state.listTab || 'joined';
  main.innerHTML=`
    <div class="ct">
      <div class="main-header" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:20px">
          <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
          <div class="page-title">列表</div>
        </div>
        <button class="back-btn" onclick="openCreateListModal()" title="创建列表">
          <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
        </button>
      </div>
    </div>
    <div class="profile-tabs" style="border-top:none">
      <div class="profile-tab ${activeTab==='joined'?'active':''}" onclick="switchListTab('joined')">已加入</div>
      <div class="profile-tab ${activeTab==='discover'?'active':''}" onclick="switchListTab('discover')">发现</div>
    </div>
    ${activeTab==='joined'?renderJoinedLists():renderDiscoverLists()}
  `;
}
function switchListTab(tab){state.listTab=tab;renderLists();}
function renderJoinedLists(){
  const joined = LISTS_DATA.filter(l=>l.following);
  if(joined.length===0) return '<div class="empty-state"><svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg><h3>还没有加入的列表</h3><p>发现并加入有趣的列表</p></div>';
  return joined.map(l=>renderListItem(l,true)).join('');
}
function renderDiscoverLists(){
  const discover = LISTS_DATA.filter(l=>!l.following);
  if(discover.length===0) return '<div class="empty-state"><svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg><h3>没有更多推荐</h3><p>去创建或搜索更多列表</p></div>';
  return `<div style="padding:12px 16px 8px"><div style="font-size:13px;font-weight:700;color:var(--text2)">推荐列表</div></div>`+discover.map(l=>renderListItem(l,false)).join('');
}
function renderListItem(l,following){
  return `
    <div class="fi" style="padding:16px;cursor:pointer" onclick="navigate('listDetail',${l.id})">
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:700;font-size:16px">${l.name}</span>
        </div>
        <div style="font-size:14px;color:var(--text2);margin-top:2px">${l.members.toLocaleString()} 位成员 · ${l.description}</div>
      </div>
      <button class="fbtn ${following?'following':'fbtn'}" onclick="event.stopPropagation();toggleListFollow(this)">${following?'正在关注':'关注'}</button>
    </div>`;
}
function toggleListFollow(btn){
  const listItem = btn.closest('.fi');
  const listName = listItem.querySelector('span').textContent;
  const list = LISTS_DATA.find(l=>l.name===listName);
  if(btn.classList.contains('following')){
    btn.classList.remove('following');
    btn.classList.add('fbtn');
    btn.textContent='关注';
    btn.style.cssText='';
    if(list){list.following=false;list.members=Math.max(0,list.members-1)}
  } else {
    btn.classList.add('following');
    btn.textContent='正在关注';
    btn.style.cssText='background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700';
    if(list){list.following=true;list.members++}
  }
}
function openCreateListModal(){
  const overlay = document.createElement('div');
  overlay.className='modal-overlay';
  overlay.id='createListModal';
  overlay.innerHTML = `
    <div class="modal" style="max-width:520px">
      <div class="modal-header">
        <button class="modal-close" onclick="closeCreateListModal()">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </button>
        <button class="modal-btn primary" onclick="createList()" id="createListBtn" disabled style="border-radius:9999px;padding:8px 20px;font-size:14px">完成</button>
      </div>
      <div class="modal-body">
        <div style="padding:16px 0">
          <div style="margin-bottom:20px">
            <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:8px">列表名称</label>
            <input type="text" id="listNameInput" placeholder="给你的列表起个名字" oninput="validateCreateList()" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px">
          </div>
          <div style="margin-bottom:20px">
            <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:8px">描述</label>
            <input type="text" id="listDescInput" placeholder="简单描述这个列表" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px">
          </div>
          <div style="padding:12px;border:1px solid var(--border);border-radius:8px;color:var(--text2);font-size:13px">💡 列表创建后，你可以添加和删除人员。只有你能看到你的列表。</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(()=>{overlay.classList.add('active');document.getElementById('listNameInput').focus()},10);
}
function closeCreateListModal(){
  const m = document.getElementById('createListModal');
  if(m){m.classList.remove('active');setTimeout(()=>m.remove(),200)}
}
function validateCreateList(){
  const name = document.getElementById('listNameInput').value.trim();
  document.getElementById('createListBtn').disabled = name.length===0;
}
function createList(){
  const name = document.getElementById('listNameInput').value.trim();
  const desc = document.getElementById('listDescInput').value.trim() || '暂无描述';
  if(!name) return;
  const newId = LISTS_DATA.length>0?Math.max(...LISTS_DATA.map(l=>l.id))+1:1;
  LISTS_DATA.push({id:newId,name,members:0,description:desc,following:true});
  closeCreateListModal();
  state.listTab = 'joined';
  renderLists();
}
function renderListDetail(id){
  const list = LISTS_DATA.find(l=>l.id===id);
  if(!list){navigate('lists');return;}
  const main = document.getElementById('mainContent');
  const listTweets = DB.tweets.filter(t=>t.listTags&&t.listTags.includes(id));
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:20px">
          <button class="back-btn" onclick="navigate('lists')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
          <div>
            <div style="font-size:17px;font-weight:800">${list.name}</div>
            <div style="font-size:13px;color:var(--text2)">${list.members.toLocaleString()} 位成员</div>
          </div>
        </div>
      </div>
    </div>
    <div style="padding:16px;border-bottom:1px solid var(--border)">
      <div class="profile-cover" style="height:120px;border-radius:0;background:linear-gradient(135deg,#1a1a2e,#16213e)"></div>
      <div style="padding:0 4px">
        <div style="font-size:15px;font-weight:700;margin-top:12px">${list.name}</div>
        <div style="font-size:14px;color:var(--text2);margin-top:4px">${list.description}</div>
        <div style="font-size:13px;color:var(--text2);margin-top:4px">${list.members.toLocaleString()} 位成员</div>
      </div>
    </div>
    ${listTweets.length>0?listTweets.map(t=>renderTweet(t)).join(''):'<div class="empty-state"><svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg><h3>此列表暂无帖子</h3><p>列表成员发布帖子后，内容会出现在这里</p></div>'}
  `;
}

// ===== TOPICS =====
const TOPICS_DATA = [
  {name:'AI大模型',posts:'1.2万',following:false,icon:'🤖'},
  {name:'前端开发',posts:'8.9千',following:true,icon:'💻'},
  {name:'创业故事',posts:'5.6千',following:false,icon:'🚀'},
  {name:'科技新闻',posts:'2.3万',following:true,icon:'📰'},
  {name:'生活方式',posts:'1.8万',following:false,icon:'✨'},
  {name:'产品设计',posts:'3.4千',following:false,icon:'🎨'},
  {name:'投资理财',posts:'6.7千',following:false,icon:'💰'},
  {name:'游戏电竞',posts:'4.5千',following:false,icon:'🎮'},
  {name:'电影推荐',posts:'7.8千',following:true,icon:'🎬'},
  {name:'健康生活',posts:'2.1千',following:false,icon:'💪'}
];
function renderTopics(){
  const main = document.getElementById('mainContent');
  const followingTopics = TOPICS_DATA.filter(t=>t.following);
  main.innerHTML=`
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">话题</div>
      </div>
    </div>
    ${followingTopics.length>0?`
      <div style="padding:12px 16px 8px">
        <div style="font-size:13px;font-weight:700;color:var(--text2);text-transform:uppercase;margin-bottom:8px">你关注的话题</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${followingTopics.map(t=>`<div class="trend-item" style="display:flex;align-items:center;gap:8px;padding:8px 16px;background:var(--bg2);border-radius:20px;cursor:pointer" onclick="navigate('topic','${t.name}')">${t.icon}<span style="font-size:14px;font-weight:600">${t.name}</span></div>`).join('')}
        </div>
      </div>
    `:''}
    <div style="padding:12px 16px 8px">
      <div style="font-size:13px;font-weight:700;color:var(--text2);text-transform:uppercase;margin-bottom:8px">推荐话题</div>
    </div>
    <div style="padding:0 16px">
      ${TOPICS_DATA.map(t=>`
        <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)">
          <div style="width:48px;height:48px;border-radius:12px;background:var(--bg2);display:flex;align-items:center;justify-content:center;font-size:24px">${t.icon}</div>
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:15px">${t.name}</div>
            <div style="font-size:13px;color:var(--text2)">${t.posts} 条帖子</div>
          </div>
          <button class="${t.following?'fbtn following':'fbtn'}" onclick="toggleTopicFollow(this,'${t.name}')">${t.following?'正在关注':'关注'}</button>
        </div>
      `).join('')}
    </div>
  `;
}
function toggleTopicFollow(btn,topic){
  const t = TOPICS_DATA.find(x=>x.name===topic);
  if(t) t.following=!t.following;
  if(btn.classList.contains('following')){
    btn.classList.remove('following');
    btn.classList.add('fbtn');
    btn.textContent='关注';
    btn.style.cssText='';
  } else {
    btn.classList.add('following');
    btn.textContent='正在关注';
    btn.style.cssText='background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700';
  }
}

function renderTopicPage(topic){
  const main = document.getElementById('mainContent');
  const tweets = DB.tweets.filter(t => t.text.includes(topic) || t.name.includes(topic));
  main.innerHTML=`
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('topics')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div>
          <div class="page-title">${topic}</div>
          <div style="font-size:13px;color:var(--text2)">话题</div>
        </div>
      </div>
    </div>
    <div style="padding:16px;border-bottom:1px solid var(--border)">
      <div style="font-size:14px;color:var(--text2);line-height:1.6">关注此话题，获取相关内容最新动态</div>
      <div style="margin-top:12px;display:flex;gap:8px">
        <button class="fbtn" onclick="navigate('topics')">返回话题列表</button>
        <button class="fbtn following" onclick="this.textContent=this.textContent==='正在关注'?'关注':'正在关注';this.style.background=this.textContent==='正在关注'?'transparent':'var(--text)';this.style.color=this.textContent==='正在关注'?'var(--text)':'var(--bg)';this.style.borderColor=this.textContent==='正在关注'?'var(--border)':'transparent'">正在关注</button>
      </div>
    </div>
    ${tweets.length>0?`<div class="feed">${tweets.map(t=>renderTweet(t)).join('')}</div>`:'<div class="empty-state" style="padding:40px 0"><h3>暂无相关帖子</h3><p>成为第一个讨论这个话题的人吧！</p></div>'}
  `;
}

// ===== FOLLOWING / FOLLOWERS =====
// ===== 关注/粉丝列表（真实 API）=====
function _renderFollowPage(type){
  const main = document.getElementById('mainContent');
  const cu = currentUser() || state.user;
  const backTarget = state.viewingUserId ? 'user' : 'profile';
  const targetId = state.viewingUserId || (cu && cu.id);
  const title = type === 'following' ? '正在关注' : '关注者';
  const countLabel = type === 'following'
    ? ((cu.following_count || cu.following || 0) + ' 正在关注')
    : ((cu.followers_count || cu.followers || 0) + ' 关注者');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:20px">
          <button class="back-btn" onclick="navigate('${backTarget}')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
          <div>
            <div style="font-size:17px;font-weight:800">${escapeHtml(cu.name||'用户')}</div>
            <div style="font-size:13px;color:var(--text2)">${countLabel}</div>
          </div>
        </div>
      </div>
    </div>
    <div id="followListBody"><div style="padding:32px;text-align:center;color:var(--text2)">加载中...</div></div>
  `;
  if(!targetId){ document.getElementById('followListBody').innerHTML='<div class="empty-state"><h3>请先登录</h3></div>'; return; }
  var apiCall = type === 'following' ? UsersAPI.following(targetId) : UsersAPI.followers(targetId);
  apiCall.then(function(users){
    var body = document.getElementById('followListBody');
    if(!body) return;
    if(!users || users.length === 0){
      body.innerHTML = type === 'following'
        ? '<div class="empty-state"><h3>还没有关注任何人</h3><p>关注更多人，发现精彩内容</p></div>'
        : '<div class="empty-state"><h3>还没有关注者</h3><p>分享你的内容，吸引关注</p></div>';
      return;
    }
    body.innerHTML = users.map(function(u){ return renderFollowItem(u); }).join('');
  }).catch(function(){
    var body = document.getElementById('followListBody');
    if(body) body.innerHTML = '<div class="empty-state"><h3>加载失败</h3><p>请稍后重试</p></div>';
  });
}

function renderFollowing(){ _renderFollowPage('following'); }
function renderFollowers(){ _renderFollowPage('followers'); }

function renderFollowItem(u){
  var handle = (u.handle||u.username||'').replace('@','');
  var avatarHtml = u.avatarUrl
    ? `<img src="${u.avatarUrl}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;cursor:pointer;flex-shrink:0" onclick="navigate('user','${handle}')" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="fa" style="background:${u.avatarBg};width:48px;height:48px;font-size:18px;cursor:pointer;display:none" onclick="navigate('user','${handle}')">${u.avatar}</div>`
    : `<div class="fa" style="background:${u.avatarBg};width:48px;height:48px;font-size:18px;cursor:pointer" onclick="navigate('user','${handle}')">${u.avatar}</div>`;
  var isFollowing = u.is_following || false;
  return `
    <div class="fi" style="padding:16px">
      ${avatarHtml}
      <div class="fi-info" style="flex:1">
        <div class="fi-name" onclick="navigate('user','${handle}')">${escapeHtml(u.name||handle)}</div>
        <div class="fi-handle">@${escapeHtml(handle)}</div>
        ${u.bio ? `<div style="font-size:14px;color:var(--text2);margin-top:4px">${escapeHtml(u.bio.slice(0,80))}</div>` : ''}
        ${u.followers !== undefined ? `<div style="font-size:12px;color:var(--text2);margin-top:2px">${u.followers} 关注者</div>` : ''}
      </div>
      <button class="${isFollowing?'fbtn following':'fbtn'}" onclick="toggleFollowItem(this,'${handle}')">${isFollowing?'正在关注':'关注'}</button>
    </div>
  `;
}

function toggleFollowItem(btn, handle){
  var isNowFollowing = btn.classList.contains('following');
  var apiCall = isNowFollowing ? UsersAPI.unfollow(handle) : UsersAPI.follow(handle);
  btn.disabled = true;
  apiCall.then(function(){
    if(isNowFollowing){
      btn.classList.remove('following');
      btn.textContent = '关注';
      btn.style.cssText = '';
    } else {
      btn.classList.add('following');
      btn.textContent = '正在关注';
      btn.style.cssText = 'background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700';
    }
    btn.disabled = false;
  }).catch(function(){
    showToast('操作失败，请重试', 'error');
    btn.disabled = false;
  });
}

// renderFollowingFeed 使用 API 数据
function loadFollowStates(){ /* 已改为 API 管理，无需 localStorage */ }

// ===== LIKERS LIST =====
function openLikersModal(postId){
  document.getElementById('likersModal').classList.add('active');
  const body = document.getElementById('likersListBody');
  body.innerHTML = '<div style="padding:32px;text-align:center;color:var(--text2)">加载中...</div>';
  // 调后端 API 获取点赞用户
  PostsAPI.likers(postId).then(function(users){
    if(!users || users.length === 0){
      body.innerHTML = '<div class="empty-state"><h3>还没有人喜欢</h3></div>';
      return;
    }
    body.innerHTML = users.map(function(u){
      var handle = (u.handle||u.username||'').replace('@','');
      var avatarHtml = u.avatarUrl
        ? '<img src="'+u.avatarUrl+'" style="width:40px;height:40px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><div class="ta" style="background:'+u.avatarBg+';width:40px;height:40px;font-size:16px;display:none">'+u.avatar+'</div>'
        : '<div class="ta" style="background:'+u.avatarBg+';width:40px;height:40px;font-size:16px">'+u.avatar+'</div>';
      return '<div class="liker-item">'+
        '<div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer" onclick="closeLikersModal();navigate(\'user\',\''+handle+'\')">'+
          avatarHtml+
          '<div style="flex:1;min-width:0">'+
            '<div style="font-weight:700;font-size:15px">'+escapeHtml(u.name||handle)+'</div>'+
            '<div style="color:var(--text2);font-size:14px">@'+escapeHtml(handle)+'</div>'+
          '</div>'+
        '</div>'+
      '</div>';
    }).join('');
  }).catch(function(){
    body.innerHTML = '<div class="empty-state"><h3>加载失败</h3><p>请稍后重试</p></div>';
  });
}

// ===== NEW MESSAGE =====
function openNewMsgModal(){
  document.getElementById('newMsgModal').classList.add('active');
  setTimeout(()=>document.getElementById('newMsgRecipient').focus(),50);
}
function closeNewMsgModal(){
  document.getElementById('newMsgModal').classList.remove('active');
  document.getElementById('newMsgRecipient').value='';
  document.getElementById('newMsgText').value='';
  const sg = document.getElementById('newMsgSuggestions');
  if(sg){ sg.style.display='none'; sg.innerHTML=''; }
}
function searchMsgRecipient(q){
  const sg = document.getElementById('newMsgSuggestions');
  if(!sg) return;
  if(!q || q.length < 1){ sg.style.display='none'; return; }
  let candidates = [];
  // 从 API 缓存的对话用户中搜索
  _conversations.forEach(c=>{
    if(c.other_user){
      const h = (c.other_user.username||'').toLowerCase();
      if(h.includes(q.toLowerCase())){
        candidates.push({name:c.other_user.username, handle:c.other_user.username, avatar:c.other_user.username[0]?.toUpperCase()||'?', avatarBg:c.other_user.avatar?'transparent':'linear-gradient(135deg,#667eea,#764ba2)'});
      }
    }
  });
  // 从注册用户库搜索
  try{
    const allUsers = JSON.parse(localStorage.getItem('yan_auth_users')||'{}');
    const me = isLoggedIn() ? currentUser().handle : null;
    Object.values(allUsers).forEach(u=>{
      if(me && ('@'+u.handle===me || u.handle===me)) return;
      const h = (u.handle||'').toLowerCase();
      const n = (u.name||'').toLowerCase();
      if(h.includes(q.toLowerCase())||n.includes(q.toLowerCase())){
        if(!candidates.find(c=>c.handle===u.handle)){
          candidates.push({name:u.name||u.handle, handle:u.handle, avatar:(u.name||'用').slice(0,1), avatarBg:u.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)'});
        }
      }
    });
  } catch(e){}
  candidates = candidates.slice(0,6);
  if(candidates.length===0){ sg.style.display='none'; return; }
  sg.innerHTML = candidates.map(u=>`
    <div onclick="selectMsgRecipient('${u.handle}')" style="display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;transition:background .15s" onmouseenter="this.style.background='var(--hover)'" onmouseleave="this.style.background=''">
      <div style="width:36px;height:36px;border-radius:50%;background:${u.avatarBg};display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:15px;flex-shrink:0">${u.avatar}</div>
      <div>
        <div style="font-weight:700;font-size:14px">${u.name}</div>
        <div style="font-size:13px;color:var(--text2)">@${u.handle}</div>
      </div>
    </div>
  `).join('');
  sg.style.display='block';
}
function selectMsgRecipient(handle){
  const input = document.getElementById('newMsgRecipient');
  if(input) input.value = handle;
  const sg = document.getElementById('newMsgSuggestions');
  if(sg){ sg.style.display='none'; }
  document.getElementById('newMsgText')?.focus();
}
function startNewMessage(){
  const recipient = document.getElementById('newMsgRecipient').value.trim();
  const text = document.getElementById('newMsgText').value.trim();
  if(!recipient){ showToast('请输入用户名'); return; }
  if(!text){ showToast('请输入消息内容'); return; }
  const cleanHandle = recipient.replace(/^@/,'');
  // 查找已有对话
  const existingConv = _conversations.find(c=>c.other_user?.username === cleanHandle);
  if(existingConv){
    closeNewMsgModal();
    navigate('messages');
    setTimeout(()=>openChat(existingConv.id),100);
    return;
  }
  // 通过 API 创建新对话
  (async function(){
    try {
      if(typeof MessagesAPI !== 'undefined'){
        const result = await MessagesAPI.create(cleanHandle, text);
        closeNewMsgModal();
        navigate('messages');
        // 刷新对话列表
        await loadConversations();
        // 打开新对话
        if(result.conversation_id){
          setTimeout(()=>openChat(result.conversation_id),100);
        }
        return;
      }
    } catch(e){
      showToast('发送失败: ' + e.message, 'error');
      return;
    }
    // 本地回退
    let name = cleanHandle, avatar = cleanHandle[0]?.toUpperCase()||'?', avatarBg = 'linear-gradient(135deg,#667eea,#764ba2)';
    try{
      const allUsers = JSON.parse(localStorage.getItem('yan_auth_users')||'{}');
      const found = Object.values(allUsers).find(u=>u.handle===cleanHandle||u.handle==='@'+cleanHandle);
      if(found){ name=found.name||cleanHandle; avatar=(found.name||cleanHandle).slice(0,1); if(found.avatarBg) avatarBg=found.avatarBg; }
    } catch(e){}
    const newId = Date.now();
    const newMsg = { id:newId, other_user:{username:cleanHandle}, last_message:{content:text}, unread_count:0, updated_at:new Date().toISOString() };
    _conversations.unshift(newMsg);
    DB.messages.unshift({ id:newId, name, handle:'@'+cleanHandle, avatar, avatarBg, preview:text, time:'刚刚', unread:0, messages:[{sent:true,text,time:new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),seen:true}] });
    LS.save();
    closeNewMsgModal();
    navigate('messages');
    setTimeout(()=>openChat(newId),100);
  })();
}
function closeLikersModal(){
  document.getElementById('likersModal').classList.remove('active');
}

// ===== AUTH =====
let authMode = 'login';
function renderAuth(){
  authMode = 'login';
  document.getElementById('sidebar').style.display='none';
  document.getElementById('sidebarRight').style.display='none';
  const auth = document.getElementById('authPage');
  auth.classList.add('active');
  auth.innerHTML=renderAuthForm();
}
function renderAuthForm(){
  return `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-logo">言</div>
        <h1 class="auth-title">${authMode==='login'?'登录到你的账号':'创建账号'}</h1>
        <p class="auth-sub">${authMode==='login'?'欢迎回来！':'加入「言」，开始你的社交之旅'}</p>
        <div class="auth-inputs">
          ${authMode==='login'?`
            <div class="ail"><label>用户名或邮箱</label><input type="text" id="loginUser" placeholder="请输入用户名或邮箱"></div>
            <div class="ail"><label>密码</label><input type="password" id="loginPass" placeholder="请输入密码"></div>
          `:`<div class="ail"><label>姓名</label><input type="text" id="regName" placeholder="请输入你的姓名"></div>
            <div class="ail"><label>用户名</label><input type="text" id="regHandle" placeholder="请输入用户名（不含@）"></div>
            <div class="ail"><label>邮箱</label><input type="email" id="regEmail" placeholder="请输入邮箱"></div>
            <div class="ail"><label>密码</label><input type="password" id="regPass" placeholder="设置密码（至少8位）"></div>`}
          <div class="auth-err" id="authErr"></div>
          <button class="abtn" onclick="handleAuth()">${authMode==='login'?'登录':'注册'}</button>
        </div>
        <div class="auth-divider">或者</div>
        <button class="abtn" style="background:#fff;color:#000;border:1px solid var(--border)" onclick="handleGoogleAuth()"><svg style="width:18px;height:18px;vertical-align:middle;margin-right:8px" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg> 使用 Google 继续</button>
        <div class="auth-switch" onclick="authMode=authMode==='login'?'register':'login';document.getElementById('authPage').innerHTML=renderAuthForm()">
          ${authMode==='login'?'没有账号？注册':'已有账号？登录'}
        </div>
      </div>
    </div>
  `;
}
function handleAuth(){
  const err = document.getElementById('authErr');
  if(authMode==='login'){
    const u = document.getElementById('loginUser').value.trim();
    const p = document.getElementById('loginPass').value;
    if(!u||!p){err.style.display='block';err.textContent='请填写所有字段';return}
    err.style.display='none';
    // 支持用户名、邮箱、手机号登录
    const result = authLoginByAny(u, p);
    if(!result.ok){err.style.display='block';err.textContent=result.msg;return}
    // 登录成功，恢复侧边栏
    restoreAuthUI(result.user);
    navigate('home');
    showToast('欢迎回来，' + (result.user.name || ''));
  } else {
    const name = document.getElementById('regName').value.trim();
    const handle = document.getElementById('regHandle').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;
    if(!name||!handle||!email||!pass){err.style.display='block';err.textContent='请填写所有字段';return}
    if(!isValidEmail(email)){err.style.display='block';err.textContent='请输入有效的邮箱地址';return}
    if(pass.length<8){err.style.display='block';err.textContent='密码至少8位';return}
    err.style.display='none';
    // 使用 auth.js 的注册逻辑
    const result = authRegister(email, pass, 'email', name);
    if(!result.ok){err.style.display='block';err.textContent=result.msg;return}
    // 注册成功后，将用户输入的 handle 覆盖 genHandle 生成的默认值
    if(handle && handle.trim()){
      const userHandle = handle.trim().startsWith('@') ? handle.trim() : '@' + handle.trim();
      updateCurrentUser({ handle: userHandle });
      result.user.handle = userHandle;
    }
    // 注册成功，恢复侧边栏
    restoreAuthUI(result.user);
    navigate('home');
    showToast('欢迎加入「言」，' + (result.user.name || ''));
  }
}
function restoreAuthUI(user){
  // 恢复侧边栏和右侧栏显示
  document.getElementById('sidebar').style.display='';
  document.getElementById('sidebarRight').style.display='';
  // 退出 auth 页面
  const auth = document.getElementById('authPage');
  if(auth) auth.classList.remove('active');
  // 更新侧边栏用户菜单
  const guestMenu = document.getElementById('guestMenu');
  if(guestMenu){
    guestMenu.outerHTML = `
    <div class="user-menu" id="userMenu" onclick="toggleUserDropdown(event)">
      <div class="av" style="background:${user.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)'}">${(user.name||'用').slice(0,1)}</div>
      <div class="user-menu-text" style="flex:1;min-width:0">
        <div class="un">${user.name||'用户'}</div>
        <div class="uh">${user.handle||'@user'}</div>
      </div>
      <div class="dots">···</div>
    </div>`;
  }
  // 发帖按钮改为已登录模式
  const postBtn = document.querySelector('.post-btn');
  if(postBtn) postBtn.onclick = function(){ openPostModal(); };
  // 同步更新 state.user 为当前用户信息
  Object.assign(state.user, {
    identifier: user.identifier || state.user.identifier,
    name: user.name || state.user.name,
    handle: user.handle || state.user.handle,
    avatarBg: user.avatarBg || state.user.avatarBg,
    bio: user.bio || state.user.bio,
    location: user.location || state.user.location,
    verified: user.verified || false,
    followers: user.followers || 0,
    following: user.following || 0,
    posts: user.posts || 0,
    liked: user.liked || 0
  });
}
function handleGoogleAuth(){
  // 模拟 Google OAuth：使用固定的模拟账号，保证每次登录是同一个用户
  // 真实环境需替换为真实 OAuth 流程（Google Sign-In SDK）
  const GOOGLE_MOCK_EMAIL = 'google_user@yan.com';
  const GOOGLE_MOCK_PWD   = 'google_oauth_fixed_token';
  const GOOGLE_DISPLAY    = 'Google 用户';

  // 先尝试登录（账号已存在）
  let result = authLogin(GOOGLE_MOCK_EMAIL, GOOGLE_MOCK_PWD, 'email');
  if(!result.ok){
    // 账号不存在则注册
    result = authRegister(GOOGLE_MOCK_EMAIL, GOOGLE_MOCK_PWD, 'email', GOOGLE_DISPLAY);
  }
  if(result.ok){
    restoreAuthUI(result.user);
    navigate('home');
  } else {
    showToast('Google 登录失败，请稍后再试');
  }
}

// ===== INTERACTIONS =====
async function doLike(id,btn){
  if(!requireLogin()) return;
  const u = currentUser() || {};

  // 尝试 API 点赞（Django session 认证）
  if(typeof PostsAPI !== 'undefined'){
    try {
      const result = await PostsAPI.like(id);
      btn.classList.toggle('liked', result.liked);
      const lk=document.getElementById('lk-'+id);
      if(lk)lk.textContent=f(result.likes_count);
      return;
    } catch(err) {
      console.warn('[言] API 点赞失败，回退本地:', err.message);
    }
  }

  // 本地回退
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  t.liked=!t.liked;
  t.likes = Math.max(0, t.likes + (t.liked?1:-1));
  LS.save();
  btn.classList.toggle('liked',t.liked);
  const lk=document.getElementById('lk-'+id);
  if(lk)lk.textContent=f(t.likes);
  if(t.liked && t.handle !== u.handle){
    addNotification('like','赞了你的帖子',{target:t.text.length>20?t.text.slice(0,20)+'...':t.text,tweetId:t.id});
  }
}
function doRetweet(id,btn){
  if(!requireLogin()) return;
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  // 弹出选择：普通转推 or 引用转推
  showRetweetMenu(id,btn);
}
function showRetweetMenu(id,btn){
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  // 移除已有的菜单
  document.querySelectorAll('.rt-menu').forEach(m=>m.remove());
  const menu=document.createElement('div');
  menu.className='rt-menu';
  menu.style.cssText='position:absolute;bottom:100%;left:50%;transform:translateX(-50%);background:var(--bg3);border:1px solid var(--border);border-radius:12px;overflow:hidden;z-index:300;min-width:180px;box-shadow:0 4px 12px rgba(0,0,0,.4);margin-bottom:4px';
  menu.innerHTML=`
    <div class="d-item" onclick="doNormalRetweet(${id});this.parentElement.remove()"><svg viewBox="0 0 24 24" fill="var(--green)"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88z"/></svg> 转推</div>
    <div class="d-item" onclick="openQuoteModal(${id});this.parentElement.remove()"><svg viewBox="0 0 24 24" fill="var(--accent)"><path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"/></svg> 引用转推</div>
  `;
  btn.style.position='relative';
  btn.appendChild(menu);
  setTimeout(()=>{document.addEventListener('click',function rm(e){if(!menu.contains(e.target)){menu.remove();document.removeEventListener('click',rm)}}) },10);
}
function doNormalRetweet(id){
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  t.retweeted=!t.retweeted;
  t.retweets+=t.retweeted?1:-1;
  LS.save();
  // 模拟收到转帖通知
  if(t.retweeted && t.handle !== (currentUser()||{}).handle){
    addNotification('retweet','转帖了你的帖子',{target:t.text.length>20?t.text.slice(0,20)+'...':t.text,tweetId:t.id});
  }
  // 刷新当前页面以更新UI
  if(state.currentPage==='home')renderHome();
  else if(state.currentPage==='post')renderPostDetail(id);
  else if(state.currentPage==='profile')renderProfile();
  else if(state.currentPage==='bookmarks')renderBookmarks();
  else if(state.currentPage==='explore')renderExplore();
}
function openQuoteModal(id){
  state.quoteTweetId=id;
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  // 预览引用的帖子
  const preview=document.getElementById('quotePreview');
  preview.innerHTML=`
    <div class="quote-preview-card" style="padding:12px;border:1px solid var(--border);border-radius:16px;cursor:pointer">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
        <div class="ta" style="background:${t.avatarBg};width:20px;height:20px;font-size:10px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center">${t.avatar}</div>
        <span style="font-weight:700;font-size:13px">${t.name}</span>
        <span style="color:var(--text2);font-size:13px">${t.handle}</span>
      </div>
      <div style="font-size:14px;color:var(--text);line-height:1.5;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${t.text}</div>
    </div>
  `;
  document.getElementById('quoteModal').classList.add('active');
  setTimeout(()=>document.getElementById('quoteText').focus(),50);
}
function closeQuoteModal(){
  document.getElementById('quoteModal').classList.remove('active');
  document.getElementById('quoteText').value='';
  document.getElementById('quotePostBtn').disabled=true;
  document.getElementById('quotePreview').innerHTML='';
  state.quoteTweetId=null;
}
function updateQuoteBtn(){
  document.getElementById('quotePostBtn').disabled=document.getElementById('quoteText').value.trim().length===0;
}
function submitQuoteRetweet(){
  const text=document.getElementById('quoteText').value.trim();
  const quoteId=state.quoteTweetId;
  if(!text||!quoteId)return;
  const qt=DB.tweets.find(x=>x.id===quoteId);
  if(!qt)return;
  const viewsOptions=['15','28','47','89','124'];
  const u = currentUser() || {};
  const t={id:Date.now(),name:u.name||'用户',handle:u.handle||'@user',verified:u.verified||false,time:'刚刚',text,avatar:(u.name||'用').slice(0,1),avatarBg:u.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)',likes:0,retweets:0,replies:0,views:viewsOptions[Math.floor(Math.random()*viewsOptions.length)],liked:false,retweeted:false,bookmarked:false,quoteTweet:quoteId};
  DB.tweets.unshift(t);
  // 增加原帖转推数
  qt.retweets++;
  LS.save();
  closeQuoteModal();
  if(state.currentPage==='home')renderHome();
  else if(state.currentPage==='post')renderPostDetail(quoteId);
}
function toggleFollow(btn){
  if(!requireLogin()) return;
  const isFollowing = btn.textContent.trim() === '正在关注';
  // 尝试获取对应的 handle（从最近的 .fi 元素中的 handle 数据）
  const fiEl = btn.closest('.fi');
  const handleEl = fiEl ? fiEl.querySelector('.fi-handle') : null;
  const handle = handleEl ? handleEl.textContent.trim() : null;
  if(isFollowing){
    btn.textContent = '关注';
    btn.classList.remove('following');
    btn.style.cssText = '';
  } else {
    btn.textContent = '正在关注';
    btn.classList.add('following');
    btn.style.cssText = 'background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700';
    btn.onmouseout=function(){this.style.cssText='background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700'};
  }
  // 持久化关注状态到 LocalStorage
  if(handle && typeof saveFollowState === 'function'){
    saveFollowState(handle, !isFollowing);
  }
}
function openReplyModal(id){
  if(!requireLogin()) return;
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  openPostModal();
  document.getElementById('modalText').value='@'+t.handle.replace('@','')+' ';
}
function openPostModal(){
  if(!requireLogin()) return;
  document.getElementById('postModal').classList.add('active');
  replyScope='everyone';
  const span = document.querySelector('.reply-scope-btn span');
  if(span) span.textContent='所有人可以回复';
  state.editingTweetId=null;
  document.getElementById('modalPostBtn').textContent='发帖';
  // 更新弹窗头像为当前用户
  const u = currentUser();
  const avEl = document.getElementById('modalAv');
  if(avEl && u){
    avEl.textContent = (u.name||'用').slice(0,1);
    if(u.avatarBg) avEl.style.background = u.avatarBg;
  }
  setTimeout(()=>document.getElementById('modalText').focus(),50);
}
function closePostModal(){
  document.getElementById('postModal').classList.remove('active');
  document.getElementById('modalText').value='';
  document.getElementById('modalPostBtn').disabled=true;
  document.getElementById('modalPostBtn').textContent='发帖';
  state.editingTweetId=null;
  replyScope='everyone';
  clearComposeMedia();
  state.selectedLocation = null;
  const locTag = document.getElementById('selectedLocationTag'); if(locTag) locTag.remove();
  const span = document.querySelector('.reply-scope-btn span');
  if(span) span.textContent='所有人可以回复';
}
function updateModalPostBtn(){
  const v=document.getElementById('modalText').value.trim();
  const hasMedia = state.composeMedia && state.composeMedia.length > 0;
  document.getElementById('modalPostBtn').disabled=v.length===0&&!hasMedia;
}
function submitPost(){
  if(!requireLogin()) return;
  const v=document.getElementById('modalText').value.trim();
  const hasMedia = state.composeMedia && state.composeMedia.length > 0;
  if(!v && !hasMedia) return;
  const u = currentUser() || {};

  if(state.editingTweetId){
    // 编辑已有帖子 — 暂不支持API编辑，保留本地
    const t = DB.tweets.find(x=>x.id===state.editingTweetId);
    if(t){ t.text = v; t.edited = true; LS.save(); }
    state.editingTweetId = null;
    document.getElementById('modalPostBtn').textContent = '发帖';
  } else {
    // 优先走 API 创建帖子
    if(typeof PostsAPI !== 'undefined'){
      var btn = document.getElementById('modalPostBtn');
      if(btn){ btn.disabled = true; btn.textContent = '发送中...'; }

      // 检查是否有图片需要上传
      var hasImage = state.composeMedia && state.composeMedia.length > 0 && state.composeMedia[0].url;
      if(hasImage){
        // FormData 方式上传图片
        PostsAPI.createWithMedia(v, state.composeMedia, state.selectedLocation).then(function(post){
          closePostModal();
          showToast('发帖成功', 'success');
          if(state.currentPage==='home') renderHome();
          else if(state.currentPage==='profile') renderProfile();
        }).catch(function(err){
          showToast('发帖失败: ' + err.message, 'error');
          if(btn){ btn.disabled = false; btn.textContent = '发帖'; }
        });
      } else {
        // 纯文本发帖
        PostsAPI.create(v, null, state.selectedLocation).then(function(post){
          closePostModal();
          showToast('发帖成功', 'success');
          if(state.currentPage==='home') renderHome();
          else if(state.currentPage==='profile') renderProfile();
        }).catch(function(err){
          showToast('发帖失败: ' + err.message, 'error');
          if(btn){ btn.disabled = false; btn.textContent = '发帖'; }
        });
      }
      return;
    }

    // 本地回退
    const viewsOptions=['12','32','58','103','156','234'];
    const t={
      id:Date.now(), name:u.name||'用户', handle:u.handle||'@user',
      verified:u.verified||false, time:'刚刚', createdAt:Date.now(),
      text:v, avatar:(u.name||'用').slice(0,1),
      avatarBg:u.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)',
      likes:0,retweets:0,replies:0,
      views:viewsOptions[Math.floor(Math.random()*viewsOptions.length)],
      liked:false,retweeted:false,bookmarked:false
    };
    if(state.composeMedia && state.composeMedia.length > 0){
      t.media = state.composeMedia.map(m=>({url:m.url}));
    }
    if(state.selectedLocation){ t.location = state.selectedLocation; }
    DB.tweets.unshift(t);
    LS.save();
  }
  closePostModal();
  state.selectedLocation = null;
  const locTag = document.getElementById('selectedLocationTag'); if(locTag) locTag.remove();
  if(state.currentPage==='home'){renderHome();}
  else if(state.currentPage==='profile'){renderProfile();}
}
function openShareModal(id){
  document.getElementById('shareModal').classList.add('active');
  const base = window.location.hostname === 'localhost' ? window.location.origin : 'https://yan.kunshagj.com';
  document.getElementById('shareUrlText').textContent= base + '/post/' + id;
}
function closeShareModal(){document.getElementById('shareModal').classList.remove('active')}
function copyShareUrl(){
  navigator.clipboard.writeText(document.getElementById('shareUrlText').textContent).then(()=>{
    const btn=document.querySelector('.copy-btn');
    btn.textContent='已复制！';
    setTimeout(()=>btn.textContent='复制链接',1500);
  });
}
function openMoreMenu(id,event){
  const body=document.getElementById('moreModalBody');
  const t=DB.tweets.find(x=>x.id===id);
  const myHandle = isLoggedIn() ? currentUser().handle : '';
  const isMine = t && (myHandle && t.handle === myHandle);
  body.innerHTML=`
    <div class="d-item" onclick="toggleBookmarkFromMore(${id});closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg> ${t&&t.bookmarked?'从书签中移除':'添加到书签'}</div>
    ${isMine ? `
    <div class="d-divider"></div>
    <div class="d-item" onclick="pinTweet(${id});closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg> ${t&&t.pinned?'取消置顶':'置顶帖子'}</div>
    <div class="d-item" onclick="editTweet(${id});closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 000-1.41l-2.34-2.34a.996.996 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg> 修改帖子</div>
    <div class="d-item" onclick="changeWhoCanReply(${id});closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z"/></svg> 谁可以回复</div>
    <div class="d-divider"></div>
    <div class="d-item danger" onclick="deleteTweet(${id});closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg> 删除帖子</div>
    ` : `
    <div class="d-divider"></div>
    <div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm2.07-7.75l-.9.92C12.45 11.9 12 13.5 12 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg> 不感兴趣</div>
    <div class="d-item" onclick="muteUser('${t?t.handle:''}');closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0021 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 003.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg> 屏蔽 @${t?t.handle:''}</div>
    <div class="d-item" onclick="blockUser('${t?t.handle:''}');closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.902 7.902 0 014 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.902 7.902 0 0120 12c0 4.42-3.58 8-8 8z"/></svg> 屏蔽 @${t?t.handle:''}</div>
    <div class="d-item" onclick="closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z"/></svg> 举报帖子</div>
    `}
    <div class="d-divider"></div>
    <div class="d-item" onclick="copyTweetLink(${id});closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg> 复制链接</div>
    <div class="d-item" onclick="navigate('user','${t?t.handle:''}');closeMoreMenu()"><svg viewBox="0 0 24 24"><path d="M5.651 19h12.698c-.337-1.8-1.023-3.21-1.945-4.19C15.318 13.65 13.838 13 12 13s-3.317.65-4.404 1.81c-.922.98-1.608 2.39-1.945 4.19z"/></svg> 查看个人资料</div>
  `;
  document.getElementById('moreModal').classList.add('active');
}
function pinTweet(id){
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  // 取消其他置顶
  DB.tweets.forEach(x=>{if(x.pinned)x.pinned=false});
  t.pinned=!t.pinned;
  LS.save();
  if(state.currentPage==='home')renderHome();
  else if(state.currentPage==='profile')renderProfile();
}
function editTweet(id){
  const t=DB.tweets.find(x=>x.id===id);
  if(!t)return;
  openPostModal();
  state.editingTweetId=id;
  document.getElementById('modalText').value=t.text;
  document.getElementById('modalPostBtn').textContent='修改';
  updateModalPostBtn();
}
function muteUser(handle){
  if(!DB.mutedUsers) DB.mutedUsers = [];
  const h = handle.startsWith('@') ? handle : '@'+handle;
  if(DB.mutedUsers.includes(h)){
    DB.mutedUsers = DB.mutedUsers.filter(x=>x!==h);
    showToast('已取消静音 '+h);
  } else {
    DB.mutedUsers.push(h);
    showToast('已静音 '+h+'，其帖子将不再显示在你的时间线');
    // 如果在 home 页面，立即刷新以隐藏被静音用户的帖子
    if(state.currentPage==='home') renderHome();
  }
  LS.save();
  closeMoreMenu();
}
function blockUser(handle){
  if(!DB.blockedUsers) DB.blockedUsers = [];
  const h = handle.startsWith('@') ? handle : '@'+handle;
  if(DB.blockedUsers.includes(h)){
    DB.blockedUsers = DB.blockedUsers.filter(x=>x!==h);
    showToast('已取消屏蔽 '+h);
  } else {
    DB.blockedUsers.push(h);
    showToast('已屏蔽 '+h+'，你们将无法互相看到对方内容');
    if(state.currentPage==='home') renderHome();
    else if(state.currentPage==='profile') navigate('home');
  }
  LS.save();
  closeMoreMenu();
}
function changeWhoCanReply(id){
  const options = ['所有人', '你关注的人', '仅提及的人'];
  const t = DB.tweets.find(tw=>tw.id===id);
  if(!t)return;
  const cur = t.replyScope||0;
  const next = (cur+1)%3;
  t.replyScope = next;
  showToast(`回复权限已更改为：${options[next]}`);
  closeMoreMenu();
}
function closeMoreMenu(){document.getElementById('moreModal').classList.remove('active')}
function toggleBookmarkFromMore(id){
  // 优先走 API
  if(typeof BookmarksAPI !== 'undefined'){
    BookmarksAPI.toggle(id).then(function(data){
      showToast(data.bookmarked ? '已添加到书签' : '已从书签移除', 'success');
      // 更新本地状态
      var t = DB.tweets.find(function(x){return x.id===id;});
      if(t) t.bookmarked = !!data.bookmarked;
    }).catch(function(err){
      showToast('操作失败: ' + err.message, 'error');
    });
    return;
  }
  // 本地回退
  var t=DB.tweets.find(x=>x.id===id);
  if(t){t.bookmarked=!t.bookmarked; LS.save();}
  showToast(t&&t.bookmarked?'已添加到书签':'已从书签移除', 'success');
}
function copyTweetLink(id){openShareModal(id)}
function deleteTweet(id){
  if(!requireLogin()) return;
  // 优先走 API 删除
  if(typeof PostsAPI !== 'undefined'){
    PostsAPI.delete(id).then(function(){
      var el = document.getElementById('tweet-'+id);
      if(el) el.remove();
      showToast('帖子已删除', 'success');
    }).catch(function(err){
      showToast('删除失败: ' + err.message, 'error');
    });
    return;
  }
  // 本地回退
  DB.tweets=DB.tweets.filter(x=>x.id!==id);
  LS.save();
  document.getElementById('tweet-'+id)?.remove();
}
function toggleDropdown(id){
  const el=document.getElementById(id);
  const wasActive=el.classList.contains('active');
  closeAllDropdowns();
  if(!wasActive)el.classList.add('active');
}
function closeAllDropdowns(){
  document.querySelectorAll('.dropdown').forEach(d=>d.classList.remove('active'));
}

// ===== EMOJI PICKER =====
const EMOJI_CATEGORIES=[
  {name:'最近使用',icon:'🕐',emojis:[]},
  {name:'表情',icon:'😀',emojis:'😀😃😄😁😅😂🙂😉😊😍🤩😘😎🥳🤗🤔🧐😇😈🤡💀👻🙈🙉🙊❤️🧡💛💚💙💜🖤🤍💔😢😭😤🤯😳🥺😴🤮🤠🥴🤧🤠'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'手势',icon:'👋',emojis:'👋🤝👏🙌🎯💪🏋️🙋🤷🙆💁'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'人物',icon:'👤',emojis:'👶🧒👦👧🧑👱👨👩👴👵🧓'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'动物',icon:'🐶',emojis:'🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🙈🙉🙊🐔🐧🐦🐤🐣🐥🦆🦅🦉🦇🐺🐗🐴🦄🐝🐛🦋🐌🐞🐜'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'食物',icon:'🍕',emojis:'🍎🍐🍊🍋🍌🍉🍇🍓🫐🍈🍒🍑🥭🍍🥥🥝🍅🍆🥑🥦🥬🥒🌶️🌽🥕🧄🧅🥔🍠🫘🥜🍞🥐🥖🧀🍳🥩🍗🍖🌭🍔🍟🍕🥪🌮🌯🥗🥙🫔🍜🍝🍲🍛🍣🍱🥟🦪🍤🍙🍚🍘🍥🥠🥮🍢🍡🍧🍨🍦🥧🧁🍰🎂🍮🍬🍭🍫🍿🍩🍪🌰☕🍵🥤🍺🍻🥂🍷🥃🍸🍹'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'旅行',icon:'🚀',emojis:'🏠🏢🏣🏤🏥🏦🏨🏩🏪🏫🏬🏭🏯🏰🗼🗽⛪🕌🛕🕍⛩️🕋⛲⛺🌁🌃🏙️🌄🌅🌆🌇🌉♨️🎪🚂🚃🚄🚅🚆🚇🚈🚉🚊🚝🚞🚋🚌🚍🚎🚐🚑🚒🚓🚔🚕🚖🚗🚘🚙🚚🚛🚜🛴🚲🛵🏍️✈️🛩️🛫🛬🪂💺🚀🛸🛎️🧳'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'活动',icon:'🎉',emojis:'🎃🎄🎆🎇🧨✨🎈🎉🎊🎋🎍🎎🎏🎐🎑🧧🎀🎁🎗️🎟️🎫🎖️🏆🏅🥇🥈🥉⚽⚾🥎🏀🏐🏈🏉🎾🥏🎳🏏🏑🏒🥍🏓🏸🥊🥋🥅⛳⛸️🎣🤿🎽🎿🛷🥌🎯'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'物品',icon:'💡',emojis:'💡🔦🕯🧯🛢💸💵💴💶💷🪙💰💳💎⚖️🪜🧰🪛🔧🔩⚙️🧲🔫💣🧨🪓🔪🗡⚔️🛡🚬⚰️🏺🔮📿🧿💈⚗️🔭🔬🕳🩹🩺💊💉🩸🧬🧫🦠🩻🩼'.split(/(?:)/u).filter(e=>e.trim())},
  {name:'符号',icon:'✅',emojis:'✅❌⚠️🔴🟠🟡🟢🔵🟣⚫⚪🟤💯🆕🆗🆒🆓🔢🔣🔡🔠🆔🔱📛🔴🟠🟡🟢🔵💜🖤🤍💔❣️💕💞💓💗💖💘💝💘💟☮️✝️☯️🕉☸️✡️🔯🕎♈♉♊♋♌♍♎♏♐♑♒♓⛎🔀🔁🔂▶️⏩⏭⏯◀️⏪⏮🔼⏫🔽⏬⏸⏹⏺⏏🎦🔅🔆📶📳📴♀️♂️⚧✖️➕➖➗🟰♾️‼️⁉️❓❔❕'.split(/(?:)/u).filter(e=>e.trim())},
];
let emojiPickerInit=false;
let homeEmojiPickerInit=false;
let _lastFocusedInput=null;
let _emojiRecent=[];
try{_emojiRecent=JSON.parse(localStorage.getItem('yan_emoji_recent')||'[]')}catch(e){}

function renderEmojiPickerHTML(containerId){
  var html='<div class="ep-search"><input placeholder="搜索表情" oninput="filterEmojiPicker(this.value,\''+containerId+'\')"></div>';
  html+='<div class="ep-tabs">';
  EMOJI_CATEGORIES.forEach(function(cat,i){
    html+='<button class="ep-tab'+(i===0?' active':'')+'" onclick="switchEmojiTab(this,\''+containerId+'\','+i+')" title="'+cat.name+'">'+cat.icon+'</button>';
  });
  html+='</div><div class="ep-body" id="'+containerId+'Body">';
  EMOJI_CATEGORIES.forEach(function(cat,i){
    var list=(i===0)?_emojiRecent:cat.emojis;
    html+='<div class="ep-section'+(i===0?' active':'')+'" data-cat="'+i+'">';
    if(i===0&&list.length===0) html+='<div style="text-align:center;padding:20px;color:var(--text2);font-size:13px">使用过的表情会显示在这里</div>';
    list.forEach(function(e){html+='<button class="ep-btn" onclick="pickEmoji(\''+e+'\',\''+containerId+'\')">'+e+'</button>';});
    html+='</div>';
  });
  html+='</div>';
  return html;
}

function initEmojiPicker(){
  if(emojiPickerInit && document.getElementById('emojiPicker') && document.getElementById('emojiPicker').children.length > 0) return;
  emojiPickerInit=true;
  var picker=document.getElementById('emojiPicker');
  if(!picker)return;
  picker.innerHTML=renderEmojiPickerHTML('emojiPicker');
}
function initHomeEmojiPicker(){
  if(homeEmojiPickerInit && document.getElementById('homeEmojiPicker') && document.getElementById('homeEmojiPicker').children.length > 0) return;
  homeEmojiPickerInit=true;
  var picker=document.getElementById('homeEmojiPicker');
  if(!picker)return;
  picker.innerHTML=renderEmojiPickerHTML('homeEmojiPicker');
}
function switchEmojiTab(tab,containerId,catIndex){
  var container=document.getElementById(containerId);
  if(!container)return;
  container.querySelectorAll('.ep-tab').forEach(function(t){t.classList.remove('active')});
  tab.classList.add('active');
  container.querySelectorAll('.ep-section').forEach(function(s){s.classList.remove('active')});
  var section=container.querySelector('.ep-section[data-cat="'+catIndex+'"]');
  if(section)section.classList.add('active');
}
function filterEmojiPicker(q,containerId){
  var container=document.getElementById(containerId);
  if(!container)return;
  var sections=container.querySelectorAll('.ep-section');
  sections.forEach(function(s){
    var btns=s.querySelectorAll('.ep-btn');
    var anyVisible=false;
    btns.forEach(function(b){
      var match=!q||b.textContent.includes(q);
      b.style.display=match?'':'none';
      if(match)anyVisible=true;
    });
    s.style.display=anyVisible?'':'none';
    if(q&&anyVisible)s.classList.add('active');
  });
  if(!q){
    sections.forEach(function(s,i){s.classList.toggle('active',i===0)});
    container.querySelectorAll('.ep-tab').forEach(function(t,i){t.classList.toggle('active',i===0)});
  }
}
function pickEmoji(e,containerId){
  _emojiRecent=_emojiRecent.filter(function(x){return x!==e});
  _emojiRecent.unshift(e);
  if(_emojiRecent.length>30)_emojiRecent.pop();
  try{localStorage.setItem('yan_emoji_recent',JSON.stringify(_emojiRecent))}catch(ex){}
  insertEmoji(e);
}
function toggleEmoji(ctx){
  // 关闭 GIF picker
  document.querySelectorAll('.gif-picker.active').forEach(p=>p.classList.remove('active'));
  if(ctx==='home'){
    initHomeEmojiPicker();
    const picker=document.getElementById('homeEmojiPicker');
    if(picker)picker.classList.toggle('active');
  }else{
    initEmojiPicker();
    const picker=document.getElementById('emojiPicker');
    if(picker)picker.classList.toggle('active');
  }
}
function insertEmoji(e){
  let ta=_lastFocusedInput||document.querySelector('.cin:focus,.ri-textarea:focus,#modalText:focus,#chatInput:focus');
  if(ta){
    const s=ta.selectionStart||ta.value.length;
    ta.value=ta.value.slice(0,s)+e+ta.value.slice(ta.selectionEnd||s);
    ta.selectionStart=ta.selectionEnd=s+e.length;
    ta.focus();
    if(ta.id==='modalText')updateModalPostBtn();
    if(ta.classList.contains('cin'))updateComposeBtn();
    if(ta.id==='chatInput')toggleSendBtn();
  }
  document.querySelectorAll('.emoji-picker.active').forEach(p=>p.classList.remove('active'));
}

// ===== GIF PICKER =====
// 内置 GIF 数据（国内可访问的 CDN gif 链接 + 分类关键词）

// 渲染 GIF 列表
function renderGifGrid(data, gridEl){
  if(!gridEl) return;
  gridEl.innerHTML = data.map(g=>`
    <div class="gif-item" onclick="pickGif('${g.id}')" data-keywords="${g.keywords}" title="${g.label}">
      <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${g.color}22;border-radius:6px;font-size:36px;cursor:pointer">${g.emoji||g.label.split(' ')[0]}</div>
      <div class="gif-item-label">${g.label.split(' ').slice(1).join(' ')||g.label}</div>
    </div>
  `).join('');
}

function initGifPicker(){
  if(document.getElementById('gifPicker'))return;
  const emojiPicker=document.getElementById('emojiPicker');
  if(!emojiPicker)return;
  const parent=emojiPicker.parentElement;
  const picker=document.createElement('div');
  picker.className='gif-picker';
  picker.id='gifPicker';
  picker.innerHTML=`
    <input class="gif-search" placeholder="搜索 GIF..." oninput="filterGifs(this.value,'gifGrid')">
    <div class="gif-grid" id="gifGrid"></div>
  `;
  parent.insertBefore(picker,emojiPicker);
  renderGifGrid(GIF_DATA, picker.querySelector('#gifGrid'));
}
function toggleGif(ctx){
  // 关闭所有 emoji picker
  document.querySelectorAll('.emoji-picker.active').forEach(p=>p.classList.remove('active'));
  if(ctx==='home'){
    const picker=document.getElementById('homeGifPicker');
    if(picker){
      picker.classList.toggle('active');
      // 首次打开时渲染真实 GIF 图片
      const grid = picker.querySelector('.gif-grid');
      if(grid && picker.classList.contains('active') && !grid.querySelector('img')){
        renderGifGrid(GIF_DATA, grid);
      }
    }
  }else{
    initGifPicker();
    const picker=document.getElementById('gifPicker');
    if(picker)picker.classList.toggle('active');
  }
}
function filterGifs(query,gridId){
  const grid=document.getElementById(gridId||'gifGrid');
  if(!grid)return;
  const q=query.trim().toLowerCase();
  if(!q){
    renderGifGrid(GIF_DATA, grid);
    return;
  }
  const filtered = GIF_DATA.filter(g=>g.keywords.includes(q)||g.label.includes(q));
  if(filtered.length > 0){
    renderGifGrid(filtered, grid);
  } else {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;color:var(--text2);font-size:14px">没有找到相关 GIF</div>`;
  }
}
function pickGif(id){
  const gif=GIF_DATA.find(g=>g.id===id);
  if(!gif)return;
  // 将 GIF 以特殊标记插入，发帖时识别并渲染为图片
  let ta=_lastFocusedInput||document.querySelector('.cin:focus,.ri-textarea:focus,#modalText:focus,#chatInput:focus');
  if(ta){
    const gifMark = `[GIF:${gif.id}]`;
    const s=ta.selectionStart||ta.value.length;
    ta.value=ta.value.slice(0,s)+gifMark+ta.value.slice(ta.selectionEnd||s);
    ta.selectionStart=ta.selectionEnd=s+gifMark.length;
    ta.focus();
    if(ta.id==='modalText')updateModalPostBtn();
    if(ta.classList.contains('cin'))updateComposeBtn();
    if(ta.id==='chatInput')toggleSendBtn();
    // 在聊天中直接发送图片消息
    if(ta.id==='chatInput' && activeChat){
      ta.value=''; // 清空再用图片消息发送
      const now=new Date();
      const timeStr=now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
      const body=document.getElementById('chatBody');
      if(body){
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;margin-bottom:12px';
        wrapper.innerHTML = `
          <div style="font-size:64px;line-height:1;cursor:pointer">${gif.emoji||gif.label.split(' ')[0]}</div>
          <div class="chat-time" style="margin-top:4px">${timeStr}</div>
        `;
        body.appendChild(wrapper);
        body.scrollTop=body.scrollHeight;
      }
    }
  }
  document.querySelectorAll('.gif-picker.active').forEach(p=>p.classList.remove('active'));
}

// ===== 回复范围 =====
let replyScope = 'everyone'; // 'everyone' | 'followed' | 'mentioned'
function toggleReplyScope(){
  const old = document.getElementById('replyScopeMenu');
  if(old){ old.remove(); return; }
  const btn = document.querySelector('.reply-scope-btn');
  if(!btn) return;
  const rect = btn.getBoundingClientRect();
  const menu = document.createElement('div');
  menu.id = 'replyScopeMenu';
  menu.style.cssText = 'position:fixed;z-index:9999;background:var(--bg);border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.4);overflow:hidden;min-width:280px';
  menu.style.top = (rect.bottom + 4) + 'px';
  menu.style.left = (rect.left - 80) + 'px';
  const scopes = [
    { key:'everyone', label:'所有人可以回复', desc:'任何人都可以回复你的帖子', icon:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="6" ry="4"/><path d="M4 12c0-4.4 3.6-8 8-8m0 16c-1.7 0-3.3-3-4-6.3"/><path d="M6.3 7.6c-3.8 2.2-3.8 5.7 0 8.8"/><path d="M8 4.7c-2.2 3.8-2.2 8.7 0 12.6"/><path d="M16 4.7c2.2 3.8 2.2 8.7 0 12.6"/><path d="M17.7 7.6c3.8 2.2 3.8 5.7 0 8.8"/><path d="M20 12c0-4.4-3.6-8-8-8"/><path d="M4 12h16"/>' },
    { key:'followed', label:'你关注的人可以回复', desc:'仅你关注的人可以回复', icon:'<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>' },
    { key:'mentioned', label:'你提及的人可以回复', desc:'仅你 @ 的人可以回复', icon:'<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>' }
  ];
  menu.innerHTML = scopes.map(s => `
    <div class="rs-item${replyScope === s.key ? ' rs-active' : ''}" onclick="selectReplyScope('${s.key}')" style="display:flex;align-items:center;gap:12px;padding:12px 16px;cursor:pointer;transition:background .15s">
      <svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:currentColor;flex-shrink:0;color:var(--text2)">${s.icon}</svg>
      <div style="flex:1">
        <div style="font-size:15px;font-weight:600">${s.label}</div>
        <div style="font-size:13px;color:var(--text2)">${s.desc}</div>
      </div>
      ${replyScope === s.key ? '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:var(--accent)"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>' : ''}
    </div>
  `).join('');
  document.body.appendChild(menu);
  // click outside to close
  setTimeout(() => {
    document.addEventListener('click', function closeScope(e){
      if(!e.target.closest('#replyScopeMenu') && !e.target.closest('.reply-scope-btn')){
        menu.remove();
        document.removeEventListener('click', closeScope);
      }
    });
  }, 10);
}
function selectReplyScope(key){
  replyScope = key;
  const menu = document.getElementById('replyScopeMenu');
  if(menu) menu.remove();
  const span = document.querySelector('.reply-scope-btn span');
  if(span){
    const labels = { everyone:'所有人可以回复', followed:'你关注的人可以回复', mentioned:'你提及的人可以回复' };
    span.textContent = labels[key] || '所有人可以回复';
  }
}

// ===== CLICK OUTSIDE =====
document.addEventListener('click',function(e){
  if(!e.target.closest('.dropdown')&&!e.target.closest('[onclick*="toggleDropdown"]')&&!e.target.closest('#userMenu')){
    closeAllDropdowns();
  }
  if(!e.target.closest('#postModal')&&!e.target.closest('.post-btn')&&!e.target.closest('#modalPostBtn')){
    // don't close modal from outside
  }
  if(!e.target.closest('#shareModal'))closeShareModal();
  if(!e.target.closest('#moreModal')&&!e.target.closest('.more-btn'))closeMoreMenu();
  if(!e.target.closest('#likersModal')&&!e.target.closest('.likers-trigger'))closeLikersModal();
  if(!e.target.closest('#quoteModal')&&!e.target.closest('.ab.rt'))closeQuoteModal();
  // 关闭转推下拉菜单
  if(!e.target.closest('.rt-menu')&&!e.target.closest('.ab.rt'))document.querySelectorAll('.rt-menu').forEach(m=>m.remove());
  // 关闭回复范围菜单
  if(!e.target.closest('#replyScopeMenu')&&!e.target.closest('.reply-scope-btn')){
    const m = document.getElementById('replyScopeMenu'); if(m) m.remove();
  }
  // 关闭 GIF/表情选择器（点击外部区域时）
  if(!e.target.closest('.gif-picker')&&!e.target.closest('[onclick*="toggleGif"]')){
    document.querySelectorAll('.gif-picker.active').forEach(p=>p.classList.remove('active'));
  }
  if(!e.target.closest('.emoji-picker')&&!e.target.closest('[onclick*="toggleEmoji"]')&&!e.target.closest('[onclick*="toggleEmojiPicker"]')){
    document.querySelectorAll('.emoji-picker.active').forEach(p=>p.classList.remove('active'));
    document.querySelectorAll('.emoji-picker.show').forEach(p=>p.classList.remove('show'));
  }
});

// ===== INFINITE SCROLL =====
let scrollTimer = null;
window.addEventListener('scroll', function(){
  if(scrollTimer) return;
  scrollTimer = setTimeout(()=>{
    scrollTimer = null;
    const scrollBottom = window.innerHeight + window.scrollY;
    const docHeight = document.documentElement.scrollHeight;
    const threshold = 200; // 距离底部200px时触发

    if(docHeight - scrollBottom < threshold){
      if(state.currentPage === 'home' && state.homeHasMore){
        loadMoreHome();
      }
    }
  }, 150);
});

// ===== INIT =====
// Initial navigation is handled by DOMContentLoaded callback in initAuth above

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){
    closePostModal();
    closeShareModal();
    closeMoreMenu();
    closeQuoteModal();
    closeLikersModal();
    closeAllDropdowns();
    document.querySelectorAll('.rt-menu').forEach(m=>m.remove());
  }
  if(e.key==='n'&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('input,textarea')){
    openPostModal();
  }
  if(e.key==='/'&&!e.target.closest('input,textarea')){
    e.preventDefault();
    navigate('search');
  }
  if(e.key==='g'&&!e.target.closest('input,textarea')){
    if(e.ctrlKey||e.metaKey)return;
    navigate('home');
  }
  if(e.key==='r'&&!e.target.closest('input,textarea')){
    navigate('notifications');
  }
  if(e.key==='m'&&!e.target.closest('input,textarea')){
    navigate('messages');
  }
  if(e.key==='p'&&!e.target.closest('input,textarea')){
    navigate('profile');
  }
});

// ===== HELP CENTER =====
function renderHelp(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">帮助中心</div>
      </div>
    </div>
    <div style="padding:16px">
      <div style="font-size:20px;font-weight:800;margin-bottom:20px">我们随时为你提供帮助</div>
      <div class="search-bar" style="margin-bottom:24px">
        <div class="sbw">
          <svg viewBox="0 0 24 24" fill="var(--text2)"><path d="M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904 1.178-1.177 1.904-2.801 1.904-4.596 0-3.59-2.91-6.5-6.5-6.5z"/></svg>
          <input class="sin" placeholder="搜索帮助内容" style="flex:1">
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px">
        ${[
          {title:'账号管理',desc:'管理你的账号设置',icon:'🔑'},
          {title:'隐私与安全',desc:'了解隐私保护措施',icon:'🔒'},
          {title:'发帖与互动',desc:'学习如何发帖和互动',icon:'✍️'},
          {title:'通知设置',desc:'管理通知偏好',icon:'🔔'},
          {title:'举报与屏蔽',desc:'了解内容审核机制',icon:'🛡️'},
          {title:'付费订阅',desc:'了解专业版功能',icon:'⭐'}
        ].map(item=>`
          <div style="padding:16px;background:var(--bg2);border-radius:12px;cursor:pointer;transition:background .2s" onmouseenter="this.style.background='var(--bg3)'" onmouseleave="this.style.background='var(--bg2)'">
            <div style="font-size:24px;margin-bottom:8px">${item.icon}</div>
            <div style="font-weight:700;font-size:15px;margin-bottom:4px">${item.title}</div>
            <div style="font-size:13px;color:var(--text2)">${item.desc}</div>
          </div>
        `).join('')}
      </div>
      <div style="font-size:15px;font-weight:700;margin-bottom:12px">常见问题</div>
      <div style="display:flex;flex-direction:column;gap:1px">
        ${[
          {q:'如何重置密码？',a:'前往「设置和隐私」>「账户」页面，点击"修改密码"，输入当前密码和新密码后保存即可。如忘记当前密码，请在登录页点击"忘记密码"通过邮箱重置。'},
          {q:'如何保护账号安全？',a:'建议开启双因素认证（2FA）、使用强密码（大小写字母+数字+特殊字符，至少12位）、不要在公共设备上勾选"记住我"、定期检查登录设备列表，发现异常登录立即下线并修改密码。'},
          {q:'如何举报垃圾信息？',a:'点击帖子右上角的"..."菜单，选择"举报"选项，按提示选择举报类别（垃圾信息/骚扰/仇恨言论等），提交后我们的审核团队会尽快处理。'},
          {q:'如何删除帖子？',a:'点击自己的帖子右上角"..."菜单，选择"删除"，确认后该帖子将从你的个人资料和时间线中移除。注意：被他人转推和引用的内容可能仍在他们的页面显示。'},
          {q:'如何设置双因素认证？',a:'前往「设置和隐私」>「安全」>「双因素认证」，选择认证方式（短信验证码 / 身份验证器 App / 安全密钥），按引导完成绑��。建议使用 Google Authenticator 或 1Password 等工具。'},
          {q:'如何联系我们？',a:'如有任何疑问或建议，可通过以下方式联系我们：① 私信 @言支持 官方账号；② 发送邮件至 support@yan-app.com；③ 在帮助中心提交工单。工作时间 9:00-18:00 通常 2 小时内回复。'}
        ].map((item,i)=>`
          <div style="padding:16px;background:var(--bg2);cursor:pointer;transition:background .2s" onmouseenter="this.style.background='var(--bg3)'" onmouseleave="this.style.background='var(--bg2)'" onclick="toggleFaq(this)">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:15px;font-weight:600">${item.q}</span>
              <svg viewBox="0 0 24 24" fill="var(--text2)" style="width:20px;height:20px;transition:transform .2s" class="faq-arrow"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>
            </div>
            <div class="faq-answer" style="max-height:0;overflow:hidden;transition:max-height .3s ease,margin .3s ease;margin-top:0;font-size:14px;color:var(--text2);line-height:1.7">${item.a}</div>
          </div>
        `).join('')}
      </div>
      <div style="text-align:center;padding:24px;color:var(--text2);font-size:13px">
        如仍有疑问，请联系 <span style="color:var(--accent);cursor:pointer">@言支持</span>
      </div>
    </div>
  `;
}

// ===== PREMIUM SUBSCRIPTION =====
function renderPremium(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">专业版</div>
      </div>
    </div>
    <div style="padding:24px 16px;text-align:center;background:linear-gradient(135deg,#1d3a5f 0%,#0f212e 100%)">
      <div style="font-size:32px;margin-bottom:12px">⭐</div>
      <div style="font-size:24px;font-weight:800;margin-bottom:8px">升级到 言 专业版</div>
      <div style="font-size:15px;color:var(--text2);max-width:360px;margin:0 auto;line-height:1.5">解锁更多高级功能，让你的社交体验更上一层楼</div>
    </div>
    <div style="padding:16px">
      <div style="display:flex;gap:12px;margin-bottom:20px">
        <div style="flex:1;padding:16px;background:var(--bg2);border-radius:16px;text-align:center;border:1px solid var(--border)">
          <div style="font-size:13px;color:var(--text2);margin-bottom:8px">月度会员</div>
          <div style="font-size:28px;font-weight:800;margin-bottom:4px">¥30</div>
          <div style="font-size:13px;color:var(--text2);margin-bottom:12px">/月</div>
          <button class="fbtn" onclick="navigate('premium');closeMoreMenu()" style="width:100%;justify-content:center;background:var(--accent);color:#fff;border:none">订阅</button>
        </div>
        <div style="flex:1;padding:16px;background:var(--bg2);border-radius:16px;text-align:center;border:2px solid var(--accent);position:relative">
          <div style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:var(--accent);color:#fff;font-size:11px;font-weight:700;padding:2px 10px;border-radius:99px">推荐</div>
          <div style="font-size:13px;color:var(--text2);margin-bottom:8px">年度会员</div>
          <div style="font-size:28px;font-weight:800;margin-bottom:4px">¥288</div>
          <div style="font-size:13px;color:var(--text2);margin-bottom:12px">¥24/月 · 省¥72</div>
          <button class="fbtn" onclick="navigate('premium');closeMoreMenu()" style="width:100%;justify-content:center;background:var(--accent);color:#fff;border:none">订阅</button>
        </div>
      </div>
      <div style="font-size:15px;font-weight:700;margin-bottom:12px">专业版功能</div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:24px">
        ${[
          {title:'编辑帖子',desc:'发布后30分钟内无限次编辑',icon:'✏️'},
          {title:'撤销发帖',desc:'发布时提供撤销窗口',icon:'⏪'},
          {title:'长帖模式',desc:'支持最长25,000字符',icon:'📝'},
          {title:'加粗与斜体',desc:'更丰富的文字格式',icon:'💎'},
          {title:'自定义主题',desc:'创建你的专属主题配色',icon:'🎨'},
          {title:'书签文件夹',desc:'用文件夹整理你的书签',icon:'📁'},
          {title:'优先支持',desc:'获取专属客服支持',icon:'🛎️'},
          {title:'无广告',desc:'纯净浏览体验',icon:'🚀'}
        ].map(f=>`
          <div style="display:flex;align-items:center;gap:12px">
            <div style="font-size:20px">${f.icon}</div>
            <div style="flex:1">
              <div style="font-weight:700;font-size:14px">${f.title}</div>
              <div style="font-size:13px;color:var(--text2)">${f.desc}</div>
            </div>
          </div>
        `).join('')}
      </div>
      <div style="padding:12px;border:1px solid var(--border);border-radius:12px;text-align:center;color:var(--text2);font-size:13px">
        订阅服务由 言 Corp. 提供。价格可能因地区而异。可随时取消。
      </div>
    </div>
  `;
}

// ===== ACCESSIBILITY =====
function renderAccessibility(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">辅助功能</div>
      </div>
    </div>
    <div style="padding:16px">
      <div style="font-size:15px;color:var(--text2);margin-bottom:20px">管理你的辅助功能设置，让 言 更易于使用。</div>
      ${[
        {title:'高对比度',desc:'增加颜色对比度，让文字更易辨认',toggle:false},
        {title:'减少动画',desc:'减少界面动画和过渡效果',toggle:false},
        {title:'减少透明度',desc:'移除透明效果，提高可读性',toggle:false},
        {title:'图片替代文本',desc:'自动为图片添加描述文字',toggle:true},
        {title:'大字模式',desc:'增大界面文字尺寸',toggle:false},
        {title:'视频字幕',desc:'自动为视频生成字幕',toggle:true},
        {title:'键盘导航',desc:'启用完整键盘导航支持',toggle:true}
      ].map(item=>`
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 0;border-bottom:1px solid var(--border)">
          <div style="flex:1;margin-right:16px">
            <div style="font-weight:700;font-size:15px">${item.title}</div>
            <div style="font-size:13px;color:var(--text2);margin-top:2px">${item.desc}</div>
          </div>
          <div style="width:48px;height:28px;border-radius:14px;cursor:pointer;position:relative;transition:background .3s;background:${item.toggle?'var(--accent)':'var(--border)'}" onclick="toggleSwitch(this)">
            <div style="width:22px;height:22px;border-radius:50%;background:#fff;position:absolute;top:3px;left:${item.toggle?'23px':'3px'};transition:left .3s;box-shadow:0 1px 3px rgba(0,0,0,.3)"></div>
          </div>
        </div>
      `).join('')}
      <div style="padding:20px 0;text-align:center;color:var(--text2);font-size:13px">
        更多辅助功能设置请访问 <span style="color:var(--accent);cursor:pointer" onclick="navigate('help')">帮助中心</span>
      </div>
    </div>
  `;
}
function toggleSwitch(el){
  const isOn = el.style.background.includes('var(--accent)');
  el.style.background = isOn ? 'var(--border)' : 'var(--accent)';
  const dot = el.querySelector('div');
  dot.style.left = isOn ? '3px' : '23px';
}

// ===== EDIT PROFILE MODAL =====
function openEditProfileModal(){
  const u = currentUser() || state.user;
  const overlay = document.createElement('div');
  overlay.className='modal-overlay';
  overlay.id='editProfileModal';
  overlay.innerHTML = `
    <div class="modal" style="max-width:520px;max-height:90vh;overflow-y:auto">
      <div class="modal-header">
        <button class="modal-close" onclick="closeEditProfileModal()">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </button>
        <div style="font-size:17px;font-weight:800">编辑个人资料</div>
        <button class="modal-btn primary" onclick="saveProfile()" style="border-radius:9999px;padding:8px 20px;font-size:14px">保存</button>
      </div>
      <div class="modal-body">
        <div class="profile-cover" id="editCoverEl" style="height:160px;border-radius:0;background:${u.coverImg ? '' : (u.coverBg||'linear-gradient(135deg,#1a1a2e,#16213e)')};background-image:${u.coverImg ? `url('${u.coverImg}')` : ''};background-size:cover;background-position:center;cursor:pointer;display:flex;align-items:center;justify-content:center" onclick="changeProfileCover(this)">
          <svg viewBox="0 0 24 24" fill="var(--text2)" style="width:32px;height:32px"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
        </div>
        <div style="margin-top:-48px;margin-left:16px;margin-bottom:24px">
          <div id="editAvatarEl" class="av" style="width:80px;height:80px;font-size:32px;${u.avatarImg ? `background-image:url('${u.avatarImg}');background-size:cover;background-position:center;` : `background:${u.avatarBg||'linear-gradient(135deg,#667eea,#764ba2)'};`}border:4px solid var(--bg);cursor:pointer" onclick="changeProfileAvatar(this)">${u.avatarImg ? '' : u.name.slice(0,1)}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:16px">
          <div>
            <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:6px">姓名</label>
            <input type="text" id="editName" value="${u.name}" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px">
          </div>
          <div>
            <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:6px">个人简介</label>
            <textarea id="editBio" maxlength="160" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px;resize:none;min-height:80px;font-family:inherit;line-height:1.5">${u.bio||''}</textarea>
            <div style="text-align:right;font-size:12px;color:var(--text2);margin-top:4px"><span id="bioCount">${(u.bio||'').length}</span>/160</div>
          </div>
          <div>
            <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:6px">所在地</label>
            <input type="text" id="editLocation" value="${u.location||''}" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px">
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(()=>{overlay.classList.add('active');document.getElementById('editName').focus()},10);
  setTimeout(()=>{
    const bioEl = document.getElementById('editBio');
    if(bioEl) bioEl.addEventListener('input',function(){document.getElementById('bioCount').textContent=this.value.length});
  },50);
}
function closeEditProfileModal(){
  const m = document.getElementById('editProfileModal');
  if(m){m.classList.remove('active');setTimeout(()=>m.remove(),200)}
}
function saveProfile(){
  const name = document.getElementById('editName').value.trim();
  const bio = document.getElementById('editBio').value.trim();
  const location = document.getElementById('editLocation').value.trim();
  if(!name) return;
  // 读取头像图片（用户上传的 dataUrl）
  const avatarEl = document.getElementById('editAvatarEl');
  const coverEl = document.getElementById('editCoverEl');
  const avatarImgData = avatarEl && avatarEl.dataset.imgData;
  const coverImgData = coverEl && coverEl.dataset.imgData;
  const avatarBg = avatarEl ? (avatarEl.style.backgroundImage && avatarEl.dataset.imgData ? '' : avatarEl.style.background) : null;

  // 压缩图片 dataUrl，超过 100KB 则等比压缩
  function compressDataUrl(dataUrl, maxKB){
    if(!dataUrl || !dataUrl.startsWith('data:image')) return dataUrl;
    if(dataUrl.length < maxKB * 1024) return dataUrl;
    return new Promise(function(resolve){
      const img = new Image();
      img.onload = function(){
        const canvas = document.createElement('canvas');
        const scale = Math.sqrt((maxKB * 1024 * 0.75) / dataUrl.length);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = function(){ resolve(dataUrl); };
      img.src = dataUrl;
    });
  }

  // 获取当前用户 handle（用于同步已发帖子的昵称）
  const oldHandle = isLoggedIn() ? currentUser().handle : state.user.handle;

  function applyProfileSave(finalAvatarImg, finalCoverImg){
    // 优先走 API 保存
    (async function(){
      try {
        if(typeof updateProfileAPI === 'function' && isLoggedIn()){
          const data = { name: name, bio: bio, location: location };
          await updateProfileAPI(data);
          // 上传头像
          if(finalAvatarImg){
            try {
              // base64 转 Blob 上传
              const blob = await (await fetch(finalAvatarImg)).blob();
              if(typeof uploadAvatarAPI === 'function'){
                await uploadAvatarAPI(blob);
              }
            } catch(e){ console.error('Avatar upload failed:', e); }
          }
        }
      } catch(e){
        console.error('Profile API save failed:', e);
      }
    })();

    // 更新 state.user（兜底 + 本地即时显示）
    state.user.name = name;
    state.user.bio = bio;
    state.user.location = location;
    if(finalAvatarImg){
      state.user.avatarImg = finalAvatarImg;
      state.user.avatarBg = '';
    } else if(avatarBg) {
      state.user.avatarBg = avatarBg;
    }
    if(finalCoverImg){
      state.user.coverImg = finalCoverImg;
      state.user.coverBg = '';
    } else if(coverEl) {
      state.user.coverBg = coverEl.style.background;
    }
    // 同步更新 auth.js 中的当前用户
    if(isLoggedIn() && typeof updateCurrentUser === 'function'){
      const updates = { name, bio, location };
      if(finalAvatarImg) updates.avatarImg = finalAvatarImg;
      else if(avatarBg) updates.avatarBg = avatarBg;
      if(finalCoverImg) updates.coverImg = finalCoverImg;
      updateCurrentUser(updates);
    }
    // 同步已发帖子的昵称和头像
    if(oldHandle){
      const newAvatarBg = finalAvatarImg ? '' : (avatarBg || state.user.avatarBg);
      DB.tweets.forEach(t => {
        if(t.handle === oldHandle){
          t.name = name;
          t.avatar = name.slice(0, 1);
          if(newAvatarBg) t.avatarBg = newAvatarBg;
        }
      });
    }
    LS.save();
    closeEditProfileModal();
    renderProfile();
    showToast('个人资料已保存');
  }

  // 异步压缩再保存
  Promise.all([
    avatarImgData ? compressDataUrl(avatarImgData, 100) : Promise.resolve(null),
    coverImgData ? compressDataUrl(coverImgData, 150) : Promise.resolve(null)
  ]).then(function(results){
    applyProfileSave(results[0], results[1]);
  });
}

// ===== SEND IMAGE MESSAGE =====
function sendImageMsg(){
  // 用隐藏的 file input 触发文件选择
  let fileInput = document.getElementById('_chatImgInput');
  if(!fileInput){
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = '_chatImgInput';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
    fileInput.addEventListener('change', function(){
      const file = this.files && this.files[0];
      if(!file || !activeChat) { this.value=''; return; }
      const now = new Date();
      const timeStr = now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
      const cb = document.getElementById('chatBody');
      if(!cb){ this.value=''; return; }

      // API 模式：上传图片并发送
      if(typeof MessagesAPI !== 'undefined' && activeChat._conversationId){
        const reader = new FileReader();
        reader.onload = function(e){
          // 显示发送中的图片
          const wrapper = document.createElement('div');
          wrapper.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;margin-bottom:12px;opacity:0.6';
          wrapper.innerHTML = `
            <img src="${e.target.result}" style="max-width:200px;max-height:200px;border-radius:16px;object-fit:cover" />
            <div class="chat-time" style="margin-top:4px">${timeStr} · 发送中...</div>
          `;
          cb.appendChild(wrapper);
          cb.scrollTop = cb.scrollHeight;

          // 将 base64 转 Blob 发送（暂不支持图片私信，仅本地展示）
          // TODO: 后端添加图片私信支持后对接
          wrapper.style.opacity = '1';
          wrapper.querySelector('.chat-time').textContent = timeStr + ' · 已发送';
        };
        reader.readAsDataURL(file);
        this.value = '';
        return;
      }

      // 本地回退
      const reader = new FileReader();
      reader.onload = function(e){
        const dataUrl = e.target.result;
        activeChat.messages = activeChat.messages || [];
        activeChat.messages.push({sent:true,text:'[图片]',time:timeStr,seen:true,isImage:true,imageData:dataUrl});
        LS.save();
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;margin-bottom:12px';
        wrapper.innerHTML = `
          <img src="${dataUrl}" style="max-width:200px;max-height:200px;border-radius:16px;object-fit:cover;cursor:pointer" onclick="this.style.maxWidth=this.style.maxWidth==='100%'?'200px':'100%'" />
          <div class="chat-time seen" style="margin-top:4px">${timeStr} · 已读</div>
        `;
        cb.appendChild(wrapper);
        cb.scrollTop = cb.scrollHeight;
      };
      reader.readAsDataURL(file);
      this.value = '';
    });
  }
  fileInput.click();
}

// ===== POLL CREATOR =====
let _pollOptions = ['',''];
let _pollDuration = 24; // 小时

function openPollModal(){
  _pollOptions = ['',''];
  _pollDuration = 24;
  renderPollCreator();
}
function renderPollCreator(){
  let m = document.getElementById('pollCreatorModal');
  if(!m){
    m = document.createElement('div');
    m.className='modal-overlay';
    m.id='pollCreatorModal';
    document.body.appendChild(m);
  }
  m.innerHTML = `
    <div class="modal" style="max-width:440px">
      <div class="modal-header">
        <button class="modal-close" onclick="closePollModal()">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </button>
        <div style="font-size:17px;font-weight:800">创建投票</div>
        <button class="modal-btn primary" onclick="confirmPoll()" style="border-radius:9999px;padding:8px 20px;font-size:14px">添加</button>
      </div>
      <div class="modal-body" style="padding:20px">
        <div id="pollOptionList">
          ${_pollOptions.map((o,i)=>`
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
              <span style="font-size:15px;color:var(--text2);min-width:20px">${i+1}.</span>
              <input class="poll-option-input" value="${o}" placeholder="选项 ${i+1}" oninput="_pollOptions[${i}]=this.value" style="flex:1;padding:10px 14px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px;outline:none">
              ${_pollOptions.length>2?`<button onclick="_pollOptions.splice(${i},1);renderPollCreator()" style="width:32px;height:32px;border-radius:50%;background:transparent;border:none;cursor:pointer;color:var(--text2);display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>`:''}
            </div>
          `).join('')}
        </div>
        ${_pollOptions.length<4?`<button onclick="_pollOptions.push('');renderPollCreator()" style="display:flex;align-items:center;gap:6px;padding:8px 0;border:none;background:transparent;color:var(--accent);cursor:pointer;font-size:14px;font-weight:600"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>添加选项</button>`:''}
        <div style="margin-top:20px;border-top:1px solid var(--border);padding-top:16px">
          <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:8px">投票时长</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${[{l:'1小时',v:1},{l:'6小时',v:6},{l:'12小时',v:12},{l:'1天',v:24},{l:'3天',v:72},{l:'7天',v:168}].map(d=>`
              <button onclick="_pollDuration=${d.v};renderPollCreator()" style="padding:8px 14px;border-radius:9999px;border:1px solid ${_pollDuration===d.v?'var(--accent)':'var(--border)'};background:${_pollDuration===d.v?'rgba(29,155,240,.15)':'transparent'};color:${_pollDuration===d.v?'var(--accent)':'var(--text)'};cursor:pointer;font-size:13px;font-weight:600;transition:all .2s">${d.l}</button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  setTimeout(()=>m.classList.add('active'),10);
}
function closePollModal(){
  const m = document.getElementById('pollCreatorModal');
  if(m){m.classList.remove('active');setTimeout(()=>m.remove(),200)}
}
function confirmPoll(){
  const options = _pollOptions.filter(o=>o.trim());
  if(options.length<2){
    showToast('请至少填写 2 个选项');
    return;
  }
  closePollModal();
  // 在输入框中插入投票标记
  let ta = _lastFocusedInput || document.querySelector('.cin:focus,.ri-textarea:focus,#modalText:focus,#chatInput:focus');
  if(!ta) ta = document.querySelector('.cin') || document.getElementById('modalText') || document.getElementById('chatInput');
  if(ta){
    const pollMark = `\n📊 投票：${options.join(' | ')}（${_pollDuration>=24?(_pollDuration/24)+'天':_pollDuration+'小时'}）`;
    const s = ta.selectionStart || ta.value.length;
    ta.value = ta.value.slice(0,s) + pollMark + ta.value.slice(ta.selectionEnd||s);
    ta.selectionStart = ta.selectionEnd = s + pollMark.length;
    ta.focus();
    if(ta.id==='modalText')updateModalPostBtn();
    if(ta.classList.contains('cin'))updateComposeBtn();
    if(ta.id==='chatInput')toggleSendBtn();
  }
  showToast('投票已添加');
}

// ===== SCHEDULE MODAL =====
function openScheduleModal(){
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate()+1);
  const dateStr = tomorrow.toISOString().split('T')[0];
  const overlay = document.createElement('div');
  overlay.className='modal-overlay';
  overlay.id='scheduleModal';
  overlay.innerHTML = `
    <div class="modal" style="max-width:400px">
      <div class="modal-header">
        <button class="modal-close" onclick="closeScheduleModal()">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </button>
        <div style="font-size:17px;font-weight:800">安排发布</div>
        <button class="modal-btn primary" onclick="confirmSchedule()" style="border-radius:9999px;padding:8px 20px;font-size:14px">确认</button>
      </div>
      <div class="modal-body" style="padding:20px">
        <div style="color:var(--text2);font-size:14px;margin-bottom:20px">选择帖子发布的日期和时间</div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:6px">日期</label>
          <input type="date" id="schedDate" value="${dateStr}" min="${now.toISOString().split('T')[0]}" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px">
        </div>
        <div style="margin-bottom:16px">
          <label style="display:block;font-size:13px;color:var(--text2);margin-bottom:6px">时间</label>
          <input type="time" id="schedTime" value="09:00" style="width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-size:15px">
        </div>
        <div style="padding:12px;background:var(--bg2);border-radius:8px;font-size:13px;color:var(--text2)">
          💡 安排好的帖子会在指定时间自动发出。你可以在「已安排」页面查看和修改。
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(()=>overlay.classList.add('active'),10);
}
function closeScheduleModal(){
  const m = document.getElementById('scheduleModal');
  if(m){m.classList.remove('active');setTimeout(()=>m.remove(),200)}
}
function confirmSchedule(){
  const dateEl = document.getElementById('schedDate');
  const timeEl = document.getElementById('schedTime');
  if(!dateEl||!timeEl)return;
  const dateVal = dateEl.value;
  const timeVal = timeEl.value;
  if(!dateVal){return;}
  const scheduledAt = `${dateVal} ${timeVal||'09:00'}`;
  closeScheduleModal();
  // Show a toast notification instead of alert
  showToast(`已安排于 ${scheduledAt} 发布`);
}

// ===== LOCATION MODAL =====
const LOCATIONS_DATA = [
  {name:'北京',emoji:'🏙️'},
  {name:'上海',emoji:'🌆'},
  {name:'广州',emoji:'🌇'},
  {name:'深圳',emoji:'🌃'},
  {name:'武汉',emoji:'🌉'},
  {name:'杭州',emoji:'🏞️'},
  {name:'成都',emoji:'🎋'},
  {name:'重庆',emoji:'⛰️'},
  {name:'西安',emoji:'🏛️'},
  {name:'南京',emoji:'🌸'},
  {name:'天津',emoji:'🏟️'},
  {name:'苏州',emoji:'🏯'},
  {name:'长沙',emoji:'🌶️'},
  {name:'郑州',emoji:'🏗️'},
  {name:'济南',emoji:'⛲'},
  {name:'青岛',emoji:'🍺'},
  {name:'大连',emoji:'🏖️'},
  {name:'厦门',emoji:'🏝️'},
  {name:'昆明',emoji:'🌺'},
  {name:'哈尔滨',emoji:'❄️'},
  {name:'沈阳',emoji:'🏭'},
  {name:'福州',emoji:'🍵'},
  {name:'合肥',emoji:'🏫'},
  {name:'南昌',emoji:'🏯'},
  {name:'贵阳',emoji:'🏔️'},
  {name:'兰州',emoji:'🍜'},
  {name:'乌鲁木齐',emoji:'🐫'},
  {name:'拉萨',emoji:'🏔️'},
  {name:'南宁',emoji:'🌴'},
  {name:'海口',emoji:'🌊'},
  {name:'香港',emoji:'🏙️'},
  {name:'澳门',emoji:'🎰'},
  {name:'台北',emoji:'🏯'},
  {name:'其他位置',emoji:'📍'}
];
function openLocationModal(){
  const overlay = document.createElement('div');
  overlay.className='modal-overlay';
  overlay.id='locationModal';
  overlay.innerHTML = `
    <div class="modal" style="max-width:400px;max-height:80vh">
      <div class="modal-header">
        <button class="modal-close" onclick="closeLocationModal()">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        </button>
        <div style="font-size:17px;font-weight:800">添加位置</div>
        <button class="modal-btn" onclick="selectLocation(null)" style="border-radius:9999px;padding:8px 16px;font-size:13px;color:var(--accent);font-weight:700">删除</button>
      </div>
      <div class="modal-body">
        <div class="search-bar" style="padding:12px 16px">
          <div class="sbw">
            <svg viewBox="0 0 24 24" fill="var(--text2)"><path d="M10.25 3.75c-3.59 0-6.5 2.91-6.5 6.5s2.91 6.5 6.5 6.5c1.795 0 3.419-.726 4.596-1.904 1.178-1.177 1.904-2.801 1.904-4.596 0-3.59-2.91-6.5-6.5-6.5z"/></svg>
            <input class="sin" id="locationSearch" placeholder="搜索位置" oninput="filterLocations(this.value)" style="flex:1">
          </div>
        </div>
        <div id="geoBtnRow" style="padding:8px 16px">
          <button onclick="useCurrentLocation()" style="display:flex;align-items:center;gap:8px;width:100%;padding:12px 16px;border:2px dashed var(--border);border-radius:12px;background:transparent;color:var(--accent);cursor:pointer;font-size:14px;font-weight:600">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg> 📍 使用我的当前位置
          </button>
        </div>${renderLocationList()}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  setTimeout(()=>{overlay.classList.add('active');document.getElementById('locationSearch').focus()},10);
}
function closeLocationModal(){
  const m = document.getElementById('locationModal');
  if(m){m.classList.remove('active');setTimeout(()=>m.remove(),200)}
}
function filterLocations(q){
  const list = document.getElementById('locationList');
  if(!list)return;
  const filtered = q.trim()?LOCATIONS_DATA.filter(l=>l.name.includes(q)):LOCATIONS_DATA;
  list.innerHTML = filtered.length>0?filtered.map(l=>`
    <div class="fi" style="padding:14px 16px;cursor:pointer" onclick="selectLocation('${l.name}')">
      <div style="font-size:20px;margin-right:12px">${l.emoji}</div>
      <div style="font-size:15px">${l.name}</div>
    </div>
  `).join(''):'<div style="text-align:center;padding:24px;color:var(--text2)">没有找到相关位置</div>';
}

// 渲染位置列表（抽取为独立函数以便复用）
function renderLocationList(){
  return `<div id="locationList">
    ${LOCATIONS_DATA.map(l=>`
      <div class="fi" style="padding:14px 16px;cursor:pointer" onclick="selectLocation('${l.name}')">
        <div style="font-size:20px;margin-right:12px">${l.emoji}</div>
        <div style="font-size:15px">${l.name}</div>
      </div>
    `).join('')}
  </div>`;
}

// 使用浏览器定位获取当前位置（需要 HTTPS 或 localhost）
function useCurrentLocation(){
  const geoBtn = document.getElementById('geoBtnRow');
  if(!navigator.geolocation){
    if(geoBtn) geoBtn.innerHTML = '<div style="color:var(--text2);font-size:13px;padding:4px 0">⚠️ 浏览器不支持定位功能</div>';
    return;
  }
  if(geoBtn) geoBtn.innerHTML = '<div style="color:var(--text2);font-size:13px;padding:4px 0">📍 正在获取位置...</div>';
  navigator.geolocation.getCurrentPosition(
    function(pos){
      const { latitude, longitude } = pos.coords;
      const locName = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      if(geoBtn) geoBtn.innerHTML = `<div style="display:flex;align-items:center;gap:8px;padding:4px 0">
        <span style="color:var(--green);font-size:13px">✅ 已定位: ${locName}</span>
        <button onclick="selectLocation('${locName}')" style="padding:6px 12px;border-radius:16px;border:none;background:var(--accent);color:#fff;cursor:pointer;font-size:12px;font-weight:600">使用此位置</button>
      </div>`;
    },
    function(err){
      let msg = '定位失败';
      if(err.code === 1) msg = '定位被拒绝，请在浏览器设置中允许位置权限';
      else if(err.code === 2) msg = '无法获取位置信息';
      else if(err.code === 3) msg = '定位超时，请重试';
      if(geoBtn) geoBtn.innerHTML = `<div style="color:#f4212e;font-size:13px;padding:4px 0">⚠️ ${msg}<button onclick="useCurrentLocation()" style="margin-left:8px;padding:4px 8px;border-radius:12px;border:1px solid var(--border);background:transparent;color:var(--text);cursor:pointer;font-size:12px">重试</button></div>`;
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}
function selectLocation(loc){
  closeLocationModal();
  state.selectedLocation = loc;
  // 同时更新 compose 区域的位置标签（主页发帖框和弹窗发帖框）
  ['homeCompose', 'modalText'].forEach(textareaId => {
    const ta = document.getElementById(textareaId);
    if(!ta) return;
    let locationTag = document.getElementById('selectedLocationTag');
    if(loc){
      if(!locationTag){
        locationTag = document.createElement('div');
        locationTag.id = 'selectedLocationTag';
        locationTag.style.cssText = 'display:inline-flex;align-items:center;gap:4px;background:rgba(29,155,240,.15);color:var(--accent);border-radius:9999px;padding:4px 10px;font-size:13px;margin-bottom:8px;cursor:pointer';
        locationTag.onclick = ()=>{ state.selectedLocation = null; selectLocation(null); };
        const ctb = ta.closest('.ca');
        if(ctb){
          const ctools = ctb.querySelector('.ctools');
          if(ctools) ctools.parentNode.insertBefore(locationTag, ctools);
          else ctb.insertBefore(locationTag, ctb.firstChild);
        }
      }
      locationTag.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg> ${loc} ×`;
    } else {
      if(locationTag) locationTag.remove();
    }
  });
}

// ===== SPACE INTERACTIONS =====
function joinSpace(btn){
  if(btn.textContent==='加入收听'){
    btn.textContent='正在收听 🎧';
    btn.style.background='transparent';
    btn.style.border='1px solid var(--border)';
    btn.style.color='var(--text)';
    showToast('已加入空间，正在收听');
  } else {
    btn.textContent='加入收听';
    btn.style.cssText='';
    showToast('已离开空间');
  }
}
function scheduleSpaceReminder(btn,id){
  const s = SPACES_DATA.find(x=>x.id===id);
  if(!s)return;
  if(btn.textContent==='预约'){
    btn.textContent='已预约 ✓';
    btn.style.background='transparent';
    btn.style.border='1px solid var(--border)';
    btn.style.color='var(--text)';
    showToast(`已预约「${s.title}」的提醒`);
  } else {
    btn.textContent='预约';
    btn.style.cssText='';
    showToast('已取消预约');
  }
}

// ===== CREATE AD =====
function createNewAd(btn){
  const body = btn.closest('[style]');
  const inputs = btn.closest('div').querySelectorAll('input');
  const name = inputs[0]?.value?.trim()||'新广告活动';
  const budget = inputs[1]?.value?.trim()||'¥100';
  const maxId = ADS_DATA.length>0?Math.max(...ADS_DATA.map(a=>a.id))+1:1;
  ADS_DATA.push({id:maxId,title:name,budget,status:'active',impressions:0,clicks:0,spend:'¥0'});
  LS.save();
  closeMoreMenu();
  renderAds();
  showToast('广告创建成功！');
}

// ===== TOAST NOTIFICATION =====
function showToast(msg,duration=3000){
  let toast = document.getElementById('globalToast');
  if(!toast){
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%) translateY(20px);background:#1d9bf0;color:#fff;padding:12px 24px;border-radius:9999px;font-size:14px;font-weight:600;z-index:9999;opacity:0;transition:all .3s;pointer-events:none;white-space:nowrap;max-width:90vw;text-align:center';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity='1';
  toast.style.transform='translateX(-50%) translateY(0)';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(()=>{
    toast.style.opacity='0';
    toast.style.transform='translateX(-50%) translateY(20px)';
  },duration);
}

// ===== NOTIFICATION SETTINGS SHORTCUT =====
function openNotifSettings(){
  closeMoreMenu();
  navigate('settings');
  // 滚动到通知设置区
  setTimeout(()=>{
    const el = document.getElementById('notifSettingsSection');
    if(el) el.scrollIntoView({behavior:'smooth'});
  },200);
}

// ===== AVATAR / COVER CHANGE =====
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,#667eea,#764ba2)',
  'linear-gradient(135deg,#f093fb,#f5576c)',
  'linear-gradient(135deg,#4facfe,#00f2fe)',
  'linear-gradient(135deg,#43e97b,#38f9d7)',
  'linear-gradient(135deg,#fa709a,#fee140)',
  'linear-gradient(135deg,#a18cd1,#fbc2eb)',
  'linear-gradient(135deg,#ffecd2,#fcb69f)',
  'linear-gradient(135deg,#a1c4fd,#c2e9fb)'
];
const COVER_GRADIENTS = [
  'linear-gradient(135deg,#1a1a2e,#16213e)',
  'linear-gradient(135deg,#0f2027,#203a43,#2c5364)',
  'linear-gradient(135deg,#200122,#6f0000)',
  'linear-gradient(135deg,#093028,#237a57)',
  'linear-gradient(135deg,#141e30,#243b55)',
  'linear-gradient(135deg,#2c3e50,#4ca1af)',
  'linear-gradient(135deg,#1f1c2c,#928dab)',
  'linear-gradient(135deg,#0f0c29,#302b63,#24243e)'
];
function changeProfileAvatar(el){
  // 优先让用户上传真实图片；取消时才 fallback 到渐变色切换
  let fileInput = document.getElementById('_avatarImgInput');
  if(!fileInput){
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = '_avatarImgInput';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
    fileInput.addEventListener('change', function(){
      const file = this.files && this.files[0];
      if(!file){ this.value=''; return; }
      const reader = new FileReader();
      reader.onload = function(e){
        const dataUrl = e.target.result;
        const avatarEl = document.getElementById('editAvatarEl');
        if(avatarEl){
          avatarEl.style.background = '';
          avatarEl.style.backgroundImage = `url('${dataUrl}')`;
          avatarEl.style.backgroundSize = 'cover';
          avatarEl.style.backgroundPosition = 'center';
          avatarEl.textContent = '';
          avatarEl.dataset.imgData = dataUrl;
        }
        showToast('头像已选择，点击保存生效');
      };
      reader.readAsDataURL(file);
      this.value='';
    });
  }
  fileInput.click();
}
function changeProfileCover(el){
  let fileInput = document.getElementById('_coverImgInput');
  if(!fileInput){
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = '_coverImgInput';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
    fileInput.addEventListener('change', function(){
      const file = this.files && this.files[0];
      if(!file){ this.value=''; return; }
      const reader = new FileReader();
      reader.onload = function(e){
        const dataUrl = e.target.result;
        const coverEl = document.getElementById('editCoverEl');
        if(coverEl){
          coverEl.style.background = '';
          coverEl.style.backgroundImage = `url('${dataUrl}')`;
          coverEl.style.backgroundSize = 'cover';
          coverEl.style.backgroundPosition = 'center';
          coverEl.dataset.imgData = dataUrl;
        }
        showToast('封面已选择，点击保存生效');
      };
      reader.readAsDataURL(file);
      this.value='';
    });
  }
  fileInput.click();
}

// ===== CREATE SPACE =====
function createSpace(btn){
  const container = btn.closest('div');
  const inputs = container.querySelectorAll('input');
  const title = inputs[0]?.value?.trim()||'我的直播空间';
  const maxId = SPACES_DATA.length>0?Math.max(...SPACES_DATA.map(s=>s.id))+1:1;
  SPACES_DATA.unshift({id:maxId,title,host:(currentUser()||state.user).name,listeners:0,live:true,duration:'00:00',speakers:[(currentUser()||state.user).name]});
  LS.save();
  closeMoreMenu();
  showToast(`「${title}」已开始直播！`);
  navigate('spaces');
}

// ===== 消息列表辅助函数 =====
function renderMsgListItems(list){
  if(!list || list.length === 0){
    return '<div class="empty-state" style="padding:40px"><h3>暂无新消息</h3><p>向感兴趣的人发送私信消息吧</p></div>';
  }
  return list.map(m=>{
    const other = m.other_user || {};
    const lastMsg = m.last_message || {};
    const avatar = other.avatar
      ? `<img src="${other.avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover" onerror="this.style.display='none'">`
      : (other.username||'?')[0].toUpperCase();
    const avatarBg = other.avatar ? 'transparent' : 'linear-gradient(135deg,#667eea,#764ba2)';
    const preview = lastMsg.content || m.preview || '';
    const time = m.updated_at ? formatTime(m.updated_at) : (m.time || '');
    return `
    <div class="msg-item" id="msg-${m.id}" onclick="openChat(${m.id})">
      <div class="msg-av" style="background:${avatarBg}">${avatar}</div>
      <div class="msg-info">
        <div class="msg-name">${other.username||'未知'} <span class="msg-time">${time}</span></div>
        <div class="msg-preview">${m.unread_count>0?'<span style="color:var(--text);font-weight:700">'+escapeHtml(preview)+'</span>':escapeHtml(preview)}</div>
      </div>
      ${m.unread_count>0?'<div class="msg-unread"></div>':''}
    </div>`;
  }).join('');
}
function filterMsgList(q){
  const area = document.getElementById('msgListItems');
  if(!area) return;
  const filtered = q.trim() ? _conversations.filter(m=>{
    const name = (m.other_user?.username||'').toLowerCase();
    const preview = (m.last_message?.content||'').toLowerCase();
    return name.includes(q.toLowerCase()) || preview.includes(q.toLowerCase());
  }) : _conversations;
  area.innerHTML = renderMsgListItems(filtered);
}

// ===== 退出登录 =====
function handleLogout(){
  // 自定义确认弹层
  const existing = document.getElementById('logoutConfirm');
  if(existing){existing.remove();return;}
  const div = document.createElement('div');
  div.id = 'logoutConfirm';
  div.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:var(--bg2);border:1px solid var(--border);color:var(--text);padding:32px 28px;border-radius:16px;z-index:9999;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,.5);min-width:300px';
  div.innerHTML = `
    <div style="font-size:20px;font-weight:800;margin-bottom:8px">退出「言」?</div>
    <div style="font-size:15px;color:var(--text2);margin-bottom:24px">你可以随时重新登录</div>
    <div style="display:flex;flex-direction:column;gap:12px">
      <button onclick="confirmLogout()" style="padding:12px;border-radius:9999px;border:none;background:#f4212e;color:#fff;cursor:pointer;font-size:15px;font-weight:700;width:100%">退出登录</button>
      <button onclick="document.getElementById('logoutConfirm').remove()" style="padding:12px;border-radius:9999px;border:1px solid var(--border);background:transparent;color:var(--text);cursor:pointer;font-size:15px;font-weight:700;width:100%">取消</button>
    </div>`;
  document.body.appendChild(div);
}
function confirmLogout(){
  state.currentUser = null;
  authLogout();
  const lg = document.getElementById('logoutConfirm');
  if(lg) lg.remove();
  // 重新渲染侧边栏（不隐藏右侧栏，游客也能看到）
  renderGuestSidebar();
  navigate('home');
  showToast('已退出登录');
}

// ===== 探索页搜索联动 =====
let _exploreSearchTimer = null;
function handleExploreLiveSearch(q){
  clearTimeout(_exploreSearchTimer);
  if(!q.trim()){return;}
  _exploreSearchTimer = setTimeout(()=>{
    navigate('search', q.trim());
  }, 400);
}

// ===== FAQ 展开/收起 =====
function toggleFaq(el){
  const answer = el.querySelector('.faq-answer');
  const arrow = el.querySelector('.faq-arrow');
  const isOpen = answer.style.maxHeight !== '0px' && answer.style.maxHeight !== '';
  if(isOpen){
    answer.style.maxHeight = '0';
    answer.style.marginTop = '0';
    arrow.style.transform = 'rotate(0deg)';
  } else {
    answer.style.maxHeight = answer.scrollHeight + 'px';
    answer.style.marginTop = '12px';
    arrow.style.transform = 'rotate(180deg)';
  }
}

// ===== 媒体图片选择与预览 =====
if(!state.composeMedia) state.composeMedia = [];
function handleMediaPick(e){
  const files = Array.from(e.target.files);
  if(files.length === 0) return;
  if(state.composeMedia.length + files.length > 4){
    showToast('最多只能添加 4 张图片');
    e.target.value = '';
    return;
  }
  let loaded = 0;
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = function(ev){
      // 压缩图片：限制尺寸和质量
      compressImage(ev.target.result, 800, 0.6, function(compressed){
        state.composeMedia.push({url: compressed, name: file.name});
        loaded++;
        if(loaded === files.length){
          renderComposeMedia();
          e.target.value = '';
        }
      });
    };
    reader.readAsDataURL(file);
  });
}
// 图片压缩：限制最大宽高 + 降低质量
function compressImage(dataUrl, maxSize, quality, callback){
  const img = new Image();
  img.onload = function(){
    let w = img.width, h = img.height;
    if(w > maxSize || h > maxSize){
      if(w > h){ h = Math.round(h * maxSize / w); w = maxSize; }
      else { w = Math.round(w * maxSize / h); h = maxSize; }
    }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    const result = canvas.toDataURL('image/jpeg', quality);
    // 如果压缩后反而更大（小图），返回原图
    callback(result.length < dataUrl.length ? result : dataUrl);
  };
  img.src = dataUrl;
}
function renderComposeMedia(){
  const homePreview = document.getElementById('homeMediaPreview');
  const modalPreview = document.getElementById('modalMediaPreview');
  const media = state.composeMedia;
  const html = media.length > 0 ? `
    <div style="display:grid;grid-template-columns:repeat(${Math.min(media.length,3)},1fr);gap:4px;border-radius:12px;overflow:hidden">
      ${media.map((m,i)=>`
        <div style="position:relative;aspect-ratio:1;overflow:hidden;border-radius:8px">
          <img src="${m.url}" style="width:100%;height:100%;object-fit:cover" alt="preview">
          <button onclick="removeComposeMedia(${i})" style="position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.7);border:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1">×</button>
        </div>
      `).join('')}
    </div>
  ` : '';
  [homePreview, modalPreview].forEach(el => {
    if(el){
      el.innerHTML = html;
      el.style.display = media.length > 0 ? 'block' : 'none';
    }
  });
  updateComposeBtn();
  updateModalPostBtn();
}
function removeComposeMedia(idx){
  state.composeMedia.splice(idx, 1);
  renderComposeMedia();
}
function clearComposeMedia(){
  state.composeMedia = [];
  renderComposeMedia();
}

// ===== @提及自动补全 =====
let mentionQuery = '';
let mentionActiveIdx = -1;
let _mentionTimer = null;

function handleMentionInput(el){
  const val = el.value;
  const pos = el.selectionStart;
  const textBefore = val.slice(0, pos);
  const atMatch = textBefore.match(/@([\w\u4e00-\u9fa5]*)$/);
  const existing = document.getElementById('mentionDropdown');
  if(!atMatch){
    if(existing) existing.remove();
    mentionQuery = '';
    mentionActiveIdx = -1;
    clearTimeout(_mentionTimer);
    return;
  }
  mentionQuery = atMatch[1].toLowerCase();
  const rect = el.getBoundingClientRect();
  // 防抖 250ms 调接口
  clearTimeout(_mentionTimer);
  _mentionTimer = setTimeout(function(){
    if(!mentionQuery){ if(existing) existing.remove(); return; }
    UsersAPI.search(mentionQuery).then(function(users){
      var filtered = (users || []).slice(0, 6);
      if(filtered.length === 0){
        var d = document.getElementById('mentionDropdown');
        if(d) d.remove();
        mentionActiveIdx = -1;
        return;
      }
      var dropdown = document.getElementById('mentionDropdown');
      if(!dropdown){
        dropdown = document.createElement('div');
        dropdown.id = 'mentionDropdown';
        dropdown.style.cssText = 'position:fixed;background:var(--bg3);border:1px solid var(--border);border-radius:12px;overflow:hidden;z-index:9999;min-width:240px;box-shadow:0 8px 32px rgba(0,0,0,.5);max-height:280px;overflow-y:auto';
        document.body.appendChild(dropdown);
      }
      dropdown.style.top = (rect.top - 8) + 'px';
      dropdown.style.left = rect.left + 'px';
      mentionActiveIdx = -1;
      dropdown.innerHTML = filtered.map(function(u, i){
        var avatarHtml = u.avatarUrl
          ? `<img src="${u.avatarUrl}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div style="width:36px;height:36px;border-radius:50%;background:${u.avatarBg};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex-shrink:0;color:#fff;display:none">${u.avatar}</div>`
          : `<div style="width:36px;height:36px;border-radius:50%;background:${u.avatarBg};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex-shrink:0;color:#fff">${u.avatar}</div>`;
        var cleanHandle = (u.handle||'').replace('@','');
        return `<div class="mention-item" data-idx="${i}" onclick="insertMention('${cleanHandle}',document.activeElement)" style="display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;transition:background .15s;font-size:14px" onmouseenter="this.style.background='var(--bg2)';mentionActiveIdx=${i}" onmouseleave="this.style.background='';mentionActiveIdx=-1">
          ${avatarHtml}
          <div style="flex:1;min-width:0">
            <div style="font-weight:700">${escapeHtml(u.name)}</div>
            <div style="color:var(--text2);font-size:13px">@${escapeHtml(cleanHandle)}</div>
          </div>
        </div>`;
      }).join('');
      setTimeout(function(){
        var h = Math.min(dropdown.scrollHeight, 280);
        dropdown.style.top = Math.max(10, rect.top - h - 8) + 'px';
      }, 10);
    }).catch(function(){ /* 搜索失败静默处理 */ });
  }, 250);
}
function insertMention(handle, el){
  const dropdown = document.getElementById('mentionDropdown');
  if(dropdown) dropdown.remove();
  if(!el) return;
  const val = el.value;
  const pos = el.selectionStart;
  const atIdx = val.lastIndexOf('@', pos);
  if(atIdx === -1) return;
  el.value = val.slice(0, atIdx) + '@' + handle + ' ' + val.slice(pos);
  // 移动光标到插入位置之后
  const newPos = atIdx + handle.length + 2;
  el.setSelectionRange(newPos, newPos);
  el.focus();
  mentionQuery = '';
  mentionActiveIdx = -1;
  // 触发 input 事件以便更新字数等
  el.dispatchEvent(new Event('input', {bubbles: true}));
}
function handleMentionKeydown(el, e){
  const dropdown = document.getElementById('mentionDropdown');
  if(!dropdown) return;
  const items = dropdown.querySelectorAll('.mention-item');
  if(e.key === 'ArrowDown'){
    e.preventDefault();
    mentionActiveIdx = Math.min(mentionActiveIdx + 1, items.length - 1);
    highlightMentionItem(items);
  } else if(e.key === 'ArrowUp'){
    e.preventDefault();
    mentionActiveIdx = Math.max(mentionActiveIdx - 1, 0);
    highlightMentionItem(items);
  } else if(e.key === 'Enter' || e.key === 'Tab'){
    if(mentionActiveIdx >= 0 && items[mentionActiveIdx]){
      e.preventDefault();
      items[mentionActiveIdx].click();
    }
  } else if(e.key === 'Escape'){
    dropdown.remove();
    mentionQuery = '';
    mentionActiveIdx = -1;
  }
}
function highlightMentionItem(items){
  items.forEach((item,i)=>{
    if(i === mentionActiveIdx){
      item.style.background = 'var(--bg2)';
    } else {
      item.style.background = '';
    }
  });
}
// 点击空白关闭 mention dropdown
document.addEventListener('click', function(e){
  if(!e.target.closest('#mentionDropdown') && !e.target.closest('textarea')){
    const dropdown = document.getElementById('mentionDropdown');
    if(dropdown){ dropdown.remove(); mentionQuery = ''; mentionActiveIdx = -1; }
  }
});

// ===== 侧边栏徽章更新 =====
function updateSidebarBadges(){
  // 通知徽章
  const notifBadge = document.getElementById('notif-badge');
  if(notifBadge){
    const unreadCount = (DB.notifications||[]).filter(n=>n.unread).length;
    const b = notifBadge.querySelector('.b');
    if(unreadCount > 0){
      b.textContent = unreadCount > 99 ? '99+' : unreadCount;
      b.style.display = 'block';
    } else {
      b.style.display = 'none';
    }
  }
  // 消息徽章
  const msgBadge = document.getElementById('msg-badge');
  if(msgBadge){
    const unreadMsg = (DB.messages||[]).reduce((s,m)=>s+(m.unread||0), 0);
    const b = msgBadge.querySelector('.b');
    if(unreadMsg > 0){
      b.textContent = unreadMsg > 99 ? '99+' : unreadMsg;
      b.style.display = 'block';
    } else {
      b.style.display = 'none';
    }
  }
}
// 在每次路由切换后更新徽章（hook navigate）
const _origNav = window.navigate;
window.navigate = function(page, param){
  _origNav.call(this, page, param);
  setTimeout(updateSidebarBadges, 80);
  // 更新移动端底部导航栏激活状态
  setTimeout(updateMobileNav, 80);
};
// 更新移动端底部导航栏的 active 状态
function updateMobileNav(){
  const page = state.currentPage;
  document.querySelectorAll('.mbn-item').forEach(el=>el.classList.remove('active'));
  const map = {home:'mbn-home',explore:'mbn-explore',notifications:'mbn-notif',messages:'mbn-messages'};
  const id = map[page];
  if(id){const el=document.getElementById(id);if(el)el.classList.add('active')}
}
// 初始加载时也更新一次
setTimeout(updateSidebarBadges, 300);
setTimeout(updateMobileNav, 300);
// 初始加载关注状态
if(typeof loadFollowStates === 'function') loadFollowStates();
// 动态更新「你可能会喜欢」 - 加入真实注册用户
function refreshWhoToFollow(){
  const widget = document.querySelector('.sidebar-right-inner .widget:nth-child(3)');
  if(!widget) return;
  // 调后端获取用户列表，过滤自己 + 已关注
  UsersAPI.list().then(function(users){
    var me = isLoggedIn() ? (currentUser().handle||'').replace('@','') : '';
    // 过滤掉自己，未关注的放前面
    var candidates = (users || []).filter(function(u){
      return (u.handle||'').replace('@','') !== me;
    });
    // 按关注状态排序（未关注优先）
    var followingH = DB.following || [];
    candidates.sort(function(a,b){
      var af = followingH.includes(a.handle) ? 1 : 0;
      var bf = followingH.includes(b.handle) ? 1 : 0;
      return af - bf;
    });
    var toShow = candidates.slice(0, 3);
    if(toShow.length === 0){
      widget.innerHTML = '<div class="wt">你可能会喜欢</div><div style="padding:16px;color:var(--text2);font-size:14px">暂无推荐</div>';
      return;
    }
    var html = toShow.map(function(u){
      var handle = (u.handle||'').replace('@','');
      var isFollowing = followingH.includes('@'+handle) || followingH.includes(handle);
      var followBtn = isFollowing
        ? `<button class="following" style="background:transparent;color:var(--text);border:1px solid var(--border);border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:700;cursor:pointer" onclick="event.stopPropagation();toggleFollow(this)">正在关注</button>`
        : `<button class="fbtn" onclick="event.stopPropagation();toggleFollow(this)">关注</button>`;
      var avatarHtml = u.avatarUrl
        ? `<img src="${u.avatarUrl}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="fa" style="background:${u.avatarBg};display:none">${u.avatar}</div>`
        : `<div class="fa" style="background:${u.avatarBg}">${u.avatar}</div>`;
      return `<div class="fi" onclick="navigate('user','${handle}')">
        ${avatarHtml}
        <div class="fi-info">
          <div class="fi-name">${escapeHtml(u.name)}</div>
          <div class="fi-handle">@${escapeHtml(handle)}</div>
          ${u.bio ? `<div class="fi-meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px">${escapeHtml(u.bio.slice(0,30))}</div>` : ''}
        </div>
        ${followBtn}
      </div>`;
    }).join('');
    widget.innerHTML = `<div class="wt">你可能会喜欢</div>${html}<a class="show-more" onclick="navigate('explore')">显示更多</a>`;
  }).catch(function(){
    // API 失败降级：不显示推荐
    widget.innerHTML = '<div class="wt">你可能会喜欢</div><div style="padding:16px;color:var(--text2);font-size:14px">暂无推荐</div>';
  });
}
setTimeout(refreshWhoToFollow, 500);

// ===== TERMS OF SERVICE =====
function renderTerms(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">服务条款</div>
      </div>
    </div>
    <div style="padding:16px">
      <div style="font-size:20px;font-weight:800;margin-bottom:4px">言 服务条款</div>
      <div style="font-size:13px;color:var(--text2);margin-bottom:24px">最后更新：2026 年 5 月 1 日 · 生效日期：2026 年 5 月 15 日</div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">一、接受条款</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        注册或使用「言」平台（以下简称"本平台"）即表示你同意遵守本服务条款。如果你不同意任何条款，请停止使用本平台。本条款适用于所有用户，包括普通用户、认证用户和商业账号。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">二、账号注册与管理</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 你必须年满 14 周岁方可注册账号。未满 18 周岁的用户需在监护人同意下使用。<br>
        2. 每人仅限注册一个个人账号，禁止批量注册、买卖或转让账号。<br>
        3. 你需对账号安全负责，包括妥善保管密码、不在公共设备上保存登录状态。因账号保管不善导致的损失由你自行承担。<br>
        4. 如发现未经授权使用你账号的情况，应立即通知我们。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">三、内容规范</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 你对发布的内容承担全部法律责任。不得发布违反法律法规的内容，包括但不限于：危害国家安全、煽动仇恨与暴力、传播虚假信息、侵犯他人知识产权或隐私权。<br>
        2. 禁止发布垃圾信息、恶意刷屏、欺诈性内容及恶意链接。<br>
        3. 你授予本平台非独占性、全球性、免费的许可，以展示、分发和推广你发布的内容。<br>
        4. 本平台有权但无义务审查用户内容，对违规内容可采取删除、限制传播或封禁账号等措施。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">四、社区行为准则</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 尊重其他用户，禁止骚扰、威胁、人身攻击或歧视性言论。<br>
        2. 禁止冒充他人或机构，认证账号需提供真实身份信息。<br>
        3. 禁止利用平台进行网络攻击、数据爬取或自动化操作。<br>
        4. 鼓励理性讨论和建设性互动，违反社区准则的行为将受到处罚。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">五、知识产权</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 你保留对原创内容的知识产权。发布内容不意味着放弃任何权利。<br>
        2. 你保证发布的内容不侵犯第三方的知识产权，包括著作权、商标权和专利权。<br>
        3. 平台标识、界面设计和核心功能属于本平台所有，未经许可不得使用。<br>
        4. 如认为你的知识产权受到侵犯，请通过 <span style="color:var(--accent)">legal@yan-app.com</span> 提交投诉。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">六、免责声明</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 本平台按"现状"提供服务，不作任何明示或暗示的保证。<br>
        2. 对因使用或无法使用本平台导致的任何直接或间接损失，我们不承担责任。<br>
        3. 用户内容不代表本平台观点，我们不对其准确性、完整性或可靠性负责。<br>
        4. 平台可能因维护、升级等原因暂停服务，我们将尽量提前通知。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">七、条款变更与终止</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 我们有权随时修改本条款，修改后的条款将在平台公布后 15 日生效。继续使用即视为接受修改后的条款。<br>
        2. 你可随时注销账号并停止使用本平台。注销后你的内容可能在一定时期内仍可被检索。<br>
        3. 如你严重违反本条款，我们有权立即暂停或终止你的账号，并保留追究法律责任的权利。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">八、适用法律与争议解决</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        本条款适用中华人民共和国法律。因本条款产生的争议，双方应首先协商解决；协商不成的，任何一方均可向本平台所在地有管辖权的人民法院提起诉讼。
      </div>

      <div style="text-align:center;padding:24px;color:var(--text2);font-size:13px">
        如有疑问请联系 <span style="color:var(--accent);cursor:pointer" onclick="navigate('help')">帮助中心</span> 或发送邮件至 legal@yan-app.com
      </div>
    </div>
  `;
}

// ===== PRIVACY POLICY =====
function renderPrivacy(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">隐私政策</div>
      </div>
    </div>
    <div style="padding:16px">
      <div style="font-size:20px;font-weight:800;margin-bottom:4px">言 隐私政策</div>
      <div style="font-size:13px;color:var(--text2);margin-bottom:24px">最后更新：2026 年 5 月 1 日 · 生效日期：2026 年 5 月 15 日</div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">一、我们收集哪些信息</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        <div style="font-weight:600;margin-bottom:4px">1. 你提供的信息</div>
        · 注册信息：手机号、邮箱地址、用户名<br>
        · 个人资料：头像、昵称、个人简介、生日<br>
        · 内容信息：你发布的帖子、评论、私信、图片和视频<br>
        · 交易信息：订阅付费功能时的支付信息（由第三方支付平台处理，我们不存储银行卡号）
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">2. 自动收集的信息</div>
        · 设备信息：设备型号、操作系统版本、浏览器类型<br>
        · 使用数据：访问时间、浏览页面、点击操作、停留时长<br>
        · 位置信息：经你授权后的粗略位置（精确到城市级别）
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">3. 第三方来源的信息</div>
        · 第三方登录授权提供的公开信息<br>
        · 合作伙伴提供的验证信息
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">二、我们如何使用信息</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 提供和改善服务：账号注册与验证、内容展示与推送、个性化推荐、安全防护与反欺诈。<br>
        2. 通信与通知：发送服务通知、安全提醒、系统更新信息（你可以随时关闭非必要通知）。<br>
        3. 数据分析：了解用户行为模式、优化产品体验、进行匿名化统计分析。<br>
        4. 法律合规：遵守法律法规要求、响应司法机关和监管机构的合法请求。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">三、信息的共享与披露</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 我们不会向第三方出售你的个人信息。<br>
        2. 以下情形我们可能共享你的信息：<br>
        &nbsp;&nbsp;· 经你明确同意<br>
        &nbsp;&nbsp;· 与授权的服务提供商共享（如云存储、数据分析、支付处理），仅限于提供服务所必需<br>
        &nbsp;&nbsp;· 法律法规要求或司法机关、行政机关依法要求<br>
        &nbsp;&nbsp;· 为保护平台及用户的合法权益所必需<br>
        3. 我们要求第三方对共享信息严格保密，并仅用于约定目的。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">四、信息存储与安全</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 你的信息存储在中华人民共和国境内的服务器上。如需跨境传输，我们将依法进行安全评估并获得你的同意。<br>
        2. 我们采取行业标准的安全措施保护你的信息，包括数据加密、访问控制、安全审计和应急响应机制。<br>
        3. 数据保留期限：账号信息保留至账号注销后 30 日；发布内容按你的设置保留；日志数据保留不超过 180 日。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">五、你的权利</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        1. 查询与访问：你可在设置中查看和下载你的个人信息。<br>
        2. 更正与删除：你可修改或删除你的个人资料和发布内容。<br>
        3. 账号注销：你可随时申请注销账号，注销后我们将停止处理你的个人信息。<br>
        4. 撤回同意：你可随时关闭个性化推荐、位置服务等非必要功能。<br>
        5. 获取副本：你可请求导出你的个人数据副本。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">六、未成年人保护</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        我们高度重视未成年人保护。如你在未满 18 周岁时向平台提供了个人信息，你的监护人有权联系我们查阅、更正或删除相关信息。我们不会对未成年人进行定向广告推送，也不会公开其非公开的个人资料。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">七、隐私政策的更新</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        我们可能不时更新本隐私政策。重大变更将通过平台公告或邮件通知你。更新后的政策自公布之日起 15 日后生效。继续使用平台即视为接受更新后的政策。
      </div>

      <div style="text-align:center;padding:24px;color:var(--text2);font-size:13px">
        如有隐私相关问题请联系 <span style="color:var(--accent);cursor:pointer" onclick="navigate('help')">帮助中心</span> 或发送邮件至 privacy@yan-app.com
      </div>
    </div>
  `;
}

// ===== COOKIE POLICY =====
function renderCookies(){
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="ct">
      <div class="main-header">
        <button class="back-btn" onclick="navigate('home')"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg></button>
        <div class="page-title">Cookie 政策</div>
      </div>
    </div>
    <div style="padding:16px">
      <div style="font-size:20px;font-weight:800;margin-bottom:4px">言 Cookie 政策</div>
      <div style="font-size:13px;color:var(--text2);margin-bottom:24px">最后更新：2026 年 5 月 1 日 · 生效日期：2026 年 5 月 15 日</div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">一、什么是 Cookie</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        Cookie 是当你访问网站时，浏览器保存在你设备上的小型文本文件。它们帮助网站识别你的设备、记住你的偏好设置，并改善你的使用体验。除 Cookie 外，我们还可能使用类似的本地存储技术（如 LocalStorage、SessionStorage），本政策同样适用于这些技术。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">二、我们使用的 Cookie 类型</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        <div style="font-weight:600;margin-bottom:4px">1. 必需 Cookie（始终启用）</div>
        这些 Cookie 是平台正常运行所必需的，无法关闭。它们用于：<br>
        · 维持登录状态和会话信息<br>
        · 记住你的安全偏好和认证信息<br>
        · 防止恶意请求和跨站脚本攻击<br>
        · 确保页面加载和功能响应正常
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">2. 功能性 Cookie</div>
        这些 Cookie 用于提供增强功能和个人化体验：<br>
        · 记住你的界面设置（主题、语言、字体大小）<br>
        · 保存你的搜索历史和浏览偏好<br>
        · 记住你关闭的提示和通知<br>
        · 提供本地化内容和服务
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">3. 分析性 Cookie</div>
        这些 Cookie 帮助我们了解用户如何使用平台：<br>
        · 统计页面访问量和用户停留时间<br>
        · 分析用户行为路径和功能使用频率<br>
        · 识别性能瓶颈和错误信息<br>
        · 优化平台设计和功能改进方向
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">4. 广告 Cookie</div>
        这些 Cookie 用于提供相关广告和衡量广告效果：<br>
        · 展示与你兴趣相关的推广内容<br>
        · 限制同一广告的展示频次<br>
        · 衡量广告的点击率和转化效果<br>
        · 支持平台的免费运营模式
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">三、如何管理 Cookie</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        <div style="font-weight:600;margin-bottom:4px">平台内管理</div>
        你可在「设置和隐私」>「隐私与安全」>「Cookie 偏好」中管理各类 Cookie 的启用状态。必需 Cookie 无法关闭，其他类型可自由开关。
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">浏览器管理</div>
        你也可通过浏览器设置管理或删除 Cookie：<br>
        · Chrome：设置 > 隐私与安全 > Cookie 及其他网站数据<br>
        · Firefox：选项 > 隐私与安全 > Cookie 和网站数据<br>
        · Safari：偏好设置 > 隐私 > 管理网站数据<br>
        · Edge：设置 > Cookie 和网站权限 > 管理和删除 Cookie
        <div style="font-weight:600;margin-top:12px;margin-bottom:4px">注意事项</div>
        关闭某些 Cookie 可能影响平台功能。例如，关闭功能性 Cookie 后，你的偏好设置将不会被记住；关闭必需 Cookie 则可能无法正常登录和使用平台。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">四、第三方 Cookie</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        部分合作方可能在我们的平台上设置 Cookie，包括：<br>
        · 数据分析服务（如统计平台访问量）<br>
        · 广告网络（如展示个性化推广内容）<br>
        · 社交分享功能（如分享到第三方平台）<br>
        · 视频和多媒体服务（如提供内容播放支持）<br>
        我们要求第三方遵守适用的隐私法规，并仅收集必要信息。
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">五、Cookie 的存储期限</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        · 会话 Cookie：浏览器关闭后自动删除<br>
        · 持久 Cookie：根据用途设定有效期限，一般为 30 天至 1 年<br>
        · 过期 Cookie 将自动被浏览器清除<br>
        · 你可随时手动清除已保存的 Cookie
      </div>

      <div style="font-size:15px;font-weight:700;margin-bottom:8px">六、政策更新</div>
      <div style="font-size:14px;color:var(--text2);line-height:1.8;margin-bottom:20px">
        我们可能不时更新本 Cookie 政策。重大变更将通过平台公告通知你。建议你定期查看本政策以了解最新信息。
      </div>

      <div style="text-align:center;padding:24px;color:var(--text2);font-size:13px">
        如有疑问请联系 <span style="color:var(--accent);cursor:pointer" onclick="navigate('help')">帮助中心</span> 或发送邮件至 privacy@yan-app.com
      </div>
    </div>
  `;
}

// ===== INPUT FOCUS TRACKING =====
// 跟踪最后聚焦的输入框，供表情/GIF插入使用
document.addEventListener('focusin',function(e){
  const el=e.target;
  if(el&&(el.tagName==='TEXTAREA'||el.tagName==='INPUT')&&(el.classList.contains('cin')||el.classList.contains('ri-textarea')||el.id==='modalText'||el.id==='chatInput')){
    _lastFocusedInput=el;
  }
});

// ===== DEBUG 诊断工具 =====
window.debugYan = function(){
  console.log('=== YAN DEBUG ===');
  const raw = localStorage.getItem('yan_data_v2');
  console.log('localStorage key yan_data_v2 存在:', !!raw);
  if(raw){
    try{
      const d = JSON.parse(raw);
      console.log('版本 _v:', d._v);
      console.log('userTweets 数量:', (d.userTweets||[]).length);
      console.log('tweetStates 数量:', (d.tweetStates||[]).length);
      console.log('bookmarks 数量:', (d.bookmarks||[]).length);
      console.log('replies 数量:', (d.replies||[]).length);
      console.log('messages 数量:', (d.messages||[]).length);
      console.log('notifications 数量:', (d.notifications||[]).length);
      console.log('following 数量:', (d.following||[]).length);
      console.log('--- userTweets ---');
      (d.userTweets||[]).forEach((t,i)=>{
        console.log(`  [${i}] id=${t.id}, handle=${t.handle}, text=${(t.text||'').substring(0,30)}...`);
      });
    }catch(e){
      console.error('解析失败:', e.message);
    }
  } else {
    console.log('yan_data_v2 不存在！localStorage 为空或已被清除');
  }
  console.log('DB.tweets 总数:', DB.tweets.length);
  console.log('DB.tweets 中用户帖子(id>1e10):', DB.tweets.filter(t=>t.id>1e10).length);
  console.log('当前登录用户:', currentUser());
  console.log('=================');
};
// ===== MAP VIEW (Leaflet + OpenStreetMap - 完全免费) =====
// 浏览器定位 + Nominatim 免费反向地理编码
async function getCurrentLocation(){
  return new Promise(function(resolve){
    if(!navigator.geolocation){
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      function(pos){
        resolve({lat: pos.coords.latitude, lng: pos.coords.longitude});
      },
      function(err){
        console.warn('[言] 定位失败:', err.message);
        resolve(null);
      },
      {enableHighAccuracy: false, timeout: 8000, maximumAge: 300000}
    );
  });
}

// Nominatim (OpenStreetMap) 免费反向地理编码 — 1次/秒限制
async function reverseGeocode(lat, lng){
  try {
    var url = 'https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lng + '&accept-language=zh&zoom=10';
    var res = await fetch(url, {headers: {'User-Agent': 'YanApp/1.0'}});
    var data = await res.json();
    // 优先返回城市/省份
    var addr = data.address || {};
    return addr.city || addr.town || addr.county || addr.state || data.display_name || (lat.toFixed(2) + ', ' + lng.toFixed(2));
  } catch(e){
    console.warn('[言] 反向地理编码失败:', e);
    return lat.toFixed(2) + ', ' + lng.toFixed(2);
  }
}

// 缓存已知坐标（避免重复请求）
const _geoCache = {};

async function getCoordsForLocation(locationName){
  if(_geoCache[locationName]) return _geoCache[locationName];
  // 先尝试 Nominatim 正向地理编码
  try {
    var url = 'https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(locationName) + '&accept-language=zh&limit=1';
    var res = await fetch(url, {headers: {'User-Agent': 'YanApp/1.0'}});
    var data = await res.json();
    if(data && data.length > 0){
      var coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      _geoCache[locationName] = coords;
      return coords;
    }
  } catch(e){
    console.warn('[言] 正向地理编码失败:', e);
  }
  return null;
}

// 发帖时选择位置 — 真实定位
async function openLocationPicker(){
  if(!requireLogin()) return;
  var existing = document.getElementById('locationPickerModal');
  if(existing) existing.remove();

  var modal = document.createElement('div');
  modal.id = 'locationPickerModal';
  modal.className = 'modal-overlay active';
  modal.innerHTML = '<div class="modal-box" style="max-width:400px"><div class="modal-header"><h3>选择位置</h3><button onclick="document.getElementById(\'locationPickerModal\').remove()" style="background:none;border:none;color:var(--text);font-size:20px;cursor:pointer">✕</button></div><div style="padding:16px"><button id="gpsLocBtn" class="abtn" style="width:100%;padding:12px;margin-bottom:12px" onclick="useGPSLocation()">📍 使用当前位置</button><div style="position:relative"><input id="locationSearchInput" class="sin" style="width:100%;padding:10px 12px;box-sizing:border-box" placeholder="搜索城市或地点..." oninput="searchLocationSuggestions(this.value)"><div id="locationSuggestions" style="position:absolute;top:100%;left:0;right:0;background:var(--bg2);border:1px solid var(--border);border-radius:8px;max-height:200px;overflow-y:auto;display:none;z-index:10"></div></div></div></div>';
  document.body.appendChild(modal);
}

async function useGPSLocation(){
  var btn = document.getElementById('gpsLocBtn');
  if(btn){ btn.disabled = true; btn.textContent = '定位中...'; }
  var coords = await getCurrentLocation();
  if(!coords){
    if(btn){ btn.disabled = false; btn.textContent = '📍 使用当前位置'; }
    showToast('定位失败，请检查浏览器定位权限', 'error');
    return;
  }
  var name = await reverseGeocode(coords.lat, coords.lng);
  selectPostLocation(name, coords.lat + ',' + coords.lng);
}

async function searchLocationSuggestions(query){
  var container = document.getElementById('locationSuggestions');
  if(!container) return;
  if(query.length < 2){ container.style.display = 'none'; return; }
  try {
    var url = 'https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(query) + '&accept-language=zh&limit=5&countrycodes=cn';
    var res = await fetch(url, {headers: {'User-Agent': 'YanApp/1.0'}});
    var data = await res.json();
    if(data && data.length > 0){
      container.innerHTML = data.map(function(r){
        var shortName = r.display_name.split(',')[0];
        return '<div style="padding:10px 12px;cursor:pointer;border-bottom:1px solid var(--border);font-size:14px" onclick="selectPostLocation(\'' + shortName.replace(/'/g,"\\'") + '\',\'' + r.lat + ',' + r.lon + '\')">' + shortName + '<div style="font-size:12px;color:var(--text2)">' + r.display_name.split(',').slice(0,3).join(',') + '</div></div>';
      }).join('');
      container.style.display = 'block';
    } else {
      container.style.display = 'none';
    }
  } catch(e){
    container.style.display = 'none';
  }
}

function selectPostLocation(name, coords){
  state.selectedLocation = name;
  // 移除之前的位置标签
  var old = document.getElementById('selectedLocationTag');
  if(old) old.remove();
  // 添加位置标签到发帖框
  var textarea = document.getElementById('modalText');
  if(textarea){
    var tag = document.createElement('div');
    tag.id = 'selectedLocationTag';
    tag.style.cssText = 'display:inline-flex;align-items:center;gap:4px;background:var(--accent);color:#fff;padding:2px 8px;border-radius:12px;font-size:12px;margin-top:4px;cursor:pointer';
    tag.innerHTML = '📍 ' + escapeHtml(name) + ' <span onclick="removePostLocation(event)" style="margin-left:4px;opacity:0.7">✕</span>';
    textarea.parentNode.insertBefore(tag, textarea.nextSibling);
  }
  // 关闭位置选择弹窗
  var modal = document.getElementById('locationPickerModal');
  if(modal) modal.remove();
}

function removePostLocation(e){
  if(e) e.stopPropagation();
  state.selectedLocation = null;
  var tag = document.getElementById('selectedLocationTag');
  if(tag) tag.remove();
}

function renderMap(){
  const main = document.getElementById('mainContent');
  if(!main) return;
  // 收集所有带位置的推文
  const tweetsWithLocation = DB.tweets.filter(t => t.location);
  main.innerHTML = `
    <div class="ct">
      <div class="main-header" style="padding:0 16px">
        <div style="display:flex;align-items:center;gap:12px;padding:12px 0">
          <button class="back-btn-circle" onclick="navigate('home')" style="width:36px;height:36px;border-radius:50%;border:none;background:transparent;color:var(--text);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:20px">←</button>
          <div class="page-title" style="font-size:20px;font-weight:800">位置地图</div>
        </div>
      </div>
      <div id="mapContainer" style="width:100%;height:calc(100vh - 120px);position:relative">
        ${tweetsWithLocation.length === 0 ? `
        <div class="empty-state" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1000;background:var(--bg);padding:32px;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,.15);text-align:center">
          <div style="font-size:48px;margin-bottom:12px">🗺️</div>
          <h3 style="margin:0 0 8px">还没有带位置的帖子</h3>
          <p style="color:var(--text2);font-size:14px;margin:0 0 16px">发帖时添加位置，它们就会出现在这里</p>
          <button class="abtn" onclick="openPostModal()" style="padding:10px 24px">发布带位置的帖子</button>
        </div>` : ''}
      </div>
      ${tweetsWithLocation.length > 0 ? `
      <div id="mapTweetList" style="border-top:1px solid var(--border);max-height:200px;overflow-y:auto">
        ${tweetsWithLocation.map(t => `
          <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border);cursor:pointer" onclick="navigate('post',${t.id})">
            <div class="av" style="background:${t.avatarBg};flex-shrink:0;font-size:14px">${t.avatar}</div>
            <div style="flex:1;min-width:0">
              <div style="font-size:14px"><span style="font-weight:700">${t.name}</span> <span style="color:var(--text2)">${t.handle}</span></div>
              <div style="font-size:13px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(t.text).slice(0,60)}</div>
            </div>
            <div style="font-size:12px;color:var(--accent);flex-shrink:0;display:flex;align-items:center;gap:2px">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg>
              ${t.location}
            </div>
          </div>
        `).join('')}
      </div>` : ''}
    </div>
  `;

  // 初始化 Leaflet 地图（只有当有位置数据时）
  if(tweetsWithLocation.length > 0 && typeof L !== 'undefined'){
    setTimeout(() => {
      const mapEl = document.getElementById('mapContainer');
      if(!mapEl) return;
      // 给容器一个确切高度
      mapEl.style.height = 'calc(100vh - 320px)';

      const map = L.map('mapContainer').setView([35.8617, 104.1954], 4); // 中国中心

      // OpenStreetMap 瓦片（免费，无需 API Key）
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18
      }).addTo(map);

      // 为每个带位置的推文添加标记（异步获取坐标）
      const markers = [];
      var geoPromises = tweetsWithLocation.map(function(t) {
        var geoMatch = t.location.match(/([-\d.]+),\s*([-\d.]+)/);
        if(geoMatch){
          return Promise.resolve([parseFloat(geoMatch[1]), parseFloat(geoMatch[2]), t]);
        }
        // 用 Nominatim 搜索坐标
        return getCoordsForLocation(t.location).then(function(coords){
          return coords ? [coords[0], coords[1], t] : null;
        });
      });

      Promise.all(geoPromises).then(function(results){
        results.forEach(function(item){
          if(!item) return;
          var lat = item[0], lng = item[1], t = item[2];
          var coords = [lat, lng];
          var marker = L.marker(coords).addTo(map);
          marker.bindPopup(
            '<div style="min-width:200px;max-width:300px">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
            '<div style="width:32px;height:32px;border-radius:50%;background:' + t.avatarBg + ';display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px">' + t.avatar + '</div>' +
            '<div><b>' + escapeHtml(t.name) + '</b><br><span style="font-size:12px;color:#888">' + t.handle + '</span></div>' +
            '</div>' +
            '<div style="font-size:13px;margin-bottom:8px;line-height:1.5">' + escapeHtml(t.text).slice(0,100) + (t.text.length>100?'...':'') + '</div>' +
            '<div style="font-size:11px;color:#888">📍 ' + escapeHtml(t.location) + ' · ' + formatTime(t.createdAt) + '</div>' +
            '</div>'
          );
          markers.push(coords);
        });

        // 自适应视图到所有标记
        if(markers.length > 0){
          var bounds = L.latLngBounds(markers);
          map.fitBounds(bounds, {padding:[30,30]});
        }

        // 延迟触发 resize 确保地图正常渲染
        setTimeout(function(){ map.invalidateSize(); }, 300);
      });
    }, 200);
  }
}

// 页面加载完成后自动打印一次诊断信息
setTimeout(()=>{ if(typeof debugYan==='function') debugYan(); }, 2000);

// API 健康检查
setTimeout(async()=>{
  if(typeof checkAPI !== 'function') return;
  const ok = await checkAPI();
  console.log('[言] 后端 API 状态:', ok ? '✅ 已连接' : '⚠️ 未连接（使用本地数据模式）');
  if(ok && typeof PostsAPI !== 'undefined'){
    try {
      const data = await PostsAPI.list(0, 3);
      console.log('[言] API 帖子数:', data.total);
    } catch(e) { console.warn('[言] API 测试失败:', e.message); }
  }
}, 3000);
