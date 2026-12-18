import{n as V}from"./rolldown-runtime.CXHxssQy.js";import{d as r,h as j,i as l,l as e,m as z,p as G,s as c,t as h,u as J}from"./compiler.Bzl13KRN.js";import{t as K}from"./spaceBefore.BAjt_QG-.js";import{t as Q}from"./slugify.C-UPW1ET.js";import{t as p}from"./renderBlock.a1ym_mp8.js";var re=V({default:()=>y,file:()=>X,url:()=>{}});z("https://creatememori.github.io");var y=j((t,q,i)=>{const o=t.createAstro(q,i);o.self=y;const{firstColumnContentSections:v=[],secondColumnContentSections:S=[],distributionMode:g="half",alignmentVertical:E="top",reverse:s=!1,reverseOrderOnMobile:C=!1,fixedWidth:$,minSplitWidth:f=700,gap:M="lg",useDefaultEditableBinding:x=!1,spaceBefore:N="default",class:R,label:D,"data-first-prop":U,"data-second-prop":_,_component:Y,...m}=o.props;!m.id&&D&&(m.id=Q(D));const w=U??(x?"firstColumnContentSections":null),k=_??(x?"secondColumnContentSections":null),n=s?S:v,d=s?v:S,u=s?k:w,b=s?w:k,F=s?"second":"first",H=s?"first":"second",L=o.slots.has(F),O=o.slots.has(H),A=!!u&&!L,B=!!b&&!O,T=u?{"data-editable":"array","data-prop":u}:{},W=b?{"data-editable":"array","data-prop":b}:{},I=s?(P=>({"third-two-thirds":"two-thirds-third","two-thirds-third":"third-two-thirds","quarter-three-quarters":"three-quarters-quarter","three-quarters-quarter":"quarter-three-quarters","fixed-flexible":"flexible-fixed","flexible-fixed":"fixed-flexible",half:"half"})[P]||P)(g):g,a=`${f}${C?"-reverse":""}`;return e`${J(t)}<section${r(["split","stackable",R],"class:list")}${h(m)}><div${r(K(N),"data-space-before")}${r(["split-inner","uses-spacing-utils",`align-${E}`,I,`gap-${M}`,{reversed:s}],"class:list")}${r(a,"data-split-id")}${r($?`--split-fixed-width: ${$}px;`:"","style")}><div class="pane first flow"${h(T)}>${s?e`${c(t,i.second,e`${n&&e`${l(t,"Component",p,{contentSections:n,useDefaultEditableBinding:A})}`}`)}`:e`${c(t,i.first,e`${n&&e`${l(t,"Component",p,{contentSections:n,useDefaultEditableBinding:A})}`}`)}`}</div><div class="pane second flow"${h(W)}>${s?e`${c(t,i.first,e`${d&&e`${l(t,"Component",p,{contentSections:d,useDefaultEditableBinding:B})}`}`)}`:e`${c(t,i.second,e`${d&&e`${l(t,"Component",p,{contentSections:d,useDefaultEditableBinding:B})}`}`)}`}</div></div>${f>0&&e`<style>${G(`
      @container (max-width: ${f}px) {
        .split-inner[data-split-id="${a}"] {
          grid-template-columns: var(--split-columns-mobile);
        }
        .split[data-bleed] > .split-inner[data-split-id="${a}"] > .pane {
          margin-inline: 0;
        }
        ${C?`
        .split-inner.reversed[data-split-id="${a}"] .pane.first {
          order: 2;
        }
        .split-inner.reversed[data-split-id="${a}"] .pane.second {
          order: 1;
        }
        `:""}
      }
    `)}</style>`}</section>`},"C:/Users/Creatememori/Documents/deepseek-harness/default-workspace/stratus-astro-documentation-template-main/src/components/building-blocks/wrappers/split/Split.astro",void 0),X="C:/Users/Creatememori/Documents/deepseek-harness/default-workspace/stratus-astro-documentation-template-main/src/components/building-blocks/wrappers/split/Split.astro",oe=void 0;export{y as default,X as file,re as t,oe as url};
