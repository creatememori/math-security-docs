var l=class extends HTMLElement{shadowRoot;iframeLoaded=!1;domRefFrame;domRefImg;domRefPlayButton;hash=void 0;static preconnected=!1;constructor(){super()}static get observedAttributes(){return["videoid"]}get isUnlisted(){return this.hasAttribute("unlisted")?this.getAttribute("unlisted")==="true"||this.getAttribute("unlisted")==="":!1}get enableTracking(){return this.hasAttribute("enabletracking")}get hasCustomPlaceholder(){return this.hasAttribute("customplaceholder")}get customPlaceholder(){return this.getAttribute("customplaceholder")||""}get videoId(){const e=this.getAttribute("videoid");if(!e)return"";if(this.isUnlisted){const[t,o]=e.split("/");return this.hash=o,t}return e}get loop(){return this.hasAttribute("loop")}set videoId(e){this.setAttribute("videoid",e)}get videoPlay(){return this.getAttribute("videoplay")||"Play"}set videoPlay(e){this.setAttribute("videoplay",e)}get videoTitle(){return this.getAttribute("videotitle")||"Video"}set videoTitle(e){this.setAttribute("videotitle",e)}get videoStartAt(){return this.getAttribute("start")||"0s"}set videoStartAt(e){this.setAttribute("start",e)}get autoLoad(){return this.hasAttribute("autoload")}set autoLoad(e){e?this.setAttribute("autoload",""):this.removeAttribute("autoload")}get autoPlay(){return this.hasAttribute("autoplay")}set autoPlay(e){e?this.setAttribute("autoplay","autoplay"):this.removeAttribute("autoplay")}},n=class extends l{constructor(){super()}addStyles(){return`<style>
        :host {
          contain: content;
          display: block;
          position: relative;
          width: 100%;
          aspect-ratio:16 / 9;
        }

        #frame, #fallbackPlaceholder, iframe, #custom-placeholder {
        	position: absolute;
        	height:100%;
        	width:100%;
			inset-inline-start: 0;
			inset-block-start: 0;
        }

        #frame {
        	cursor: pointer;
        }
		
		#fallbackPlaceholder, #custom-placeholder {
			object-fit: cover;
		}

	    #frame::before {
			content: '';
			display: block;
			position: absolute;
			top: 0;
			${this.hasCustomPlaceholder?"":"background-image: url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAADGCAYAAAAT+OqFAAAAdklEQVQoz42QQQ7AIAgEF/T/D+kbq/RWAlnQyyazA4aoAB4FsBSA/bFjuF1EOL7VbrIrBuusmrt4ZZORfb6ehbWdnRHEIiITaEUKa5EJqUakRSaEYBJSCY2dEstQY7AuxahwXFrvZmWl2rh4JZ07z9dLtesfNj5q0FU3A5ObbwAAAABJRU5ErkJggg==);"}
			background-position: top;
			height: 60px;
			padding-bottom: 50px;
			width: 100%;
			transition: all 0.2s cubic-bezier(0, 0, 0.2, 1);
			z-index: 1;
	  	}
	
	  	/* play button */
	  	.lvo-playbtn {
			width: 70px;
			height: 46px;
			background-color: #212121;
			z-index: 1;
			opacity: 0.8;
			border-radius: 10%;
			transition: all 0.2s cubic-bezier(0, 0, 0.2, 1);
			border: 0;
	  	}
		
		#frame:hover .lvo-playbtn {
			background-color: rgb(98, 175, 237);
			opacity: 1;
			cursor: pointer;
		}
		
		/* play button triangle */
		.lvo-playbtn::before {
			content: '';
			border-style: solid;
			border-width: 11px 0 11px 19px;
			border-color: transparent transparent transparent #fff;
		}

		.lvo-playbtn,
		.lvo-playbtn::before {
			position: absolute;
			top: 50%;
			left: 50%;
			transform: translate3d(-50%, -50%, 0);
		}

		/* Post-click styles */
		.lvo-activated {
			cursor: unset;
		}

		#frame.lvo-activated::before,
		.lvo-activated .lvo-playbtn,
		.lvo-activated picture {
			display: none;
		}
    	</style>`}addPictureElement(){return`
		<div id="frame">
		<picture>
        	${this.hasCustomPlaceholder?`<img id="custom-placeholder"
				src="${this.customPlaceholder}"
				decoding="async"
				loading="lazy" />`:`
				<source id="webpPlaceholder" type="image/webp">
				<source id="jpegPlaceholder" type="image/jpeg">
				<img id="fallbackPlaceholder"
					referrerpolicy="origin"
					width="1100"
					height="619"
					decoding="async"
					loading="lazy"
				/>
	  			`}
		</picture>
		<button class="lvo-playbtn"></button>
      	</div>`}},d=class r extends n{constructor(){super(),this.setupDom()}setupDom(){this.shadowRoot?this.shadowRoot.innerHTML="":this.shadowRoot=this.attachShadow({mode:"open"}),this.shadowRoot.innerHTML=this.addStyles()+this.addPictureElement(),this.domRefFrame=this.shadowRoot.querySelector("#frame"),this.domRefImg={fallback:this.shadowRoot.querySelector("#fallbackPlaceholder"),webp:this.shadowRoot.querySelector("#webpPlaceholder"),jpeg:this.shadowRoot.querySelector("#jpegPlaceholder")},this.domRefPlayButton=this.shadowRoot.querySelector(".lvo-playbtn")}connectedCallback(){this.shadowRoot||(this.shadowRoot=this.attachShadow({mode:"open"})),this.addEventListener("pointerover",r.warmConnections,{once:!0}),this.addEventListener("click",()=>this.addIframe())}addIframe(){if(!this.iframeLoaded){const t=this.getIFrameParams(),o=`/video/${this.videoId}${this.isUnlisted?`?h=${this.hash}&${t}`:`?${t}`}`,i=new URL(o,"https://player.vimeo.com/"),a=`
			<iframe frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope" allowfullscreen autoplay="true" ${this.autoPlay?'muted="true"':""} src="${i}"></iframe>`;this.domRefFrame.insertAdjacentHTML("beforeend",a),this.domRefFrame.classList.add("lvo-activated"),this.iframeLoaded=!0}}getIFrameParams(){let t="hd=1&autohide=1&autoplay=1";return t+=this.loop?"&loop=1":"",t+=this.enableTracking?"":"&dnt=1",t+=this.autoPlay?"&muted=1":"",t+=this.videoStartAt?`&#t=${this.videoStartAt}`:"",t}setupComponent(){this.initImagePlaceholder(),this.setAttribute("title",`${this.videoPlay}: ${this.videoTitle}`),this.domRefPlayButton.setAttribute("aria-label",`${this.videoPlay}: ${this.videoTitle}`),this.autoLoad&&this.initIntersectionObserver()}attributeChangedCallback(t,o,i){t==="videoid"&&o!==i&&(this.setupComponent(),this.domRefFrame.classList.contains("lvo-activated")&&(this.domRefFrame.classList.remove("lvo-activated"),this.shadowRoot?.querySelector("iframe").remove()))}initIntersectionObserver(){"IntersectionObserver"in window&&"IntersectionObserverEntry"in window&&new IntersectionObserver((t,o)=>{t.forEach(i=>{i.isIntersecting&&!this.iframeLoaded&&(r.warmConnections(),this.addIframe(),o.unobserve(this))})},{root:null,rootMargin:"0px",threshold:0}).observe(this)}initImagePlaceholder=async()=>{if(this.isUnlisted)return;r.preconnected||r.addPrefetch("preconnect","https://i.vimeocdn.com/");const t=`https://vimeo.com/api/v2/video/${this.videoId}.json`,o=(await(await fetch(t)).json())[0].thumbnail_large,i=o.substr(o.lastIndexOf("/")+1).split("_")[0],a=`https://i.vimeocdn.com/video/${i}.webp?mw=1100&mh=619&q=70`,s=`https://i.vimeocdn.com/video/${i}.jpg?mw=1100&mh=619&q=70`;this.domRefImg.webp.srcset=a,this.domRefImg.jpeg.srcset=s,this.domRefImg.fallback.src=s,this.domRefImg.fallback.setAttribute("aria-label",`${this.videoPlay}: ${this.videoTitle}`),this.domRefImg.fallback.setAttribute("alt",`${this.videoPlay}: ${this.videoTitle}`)};static addPrefetch(t,o,i=null){const a=document.createElement("link");a.rel=t,a.href=o,i&&(a.as=i),a.crossOrigin="true",document.head.append(a)}static warmConnections(){r.preconnected||(Object.entries({preconnect:["https://f.vimeocdn.com","https://player.vimeo.com","https://i.vimeocdn.com"]}).forEach(([t,o])=>{o.forEach(i=>r.addPrefetch(t,i))}),r.preconnected=!0)}};try{customElements.get("lite-vimeo")||customElements.define("lite-vimeo",d)}catch(e){console.error(e)}var c=d;export{c as default};
