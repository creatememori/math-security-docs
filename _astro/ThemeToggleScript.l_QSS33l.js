import{n as s}from"./rolldown-runtime.CXHxssQy.js";import{d as l,h as i,l as d,m as n}from"./compiler.Bzl13KRN.js";var g=s({default:()=>t,file:()=>c,url:()=>{}});n("https://creatememori.github.io");var t=i((a,r,o)=>{const e=a.createAstro(r,o);e.self=t;const{defaultTheme:m="system"}=e.props;return d`<script${l(m,"data-default-mode")}>
  (function () {
    function flipTheme(theme) {
      return theme === "dark" ? "light" : "dark";
    }

    var root = document.documentElement;
    var configured = document.currentScript.getAttribute("data-default-mode") || "system";

    root.setAttribute("data-default-mode", configured);

    var defaultTheme = root.getAttribute("data-theme") || "light";
    var systemTheme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    var theme =
      localStorage.getItem("theme") || (configured === "system" ? systemTheme : configured);
    var isToggled = theme !== defaultTheme;

    Array.from(
      new Set(
        [root].concat(
          Array.prototype.slice.call(
            document.querySelectorAll(
              '[data-theme="light"]:not([data-theme-lock]), [data-theme="dark"]:not([data-theme-lock])'
            )
          )
        )
      )
    ).forEach(function (element) {
      var elementTheme = element.getAttribute("data-theme");

      if (elementTheme === "light" || elementTheme === "dark") {
        element.setAttribute("data-default-theme", elementTheme);
        element.setAttribute("data-theme", isToggled ? flipTheme(elementTheme) : elementTheme);
      }
    });

    if (isToggled) {
      root.setAttribute("data-theme-toggled", "");
    }
  })();
<\/script>`},"C:/Users/Creatememori/Documents/deepseek-harness/default-workspace/stratus-astro-documentation-template-main/src/components/navigation/theme-toggle/ThemeToggleScript.astro",void 0),c="C:/Users/Creatememori/Documents/deepseek-harness/default-workspace/stratus-astro-documentation-template-main/src/components/navigation/theme-toggle/ThemeToggleScript.astro",f=void 0;export{t as default,c as file,g as t,f as url};
