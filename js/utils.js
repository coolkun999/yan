/**
 * ===== 言 (Yan) 工具函数 =====
 * 纯函数，无状态依赖，最先加载
 */

// 全局错误兜底
window.addEventListener('error', function(e){
  if(e.message && (e.message.includes('runtime.lastError') || e.message.includes('Receiving end does not exist'))) return;
  console.error('[言] 全局错误:', e.message, e.filename, e.lineno);
});
window.addEventListener('unhandledrejection', function(e){
  if(e.reason && e.reason.message && (e.reason.message.includes('runtime.lastError') || e.reason.message.includes('Receiving end does not exist'))) return;
  console.error('[言] 未处理的 Promise 错误:', e.reason);
});

function debounce(fn,ms){var t;return function(){var a=arguments,c=this;clearTimeout(t);t=setTimeout(function(){fn.apply(c,a)},ms)}}
function throttle(fn,ms){var last=0;return function(){var now=Date.now();if(now-last>=ms){last=now;fn.apply(this,arguments)}}}
function f(n){if(n==null||isNaN(n))return '0';n=Number(n);if(n>=10000)return(n/10000).toFixed(1)+'万';if(n>=1000)return(n/1000).toFixed(1)+'k';return n}
function escapeHtml(str){
  if(!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function formatTime(createdAt){
  if(!createdAt) return '';
  var ts;
  if(typeof createdAt === 'number') ts = createdAt;
  else if(typeof createdAt === 'string') ts = new Date(createdAt.includes('T') ? createdAt : createdAt.replace(' ', 'T') + 'Z').getTime();
  else if(createdAt.getTime) ts = createdAt.getTime();
  else return '';
  if(isNaN(ts) || ts === 0) return '';
  var now = Date.now();
  var diff = now - ts;
  if(diff < 0) return '';
  if(diff < 60000) return '刚刚';
  if(diff < 3600000) return Math.floor(diff/60000) + '分钟前';
  if(diff < 86400000) return Math.floor(diff/3600000) + '小时前';
  if(diff < 604800000) return Math.floor(diff/86400000) + '天前';
  var d = new Date(ts);
  return (d.getMonth()+1) + '月' + d.getDate() + '日';
}
function vSvg(){return'<svg viewBox="0 0 24 24"><path d="M20.884 13.19c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z"/></svg>'}
function vbSvg(){return'<svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88z"/></svg>'}
function rSvg(){return'<svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 7.501 3.858 7.501 7.501 0 3.808-2.851 7.091-6.056 7.765 .005.099.01.197.01.297 0 1.68-1.072 2.96-2.584 3.063C11.51 21.954 11.013 22 10.5 22c-4.394 0-8.75-3.519-8.75-8.5 0-1.085.225-2.107.625-3.025-.001-.075-.014-.155-.014-.237C2.361 10 2.056 10 1.75 10z"/></svg>'}
function cSvg(){return'<svg viewBox="0 0 24 24"><path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z"/></svg>'}
function shSvg(){return'<svg viewBox="0 0 24 24"><path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"/></svg>'}
function viewsSvg(){return'<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>'}
function formatTweetText(text){
  if(!text) return '';
  var gifHtml = '';
  text = text.replace(/\[GIF:([^\]]+)\]/g, function(_, id){
    var gif = GIF_DATA.find(function(g){return g.id===id});
    if(gif){
      var emoji = gif.emoji || gif.label.split(' ')[0];
      gifHtml += '<div style="margin-top:8px;font-size:64px;line-height:1">' + emoji + '</div>';
    }
    return '';
  });
  text = text.trim();
  var escaped = escapeHtml(text);
  var withBreaks = escaped.replace(/\n/g,'<br>');
  var withTopics = withBreaks.replace(/#(\S+)/g, function(_, tag){
    return '<a href="#" onclick="event.preventDefault();event.stopPropagation();navigate(\'topic\',\'' + encodeURIComponent(tag) + '\')" style="color:var(--accent)">#' + tag + '</a>';
  });
  var withMentions = withTopics.replace(/@(\S+)/g, function(_, mention){
    return '<a href="#" onclick="event.preventDefault();event.stopPropagation();navigate(\'user\',\'' + encodeURIComponent(mention) + '\')" style="color:var(--accent)">@' + mention + '</a>';
  });
  return withMentions + gifHtml;
}
function renderSkeleton(count){
  var html='';
  for(var i=0;i<(count||3);i++){
    html+='<div class="skeleton-tweet"><div class="skeleton skeleton-avatar"></div><div class="skeleton-lines"><div class="skeleton skeleton-line w60"></div><div class="skeleton skeleton-line w40"></div><div class="skeleton skeleton-line w80"></div></div></div>';
  }
  return html;
}
