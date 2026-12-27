(() => {
"use strict";
const $=s=>document.querySelector(s);
const base=document.body.dataset.base||"";
const page=document.body.dataset.page||"home";
const audio=$("#audioPlayer");
let data,queue=[],sequence=[],current=-1,playingTrack=null,mode="sequence",failed=false,visible=12,toastTimer,shuffle=false,repeat="off",restoring=false,shuffleSeen=new Set(),attempted=new Set(),playGeneration=0,handledFailure=-1;
const asset=(v)=>{
 if(!v)return base+"images/fav/favmain.png";
 if(/^https?:\/\//i.test(v))return v;
 const clean=String(v).replace(/^\/+/, "");
 return base+clean.split("/").map(part=>encodeURIComponent(part)).join("/");
};
const safe=(v)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const time=s=>{if(!Number.isFinite(s))return"0:00";return `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`};
function notify(msg){const el=$("#toast");if(!el)return;el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function allTracks(){return data.tracks||[]}
const normalize=v=>String(v||"").toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[ً-ٰٟـ]/g,"").replace(/[‌‍‎‏]/g," ").replace(/\s+/g," ").trim();
const aliases={"mehrad hidden":"مهراد هیدن","sohrab mj":"سهراب ام جی","saman wilson":"سامان ویلسون","shayea":"شایع","zedbazi":"زدبازی زد بازی","sijal":"سیجل","alireza jj":"علیرضا جی جی","zakhmi":"زخمی","behzad leito":"بهزاد لیتو","heen":"هین","arta":"آرتا","ali k":"علی کی","canis":"کنیس","pishro":"پیشرو رضا پیشرو","sepehr khalse":"سپهر خلسه","saady":"صادی","catchybeatz":"کچی بیتز","mahyar":"مهیار","kaviano":"کاویانو","nava":"نوا","farbod mehr":"فربد مهر","amirali":"امیرعلی","tehran":"تهران","nassim":"نسیم","tara salahi":"تارا صالحی","moody moussavi":"مودی موسوی","toonel":"تونل","pizza":"پیتزا","sefr":"صفر","bozorg":"بزرگ","sallakh":"سلاخ","zoozanaghe":"ذوزنقه","alavis":"الویس"};
function searchText(t){const text=[t.title,t.album,...(t.artists||[])].filter(Boolean).join(" ");let n=normalize(text);for(const [latin,persian] of Object.entries(aliases))if(n.includes(latin))n+=" "+normalize(persian);return n.replace(/\s/g,"")}
function matches(t,q){return searchText(t).includes(normalize(q).replace(/\s/g,""))}
const storageKey="hidden-music-player-v2";
function trackRef(t){let i=allTracks().indexOf(t);if(i>=0)return {kind:"archive",i};for(const a of data.albums||[]){i=a.tracks.indexOf(t);if(i>=0)return {kind:"album",album:a.id,i}}return null}
function fromRef(r){return r?.kind==="archive"?allTracks()[r.i]:data.albums.find(a=>a.id===r?.album)?.tracks[r.i]}
function save(){if(restoring||!data)return;try{localStorage.setItem(storageKey,JSON.stringify({queue:queue.map(trackRef),sequence:sequence.map(trackRef),current,playing:trackRef(playingTrack),mode,failed,position:Number.isFinite(audio.currentTime)?audio.currentTime:0,shuffle,repeat}))}catch{}}
function restore(){try{let st=JSON.parse(localStorage.getItem(storageKey));if(!st){const old=JSON.parse(localStorage.getItem("hidden-music-player-v1"));if(old&&Array.isArray(old.queue))st={...old,playing:old.queue[old.current],sequence:old.queue,queue:[],mode:"sequence",failed:false}}if(!st)return;queue=Array.isArray(st.queue)?st.queue.map(fromRef).filter(Boolean):[];sequence=Array.isArray(st.sequence)?st.sequence.map(fromRef).filter(Boolean):[];current=Number.isInteger(st.current)?st.current:-1;playingTrack=fromRef(st.playing)||null;mode=st.mode==="queue"?"queue":"sequence";failed=!!st.failed;shuffle=!!st.shuffle;repeat=["off","all","one"].includes(st.repeat)?st.repeat:"off";if(shuffle&&current>=0)shuffleSeen.add(current);if(playingTrack?.file&&!failed){restoring=true;showTrack(playingTrack);audio.src=playingTrack.file;audio.addEventListener("loadedmetadata",()=>{try{audio.currentTime=Math.min(Math.max(0,Number(st.position)||0),audio.duration||0)}catch{}restoring=false},{once:true});audio.addEventListener("error",()=>{restoring=false;failed=true;save();notify("لینک آخرین آهنگ در دسترس نیست.")},{once:true});audio.load();renderActive()}renderQueue();syncModes()}catch{}}
function showTrack(t){$("#currentTitle").textContent=t.title;$("#currentCover").src=asset(t.cover);$("#currentCover").onerror=()=>$("#currentCover").src=base+"images/fav/favmain.png";if(t.file){$("#downloadBtn").href=t.file;$("#downloadBtn").textContent="دانلود آهنگ ↗";$("#downloadBtn").setAttribute("download","")}else{$("#downloadBtn").removeAttribute("href");$("#downloadBtn").textContent="لینک پخش موجود نیست";}$("#musicPlayer").classList.add("active");$("#expandedTitle").textContent=t.title;$("#expandedArtist").textContent=(t.artists||[]).join(" · ");$("#expandedCover").src=asset(t.cover);updateColor(t);if("mediaSession" in navigator&&typeof MediaMetadata!=="undefined")navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:(t.artists||[]).join(" · "),album:t.album||"",artwork:[{src:new URL(asset(t.cover),location.href).href}]})}
function updateColor(t){const img=new Image();img.crossOrigin="anonymous";img.onload=()=>{try{const c=document.createElement("canvas");c.width=c.height=1;const x=c.getContext("2d");x.drawImage(img,0,0,1,1);const [r,g,b]=x.getImageData(0,0,1,1).data;$("#musicPlayer").style.setProperty("--cover-color",`${r},${g},${b}`);$("#expandedPlayer").style.setProperty("--cover-color",`${r},${g},${b}`)}catch{$("#musicPlayer").style.removeProperty("--cover-color")}};img.onerror=()=>$("#musicPlayer").style.removeProperty("--cover-color");img.src=asset(t.cover)}
function addToQueue(t){if(!t)return;queue.push(t);renderQueue();save();notify("به صف پخش اضافه شد")}
function renderQueue(){const el=$("#queueList");if(!el)return;el.innerHTML=queue.length?queue.map((t,i)=>`<li class="queue-item"><button class="queue-title" data-queue-play="${i}">${safe(t.title)}</button><div><button data-queue-up="${i}" aria-label="بالا بردن ${safe(t.title)}" ${i===0?'disabled':''}>↑</button><button data-queue-down="${i}" aria-label="پایین بردن ${safe(t.title)}" ${i===queue.length-1?'disabled':''}>↓</button><button data-queue-remove="${i}" aria-label="حذف ${safe(t.title)} از صف">×</button></div></li>`).join(""):'<li class="queue-empty">صف پخش خالی است.</li>';$("#queueCount").textContent=queue.length}
function moveQueue(from,to){if(to<0||to>=queue.length)return;[queue[from],queue[to]]=[queue[to],queue[from]];renderQueue();save()}
function removeQueue(i){if(i<0||i>=queue.length)return;queue.splice(i,1);renderQueue();save()}
function syncModes(){$("#shuffleBtn").setAttribute("aria-pressed",String(shuffle));$("#shuffleBtn").classList.toggle("selected",shuffle);$("#repeatBtn").dataset.mode=repeat;$("#repeatBtn").textContent=repeat==="one"?"↻¹":"↻";$("#repeatBtn").setAttribute("aria-label",repeat==="one"?"تکرار یک آهنگ":repeat==="all"?"تکرار فهرست":"تکرار خاموش");$("#repeatBtn").classList.toggle("selected",repeat!=="off")}
function startQueued(index=0){if(!queue.length)return false;const t=queue.splice(index,1)[0];if(!t)return false;mode="queue";renderQueue();startTrack(t);return true}
function startTrack(t){const generation=++playGeneration;playingTrack=t;failed=false;handledFailure=-1;renderActive();showTrack(t);if(!t?.file){handleFailure(generation);return}audio.src=t.file;audio.load();save();audio.play().then(()=>{if(generation===playGeneration)syncPlay()}).catch(err=>{if(generation!==playGeneration)return;if(err.name==="NotAllowedError"){notify("برای ادامه دکمه پخش را بزن");syncPlay()}else handleFailure(generation)})}
function handleFailure(generation){if(generation!==playGeneration||handledFailure===generation||restoring)return;handledFailure=generation;failed=true;audio.pause();syncPlay();if(mode==="queue"){notify("پخش آهنگ صف ناموفق بود؛ برای پخش بعدی دکمه پخش را بزن.");save();return}if(playingTrack)attempted.add(playingTrack);notify("این آهنگ پخش نشد؛ آهنگ بعدی بررسی می‌شود.");advance(1,true,true)}
function playAt(index,list){if(!list?.length||index<0||index>=list.length)return;sequence=list.slice();current=index;mode="sequence";attempted.clear();shuffleSeen.clear();if(shuffle)shuffleSeen.add(current);startTrack(sequence[current])}
function advance(direction=1,automatic=false,onError=false){
 if(direction>0&&queue.length&&!onError){startQueued();return}
 if(mode==="queue"){if(automatic||direction>0){audio.pause();save();return}return}
 if(!sequence.length)return;
 if(automatic&&!onError&&repeat==="one"&&playingTrack?.file){audio.currentTime=0;audio.play().catch(()=>{});return}
 let next=current;
 if(shuffle&&direction>0&&!onError){let options=sequence.map((_,i)=>i).filter(i=>!shuffleSeen.has(i));if(!options.length&&repeat==="all"){shuffleSeen.clear();options=sequence.map((_,i)=>i).filter(i=>i!==current)}if(!options.length){audio.pause();save();return}next=options[Math.floor(Math.random()*options.length)];shuffleSeen.add(next)}
 else {for(let n=0;n<sequence.length;n++){next+=direction;if(next<0||next>=sequence.length){if(onError||repeat!=="all"){audio.pause();save();return}next=(next+sequence.length)%sequence.length}if(!attempted.has(sequence[next]))break}}
 if(next<0||next>=sequence.length||attempted.has(sequence[next])){audio.pause();save();return}current=next;startTrack(sequence[current]);
}
function syncPlay(){if($("#playBtn"))$("#playBtn").textContent=audio.paused?"▶":"Ⅱ";if($("#expandedPlay"))$("#expandedPlay").textContent=audio.paused?"▶":"Ⅱ";if("mediaSession" in navigator)navigator.mediaSession.playbackState=audio.paused?"paused":"playing";save()}
function renderActive(){
 document.querySelectorAll("[data-track-index]").forEach(el=>el.classList.toggle("is-playing",allTracks()[Number(el.dataset.trackIndex)]===playingTrack));
 document.querySelectorAll("[data-album-index]").forEach(el=>el.classList.toggle("is-playing",data.albums.find(a=>a.id===document.body.dataset.album)?.tracks[Number(el.dataset.albumIndex)]===playingTrack));
}
function toggle(){if(audio.paused&&queue.length){startQueued();return}if(!audio.src||failed||audio.ended){notify("اول یک آهنگ انتخاب کن");return}if(audio.paused)audio.play().then(syncPlay).catch(()=>notify("امکان پخش این لینک وجود ندارد"));else audio.pause();syncPlay()}
function renderHome(){
 const albums=data.albums||[];
 $("#trackCount").textContent=allTracks().length;$("#albumCount").textContent=albums.length;$("#year").textContent=new Date().getFullYear();
 $("#albumGrid").innerHTML=albums.map((a,i)=>`<div class="album-card"><a href="${safe(a.path)}" aria-label="مشاهده آلبوم ${safe(a.title)}"><div class="album-image"><img loading="lazy" src="${safe(a.cover)}" alt="${safe(a.title)}"><span class="album-number">${String(i+1).padStart(2,"0")}</span></div><div class="album-info"><div><h3>${safe(a.title)}</h3><p>${safe(a.year)}</p></div><span class="album-arrow">↗</span></div></a><button class="album-play-overlay" data-album-start="${i}" aria-label="پخش آلبوم ${safe(a.title)}">▶</button></div>`).join("");
 const latest=allTracks().map((t,i)=>({...t,_i:i})).filter(t=>t.releaseDate).sort((a,b)=>b.releaseDate.localeCompare(a.releaseDate)).slice(0,6);
 $("#latestGrid").innerHTML=latest.map(t=>`<button class="latest-card" data-latest="${t._i}" title="${t.file?"پخش آهنگ":"لینک صوتی مستقیم ثبت نشده"}"><img loading="lazy" src="${safe(asset(t.cover))}" alt=""><span><strong>${safe(t.title)}</strong><small>${safe((t.artists||[]).join(" · "))} · ${safe(t.releaseDate||"")}${t.file?"":" · لینک پخش ثبت نشده"}</small></span><b class="latest-play">▶</b></button>`).join("");
 renderArchive();renderSearch();
}
function archiveEntries(){
 const q=$("#archiveSearch")?.value||"",sort=$("#sortSelect")?.value||"new";
 let list=allTracks().map((t,i)=>({...t,_i:i})).filter(t=>matches(t,q));
 if(sort==="new")list.sort((a,b)=>(b.releaseDate||"").localeCompare(a.releaseDate||"")||a._i-b._i);
 if(sort==="old")list.sort((a,b)=>(a.releaseDate||"9999").localeCompare(b.releaseDate||"9999")||a._i-b._i);
 if(sort==="az")list.sort((a,b)=>a.title.localeCompare(b.title));
 return list;
}
function playArchiveTrack(index){const list=archiveEntries().map(t=>allTracks()[t._i]);const target=list.indexOf(allTracks()[index]);if(target>=0)playAt(target,list);else playAt(index,allTracks())}
function renderArchive(){
 const list=archiveEntries();
 const shown=list.slice(0,visible);
 $("#archiveMeta").textContent=`${list.length} آهنگ`;
 $("#trackList").innerHTML=shown.length?shown.map((t,i)=>`<div class="track-row ${allTracks()[t._i]===playingTrack?"is-playing":""}" data-track-index="${t._i}" data-play="${t._i}" role="button" tabindex="0" aria-label="پخش ${safe(t.title)}"><span class="track-no">${String(i+1).padStart(2,"0")}</span><img class="track-thumb" loading="lazy" src="${safe(asset(t.cover))}" alt=""><span class="track-meta"><span class="track-name">${safe(t.title)}</span><small>${safe((t.artists||[]).join(" · "))}</small></span><span class="track-duration">${safe(t.duration||"—")}</span><button class="queue-add" data-add-archive="${t._i}" aria-label="افزودن ${safe(t.title)} به صف">＋</button><span class="track-play" aria-hidden="true">▶</span></div>`).join(""):`<div class="empty-state">آهنگی با این نام پیدا نشد.</div>`;
 const loadMore=$("#loadMore");
 loadMore.hidden=list.length<=12;
 loadMore.textContent=shown.length>=list.length?"نمایش کمتر آهنگ‌ها":"نمایش آهنگ‌های بیشتر";
 loadMore.setAttribute("aria-expanded",String(shown.length>=list.length));
}
function renderSearch(){
 const input=$("#searchInput"),results=$("#searchResults");if(!input||!results)return;
 const q=input.value.trim();if(!q){results.style.display="none";return}
 const found=allTracks().map((t,i)=>({...t,_i:i})).filter(t=>matches(t,q)).slice(0,6);
 const albums=(data.albums||[]).filter(a=>matches(a,q)).slice(0,3);
 results.innerHTML=(found.length||albums.length)?found.map(t=>`<button class="search-result" data-search-play="${t._i}"><img src="${safe(asset(t.cover))}" alt=""><span>${safe(t.title)}<small>${safe((t.artists||[]).join(" · "))}</small></span></button>`).join("")+albums.map(a=>`<a class="search-result" href="${safe(asset(a.path))}"><img src="${safe(asset(a.cover))}" alt=""><span>${safe(a.title)}<small>آلبوم</small></span></a>`).join(""):`<div class="search-result">نتیجه‌ای پیدا نشد</div>`;
 results.style.display="block";
}
function renderAlbum(){
 const id=document.body.dataset.album;
 const album=data.albums.find(a=>a.id===id);if(!album){$("#albumRoot").innerHTML='<div class="empty-state">آلبوم پیدا نشد.</div>';return}
 document.title=`${album.title} — Mehrad Hidden`;
 $("#albumRoot").innerHTML=`<div class="album-page-top"><a class="back-link" href="${base}index.html#albums">بازگشت به آلبوم‌ها <span aria-hidden="true">←</span></a><span class="album-page-label">MEHRAD HIDDEN / DISCOGRAPHY</span></div><section class="album-hero"><img src="${safe(asset(album.cover))}" alt="کاور آلبوم ${safe(album.title)}"><div class="album-heading"><p class="eyebrow">ALBUM / ${safe(album.year)}</p><h1>${safe(album.title)}</h1><p class="year">${safe(album.year)}</p><p class="album-artists">${safe((album.artists||['Mehrad Hidden']).join(' · '))}</p><p class="description">${safe(album.description)}</p></div></section><section class="album-tracks-wrap"><div class="section-head"><div><p class="eyebrow">TRACKLIST</p><h2>ترک‌های آلبوم</h2></div><p>${album.tracks.length} آهنگ</p></div><div id="albumTrackList">${album.tracks.map((t,i)=>`<div class="album-track-row" data-album-index="${i}" data-album-play="${i}" role="button" tabindex="0" aria-label="پخش ${safe(t.title)}"><span class="track-no">${String(i+1).padStart(2,"0")}</span><div class="album-track-info"><strong class="album-track-name">${safe(t.title)}</strong><small class="album-track-artists">${safe((t.artists||album.artists||['Mehrad Hidden']).join(' · '))}</small></div><span class="album-track-duration">${safe(t.duration||'—')}</span><button class="queue-add" data-add-album="${i}" aria-label="افزودن ${safe(t.title)} به صف">＋</button><span class="track-play" aria-hidden="true">▶</span></div>`).join("")}</div></section>`;
}
function initPlayerUI(){
 const player=$("#musicPlayer");
 $(".controls").insertAdjacentHTML("afterbegin",'<button id="shuffleBtn" aria-label="پخش تصادفی" aria-pressed="false" title="پخش تصادفی">⤨</button>');
 $(".controls").insertAdjacentHTML("beforeend",'<button id="mobileClose" class="mobile-close" aria-label="بستن پخش‌کننده">×</button><button id="repeatBtn" aria-label="تکرار خاموش" title="تکرار">↻</button><button id="queueBtn" aria-label="صف پخش" title="صف پخش">☷ <span id="queueCount">0</span></button>');
 $("#currentCover").setAttribute("role","button");$("#currentCover").setAttribute("tabindex","0");$("#currentCover").setAttribute("aria-label","نمای بزرگ پخش‌کننده");
 player.insertAdjacentHTML("afterend",`<dialog id="queueDialog" class="music-dialog"><div class="dialog-head"><h2>صف پخش</h2><button data-close-dialog="queueDialog" aria-label="بستن صف">×</button></div><p class="dialog-hint">با دکمه‌های بالا و پایین ترتیب آهنگ‌ها را تغییر بده.</p><ol id="queueList" class="queue-list"></ol></dialog><dialog id="expandedPlayer" class="music-dialog expanded-player"><div class="dialog-head"><span>NOW PLAYING</span><button data-close-dialog="expandedPlayer" aria-label="بستن نمای بزرگ">×</button></div><img id="expandedCover" src="${safe(asset('images/fav/favmain.png'))}" alt="کاور آهنگ"><h2 id="expandedTitle">آهنگی انتخاب نشده</h2><p id="expandedArtist"></p><div class="timeline"><span id="expandedTime">0:00</span><input id="expandedSeek" type="range" min="0" max="1000" value="0" aria-label="موقعیت پخش"><span id="expandedDuration">0:00</span></div><div class="expanded-controls"><button id="expandedPrev" aria-label="آهنگ قبلی">|◀</button><button id="expandedPlay" aria-label="پخش یا توقف">▶</button><button id="expandedNext" aria-label="آهنگ بعدی">▶|</button><button id="expandedQueue" aria-label="صف پخش">☷</button></div></dialog>`);
 $("#mobileClose").addEventListener("click",()=>$("#closePlayer").click());
 $("#shuffleBtn").addEventListener("click",()=>{shuffle=!shuffle;shuffleSeen.clear();if(shuffle&&current>=0)shuffleSeen.add(current);syncModes();save()});$("#repeatBtn").addEventListener("click",()=>{repeat=repeat==="off"?"all":repeat==="all"?"one":"off";syncModes();save()});
 $("#queueBtn").addEventListener("click",()=>{renderQueue();$("#queueDialog").showModal()});
 const openExpanded=()=>$("#expandedPlayer").showModal();$("#currentCover").addEventListener("click",openExpanded);$("#currentCover").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();openExpanded()}});
 document.querySelectorAll("[data-close-dialog]").forEach(b=>b.addEventListener("click",()=>document.getElementById(b.dataset.closeDialog).close()));
 $("#expandedPlay").addEventListener("click",toggle);$("#expandedPrev").addEventListener("click",()=>advance(-1));$("#expandedNext").addEventListener("click",()=>advance(1));$("#expandedSeek").addEventListener("input",e=>{if(audio.duration)audio.currentTime=Number(e.target.value)/1000*audio.duration});$("#expandedQueue").addEventListener("click",()=>{$("#expandedPlayer").close();renderQueue();$("#queueDialog").showModal()});
 if("mediaSession" in navigator){for(const [action,handler] of Object.entries({play:()=>{if(audio.paused)toggle()},pause:()=>audio.pause(),previoustrack:()=>advance(-1),nexttrack:()=>advance(1),seekto:e=>{if(Number.isFinite(e.seekTime))audio.currentTime=e.seekTime}})){try{navigator.mediaSession.setActionHandler(action,handler)}catch{}}}
 syncModes();renderQueue();
}
document.addEventListener("error",e=>{
 if(e.target.tagName==="IMG"&&!e.target.dataset.fallback){
   e.target.dataset.fallback="1";
   e.target.src=asset("images/fav/favmain.png");
 }
},true);
audio.addEventListener("error",()=>handleFailure(playGeneration));
document.addEventListener("click",e=>{
 const albumStart=e.target.closest("[data-album-start]");if(albumStart){const list=data.albums[Number(albumStart.dataset.albumStart)]?.tracks||[];const first=list.findIndex(t=>t.file);if(first>=0)playAt(first,list);else notify("لینک پخش این آلبوم موجود نیست.");return}
 const addA=e.target.closest("[data-add-archive]");if(addA){addToQueue(allTracks()[Number(addA.dataset.addArchive)]);return}
 const addB=e.target.closest("[data-add-album]");if(addB){addToQueue(data.albums.find(a=>a.id===document.body.dataset.album)?.tracks[Number(addB.dataset.addAlbum)]);return}
 const qp=e.target.closest("[data-queue-play]");if(qp){startQueued(Number(qp.dataset.queuePlay));return}
 const qu=e.target.closest("[data-queue-up]");if(qu){const i=Number(qu.dataset.queueUp);moveQueue(i,i-1);return}
 const qd=e.target.closest("[data-queue-down]");if(qd){const i=Number(qd.dataset.queueDown);moveQueue(i,i+1);return}
 const qr=e.target.closest("[data-queue-remove]");if(qr){removeQueue(Number(qr.dataset.queueRemove));return}
 const p=e.target.closest("[data-play]");if(p){playArchiveTrack(Number(p.dataset.play));return}
 const l=e.target.closest("[data-latest]");if(l){playAt(Number(l.dataset.latest),allTracks());return}
 const s=e.target.closest("[data-search-play]");if(s){playAt(Number(s.dataset.searchPlay),allTracks());$("#searchResults").style.display="none";return}
 const ap=e.target.closest("[data-album-play]");if(ap){playAt(Number(ap.dataset.albumPlay),data.albums.find(a=>a.id===document.body.dataset.album)?.tracks||[]);return}
 if(!e.target.closest(".search-box")&&$("#searchResults"))$("#searchResults").style.display="none";
});
$("#playBtn")?.addEventListener("click",toggle);
$("#nextBtn")?.addEventListener("click",()=>advance(1));
$("#prevBtn")?.addEventListener("click",()=>advance(-1));
$("#closePlayer")?.addEventListener("click",()=>{
 audio.pause();audio.removeAttribute("src");audio.load();
 $("#musicPlayer").classList.remove("active");
 $("#currentTitle").textContent="آهنگی انتخاب نشده";
 $("#currentCover").src=base+"images/fav/favmain.png";
 $("#downloadBtn").removeAttribute("href");
 if($("#currentTime"))$("#currentTime").textContent="0:00";
 if($("#duration"))$("#duration").textContent="0:00";
 if($("#seekBar"))$("#seekBar").value="0";
 current=-1;playingTrack=null;sequence=[];mode="sequence";failed=false;playGeneration++;syncPlay();renderActive();renderQueue();save();
});
$("#volumeSlider")?.addEventListener("input",e=>audio.volume=Number(e.target.value));
$("#seekBar")?.addEventListener("input",e=>{if(audio.duration)audio.currentTime=(Number(e.target.value)/1000)*audio.duration});
audio.addEventListener("timeupdate",()=>{if($("#currentTime"))$("#currentTime").textContent=time(audio.currentTime);if($("#seekBar")&&audio.duration)$("#seekBar").value=String(audio.currentTime/audio.duration*1000);$("#expandedTime").textContent=time(audio.currentTime);$("#expandedSeek").value=$("#seekBar").value;if("mediaSession" in navigator&&navigator.mediaSession.setPositionState&&Number.isFinite(audio.duration)&&audio.duration>0){try{navigator.mediaSession.setPositionState({duration:audio.duration,playbackRate:audio.playbackRate,position:Math.min(audio.currentTime,audio.duration)})}catch{}}save()});
audio.addEventListener("loadedmetadata",()=>{if($("#duration"))$("#duration").textContent=time(audio.duration);$("#expandedDuration").textContent=time(audio.duration)});
audio.addEventListener("play",syncPlay);audio.addEventListener("pause",syncPlay);audio.addEventListener("ended",()=>{attempted.clear();advance(1,true)});
$("#searchInput")?.addEventListener("input",renderSearch);
$("#searchInput")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();if(page!=="home"){location.href=base+"index.html?search="+encodeURIComponent(e.target.value)+"#archive";return}$("#archiveSearch").value=e.target.value;visible=12;renderArchive();$("#archive").scrollIntoView({behavior:"smooth"});$("#searchResults").style.display="none"}});
$("#archiveSearch")?.addEventListener("focus",()=>{
 const list=$("#trackList");
 if(list)list.style.minHeight=`${list.getBoundingClientRect().height}px`;
});
$("#archiveSearch")?.addEventListener("blur",e=>{
 const list=$("#trackList");
 if(list&&!e.target.value.trim())list.style.minHeight="";
});
$("#archiveSearch")?.addEventListener("input",()=>{visible=12;renderArchive()});
$("#sortSelect")?.addEventListener("change",()=>{visible=12;renderArchive()});
$("#loadMore")?.addEventListener("click",()=>{
 const q=($("#archiveSearch")?.value||"").trim().toLowerCase();
 const total=allTracks().filter(t=>matches(t,q)).length;
 visible=visible>=total?12:total;
 renderArchive();
});
$("#menuToggle")?.addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
$("#mainNav")?.addEventListener("click",e=>{if(e.target.closest("a"))$("#mainNav").classList.remove("open")});
document.addEventListener("keydown",e=>{
 const row=e.target.closest?.('[data-play],[data-album-play]');
 if(row&&!e.target.closest("button")&&(e.key==="Enter"||e.key===" ")){e.preventDefault();if(row.dataset.play!==undefined)playArchiveTrack(Number(row.dataset.play));else playAt(Number(row.dataset.albumPlay),data.albums.find(a=>a.id===document.body.dataset.album)?.tracks||[]);return}
 if(["INPUT","TEXTAREA","SELECT","BUTTON","A"].includes(document.activeElement.tagName)||document.activeElement.isContentEditable)return;
 if(e.code==="Space"){e.preventDefault();toggle()}
 if(e.code==="ArrowRight")advance(1);
 if(e.code==="ArrowLeft")advance(-1)
});
try {
  data = window.MUSIC_DATA;
  if (!data || !Array.isArray(data.tracks) || !Array.isArray(data.albums)) {
    throw new Error("MUSIC_DATA is missing or invalid");
  }
  initPlayerUI();
  if (page === "home") {renderHome();const q=new URLSearchParams(location.search).get("search");if(q){$("#archiveSearch").value=q;renderArchive()}}
  else renderAlbum();
  restore();
} catch (error) {
  console.error("Music archive initialization failed:", error);
  notify("اطلاعات آرشیو بارگذاری نشد؛ فایل data.js را کنار index.html نگه دار.");
}
})();
