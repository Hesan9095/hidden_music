(() => {
"use strict";
const $=s=>document.querySelector(s);
const base=document.body.dataset.base||"";
const page=document.body.dataset.page||"home";
const audio=$("#audioPlayer");
let data,queue=[],current=-1,visible=12,toastTimer;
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
function playAt(index,list=queue){if(!list.length)return;const target=(index+list.length)%list.length;const t=list[target];if(!t?.file){notify("این آهنگ در آرشیو ثبت شده، اما لینک صوتی مستقیمِ قابل‌پخش هنوز موجود نیست.");return}queue=list;current=target;
 audio.src=t.file;audio.load();$("#currentTitle").textContent=t.title;$("#currentCover").src=asset(t.cover);$("#currentCover").onerror=()=>$("#currentCover").src=base+"images/fav/favmain.png";$("#downloadBtn").href=t.file;$("#downloadBtn").textContent="دانلود آهنگ ↗";$("#downloadBtn").setAttribute("download","");$("#musicPlayer").classList.add("active");
 audio.play().then(()=>syncPlay()).catch(()=>{syncPlay();notify("پخش خودکار انجام نشد؛ دوباره دکمه پخش را بزن")});renderActive();
}
function syncPlay(){if($("#playBtn"))$("#playBtn").textContent=audio.paused?"▶":"Ⅱ"}
function renderActive(){
 document.querySelectorAll("[data-track-index]").forEach(el=>el.classList.toggle("is-playing",Number(el.dataset.trackIndex)===current&&queue===allTracks()));
 document.querySelectorAll("[data-album-index]").forEach(el=>el.classList.toggle("is-playing",Number(el.dataset.albumIndex)===current&&queue!==allTracks()));
}
function toggle(){if(!audio.src){notify("اول یک آهنگ انتخاب کن");return}if(audio.paused)audio.play().then(syncPlay).catch(()=>notify("امکان پخش این لینک وجود ندارد"));else audio.pause();syncPlay()}
function renderHome(){
 const albums=data.albums||[];
 $("#trackCount").textContent=allTracks().length;$("#albumCount").textContent=albums.length;$("#year").textContent=new Date().getFullYear();
 $("#albumGrid").innerHTML=albums.map((a,i)=>`<a class="album-card" href="${safe(a.path)}"><div class="album-image"><img loading="lazy" src="${safe(a.cover)}" alt="${safe(a.title)}"><span class="album-number">${String(i+1).padStart(2,"0")}</span></div><div class="album-info"><div><h3>${safe(a.title)}</h3><p>${safe(a.year)}</p></div><span class="album-arrow">↗</span></div></a>`).join("");
 const latest=allTracks().map((t,i)=>({...t,_i:i})).filter(t=>t.releaseDate).sort((a,b)=>b.releaseDate.localeCompare(a.releaseDate)).slice(0,6);
 $("#latestGrid").innerHTML=latest.map(t=>`<button class="latest-card" data-latest="${t._i}" title="${t.file?"پخش آهنگ":"لینک صوتی مستقیم ثبت نشده"}"><img loading="lazy" src="${safe(asset(t.cover))}" alt=""><span><strong>${safe(t.title)}</strong><small>${safe((t.artists||[]).join(" · "))} · ${safe(t.releaseDate||"")}${t.file?"":" · لینک پخش ثبت نشده"}</small></span><b class="latest-play">▶</b></button>`).join("");
 queue=allTracks();renderArchive();renderSearch();
}
function renderArchive(){
 const q=($("#archiveSearch")?.value||"").trim().toLowerCase(),sort=$("#sortSelect")?.value||"new";
 let list=allTracks().map((t,i)=>({...t,_i:i})).filter(t=>[t.title,t.album,(t.artists||[]).join(" ")].join(" ").toLowerCase().includes(q));
 if(sort==="new")list.sort((a,b)=>(b.releaseDate||"").localeCompare(a.releaseDate||"")||a._i-b._i);
 if(sort==="old")list.sort((a,b)=>(a.releaseDate||"9999").localeCompare(b.releaseDate||"9999")||a._i-b._i);
 if(sort==="az")list.sort((a,b)=>a.title.localeCompare(b.title));
 const shown=list.slice(0,visible);
 $("#archiveMeta").textContent=`${list.length} آهنگ`;
 $("#trackList").innerHTML=shown.length?shown.map((t,i)=>`<div class="track-row ${current===t._i&&queue===allTracks()?"is-playing":""}" data-track-index="${t._i}" data-play="${t._i}" role="button" tabindex="0" aria-label="پخش ${safe(t.title)}"><span class="track-no">${String(i+1).padStart(2,"0")}</span><img class="track-thumb" loading="lazy" src="${safe(asset(t.cover))}" alt=""><span class="track-meta"><span class="track-name">${safe(t.title)}</span><small>${safe((t.artists||[]).join(" · "))}</small></span><span class="track-duration">${safe(t.duration||"—")}</span><span class="track-play" aria-hidden="true">▶</span></div>`).join(""):`<div class="empty-state">آهنگی با این نام پیدا نشد.</div>`;
 const loadMore=$("#loadMore");
 loadMore.hidden=list.length<=12;
 loadMore.textContent=shown.length>=list.length?"نمایش کمتر آهنگ‌ها":"نمایش آهنگ‌های بیشتر";
 loadMore.setAttribute("aria-expanded",String(shown.length>=list.length));
}
function renderSearch(){
 const input=$("#searchInput"),results=$("#searchResults");if(!input||!results)return;
 const q=input.value.trim().toLowerCase();if(!q){results.style.display="none";return}
 const found=allTracks().map((t,i)=>({...t,_i:i})).filter(t=>[t.title,t.album,(t.artists||[]).join(" ")].join(" ").toLowerCase().includes(q)).slice(0,6);
 results.innerHTML=found.length?found.map(t=>`<button class="search-result" data-search-play="${t._i}"><img src="${safe(asset(t.cover))}" alt=""><span>${safe(t.title)}<small>${safe((t.artists||[]).join(" · "))}</small></span></button>`).join(""):`<div class="search-result">نتیجه‌ای پیدا نشد</div>`;
 results.style.display="block";
}
function renderAlbum(){
 const id=document.body.dataset.album;
 const album=data.albums.find(a=>a.id===id);if(!album){$("#albumRoot").innerHTML='<div class="empty-state">آلبوم پیدا نشد.</div>';return}
 document.title=`${album.title} — Mehrad Hidden`;
 queue=album.tracks;
 $("#albumRoot").innerHTML=`<div class="album-page-top"><a class="back-link" href="${base}index.html#albums">بازگشت به آلبوم‌ها <span aria-hidden="true">←</span></a><span class="album-page-label">MEHRAD HIDDEN / DISCOGRAPHY</span></div><section class="album-hero"><img src="${safe(asset(album.cover))}" alt="کاور آلبوم ${safe(album.title)}"><div class="album-heading"><p class="eyebrow">ALBUM / ${safe(album.year)}</p><h1>${safe(album.title)}</h1><p class="year">${safe(album.year)}</p><p class="album-artists">${safe((album.artists||['Mehrad Hidden']).join(' · '))}</p><p class="description">${safe(album.description)}</p></div></section><section class="album-tracks-wrap"><div class="section-head"><div><p class="eyebrow">TRACKLIST</p><h2>ترک‌های آلبوم</h2></div><p>${album.tracks.length} آهنگ</p></div><div id="albumTrackList">${album.tracks.map((t,i)=>`<div class="album-track-row" data-album-index="${i}" data-album-play="${i}" role="button" tabindex="0" aria-label="پخش ${safe(t.title)}"><span class="track-no">${String(i+1).padStart(2,"0")}</span><div class="album-track-info"><strong class="album-track-name">${safe(t.title)}</strong><small class="album-track-artists">${safe((t.artists||album.artists||['Mehrad Hidden']).join(' · '))}</small></div><span class="album-track-duration">${safe(t.duration||'—')}</span><span class="track-play" aria-hidden="true">▶</span></div>`).join("")}</div></section>`;
}
document.addEventListener("error",e=>{
 if(e.target.tagName==="IMG"&&!e.target.dataset.fallback){
   e.target.dataset.fallback="1";
   e.target.src=asset("images/fav/favmain.png");
 }
},true);
audio.addEventListener("error",()=>{
 const track=queue[current];
 if(!track)return;
 const source=track.sourcePage;
 const btn=$("#downloadBtn");
 if(source&&btn){
   btn.href=source;
   btn.removeAttribute("download");
   btn.textContent="پخش در سایت منبع ↗";
   notify("لینک مستقیم پاسخ نداد؛ صفحه پخش جایگزین آماده است.");
 }else{
   notify("این لینک صوتی در دسترس نیست؛ لینک پخش آن باید بررسی شود.");
 }
});
document.addEventListener("click",e=>{
 const p=e.target.closest("[data-play]");if(p){playAt(Number(p.dataset.play),allTracks());return}
 const l=e.target.closest("[data-latest]");if(l){playAt(Number(l.dataset.latest),allTracks());return}
 const s=e.target.closest("[data-search-play]");if(s){playAt(Number(s.dataset.searchPlay),allTracks());$("#searchResults").style.display="none";return}
 const ap=e.target.closest("[data-album-play]");if(ap){playAt(Number(ap.dataset.albumPlay),queue);return}
 if(!e.target.closest(".search-box")&&$("#searchResults"))$("#searchResults").style.display="none";
});
$("#playBtn")?.addEventListener("click",toggle);
$("#nextBtn")?.addEventListener("click",()=>{if(queue.length)playAt(current+1,queue)});
$("#prevBtn")?.addEventListener("click",()=>{if(queue.length)playAt(current-1,queue)});
$("#closePlayer")?.addEventListener("click",()=>{
 audio.pause();audio.removeAttribute("src");audio.load();
 $("#musicPlayer").classList.remove("active");
 $("#currentTitle").textContent="آهنگی انتخاب نشده";
 $("#currentCover").src=base+"images/fav/favmain.png";
 $("#downloadBtn").removeAttribute("href");
 if($("#currentTime"))$("#currentTime").textContent="0:00";
 if($("#duration"))$("#duration").textContent="0:00";
 if($("#seekBar"))$("#seekBar").value="0";
 current=-1;queue=[];syncPlay();renderActive();
});
$("#volumeSlider")?.addEventListener("input",e=>audio.volume=Number(e.target.value));
$("#seekBar")?.addEventListener("input",e=>{if(audio.duration)audio.currentTime=(Number(e.target.value)/1000)*audio.duration});
audio.addEventListener("timeupdate",()=>{if($("#currentTime"))$("#currentTime").textContent=time(audio.currentTime);if($("#seekBar")&&audio.duration)$("#seekBar").value=String(audio.currentTime/audio.duration*1000)});
audio.addEventListener("loadedmetadata",()=>$("#duration")&&($("#duration").textContent=time(audio.duration)));
audio.addEventListener("play",syncPlay);audio.addEventListener("pause",syncPlay);audio.addEventListener("ended",()=>{if(queue.length)playAt(current+1,queue)});
$("#searchInput")?.addEventListener("input",renderSearch);
$("#searchInput")?.addEventListener("keydown",e=>{if(e.key==="Enter"){const q=e.target.value.trim().toLowerCase();$("#archiveSearch").value=e.target.value;visible=12;renderArchive();$("#archive").scrollIntoView({behavior:"smooth"});$("#searchResults").style.display="none"}});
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
 const total=allTracks().filter(t=>[t.title,t.album,(t.artists||[]).join(" ")].join(" ").toLowerCase().includes(q)).length;
 visible=visible>=total?12:total;
 renderArchive();
});
$("#menuToggle")?.addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
$("#mainNav")?.addEventListener("click",e=>{if(e.target.closest("a"))$("#mainNav").classList.remove("open")});
document.addEventListener("keydown",e=>{
 const row=e.target.closest?.('[data-play],[data-album-play]');
 if(row&&(e.key==="Enter"||e.key===" ")){e.preventDefault();if(row.dataset.play!==undefined)playAt(Number(row.dataset.play),allTracks());else playAt(Number(row.dataset.albumPlay),queue);return}
 if(["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName))return;
 if(e.code==="Space"){e.preventDefault();toggle()}
 if(e.code==="ArrowRight"&&queue.length)playAt(current+1,queue);
 if(e.code==="ArrowLeft"&&queue.length)playAt(current-1,queue)
});
try {
  data = window.MUSIC_DATA;
  if (!data || !Array.isArray(data.tracks) || !Array.isArray(data.albums)) {
    throw new Error("MUSIC_DATA is missing or invalid");
  }
  if (page === "home") renderHome();
  else renderAlbum();
} catch (error) {
  console.error("Music archive initialization failed:", error);
  notify("اطلاعات آرشیو بارگذاری نشد؛ فایل data.js را کنار index.html نگه دار.");
}
})();
