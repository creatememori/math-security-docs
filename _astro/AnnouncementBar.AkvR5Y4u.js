import{n as f}from"./rolldown-runtime.CXHxssQy.js";import{d as t,h as g,i as o,l as i,m as v,o as x,p as A,t as $,u as h}from"./compiler.Bzl13KRN.js";import{n as y}from"./markdown.fNLEDJSq.js";import{t as k}from"./Icon.D6WtNuXS.js";var K=f({default:()=>m,file:()=>B,url:()=>{}});v("https://creatememori.github.io");var m=g((e,c,u)=>{const n=e.createAstro(c,u);n.self=m;const{enabled:d=!1,text:r="",editableSource:s="",class:l,useDefaultEditableBinding:C=!1,_component:D,...p}=n.props,a=typeof r=="string"?r.trim():"";if(!a)return;const b=s?`${s}.text`:"text";return i`${h(e)}<aside${t(["announcement-bar",l],"class:list")} aria-label="Announcement"${$(p)}><p class="announcement-bar-text"${t(a,"data-announcement")} data-editable="text" data-type="text"${t(b,"data-prop")}${t(d?void 0:"","data-toggle-hidden")}>${o(e,"Fragment",x,{},{default:E=>i`${A(y(a))}`})}</p><button type="button" class="announcement-bar-close tap-target" aria-label="Dismiss announcement">${o(e,"Icon",k,{name:"x-mark",size:"sm"})}</button></aside><script data-astro-rerun>
  // is:inline so the dismissed check runs before paint; data-astro-rerun re-runs it
  // after navigation. Don't port it to the editor: editors must always see the bar.
  (function () {
    var bar = document.querySelector(".announcement-bar:not([data-announcement-initialized])");

    if (!bar) return;
    bar.setAttribute("data-announcement-initialized", "");

    var KEY = "announcement-bar-dismissed";
    var text = bar.querySelector(".announcement-bar-text");
    var message = (text && text.getAttribute("data-announcement")) || "";

    // Keyed by the message, so a new announcement reappears for everyone.
    if (localStorage.getItem(KEY) === message) {
      bar.remove();

      return;
    }

    var close = bar.querySelector(".announcement-bar-close");

    if (close) {
      close.addEventListener("click", function () {
        localStorage.setItem(KEY, message);
        bar.remove();
      });
    }
  })();
<\/script>`},"C:/Users/Creatememori/Documents/deepseek-harness/default-workspace/stratus-astro-documentation-template-main/src/components/navigation/announcement-bar/AnnouncementBar.astro",void 0),B="C:/Users/Creatememori/Documents/deepseek-harness/default-workspace/stratus-astro-documentation-template-main/src/components/navigation/announcement-bar/AnnouncementBar.astro",q=void 0;export{m as default,B as file,K as t,q as url};
