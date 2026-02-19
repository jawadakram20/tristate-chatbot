/**
 * TRISTATE LVS CHATBOT — Embeddable Widget Loader
 * 
 * Drop on any page:
 * <script src="https://your-server.com/widget.js" data-server="https://your-server.com"></script>
 */
(function(){
  'use strict';
  if(window.__tristateWidget)return;
  window.__tristateWidget=true;
  var s=document.currentScript;
  var url=s&&s.getAttribute('data-server')||window.location.origin;
  var f=document.createElement('iframe');
  f.src=url;
  f.style.cssText='position:fixed;bottom:0;right:0;width:480px;height:100vh;border:none;z-index:99999;background:transparent;';
  f.setAttribute('allow','clipboard-write');
  f.setAttribute('title','Tristate LVS Shopping Assistant');
  f.addEventListener('load',function(){f.style.pointerEvents='auto';});
  document.body.appendChild(f);
})();
