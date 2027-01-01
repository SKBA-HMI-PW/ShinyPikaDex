(() => {
  'use strict';
  // Separate from pikachu-shiny-dex-web-v1. Never migrate or share owned IDs.
  const STORAGE_KEY = 'legendary-pokemon-dex-web-v1';
  const APP = 'Legendary Pokemon Dex Web';
  const CARDS = window.LEGENDARY_CARDS;
  const CATEGORIES = [
    { id:'legendary', name:'전설 포켓몬', color:'#3f4884' },
    { id:'ultra', name:'울트라비스트', color:'#287d6d' },
    { id:'gmax', name:'거다이맥스 포켓몬', color:'#99164f' }
  ];
  const byId = new Map(CARDS.map(card => [card.id,card]));
  const state = { owned:new Set(), history:[], filterMode:'all', query:'', category:'all', checkColor:'black', checkAlpha:0.64 };
  const $ = id => document.getElementById(id);
  const validIds = ids => new Set(ids.map(Number).filter(id=>Number.isInteger(id)&&byId.has(id)));
  function settings(data) {
    if (data && ['black','gray'].includes(data.checkColor)) state.checkColor=data.checkColor;
    if (data && [1,.8,.6,.64].includes(Number(data.checkAlpha))) state.checkAlpha=Number(data.checkAlpha);
  }
  function load() {
    try {
      const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
      if(Array.isArray(saved.owned)) state.owned=validIds(saved.owned);
      settings(saved.settings);
    } catch (_) {}
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY,JSON.stringify({app:APP,version:1,owned:[...state.owned].sort((a,b)=>a-b),settings:{checkColor:state.checkColor,checkAlpha:state.checkAlpha},savedAt:new Date().toISOString()}));
    } catch (_) { alert('브라우저 저장 공간에 기록을 저장하지 못했습니다. 백업 파일을 저장해 주세요.'); }
  }
  const overlayRgb=()=>state.checkColor==='gray'?[70,70,70]:[7,7,7];
  function applyCheckStyle() {
    const [r,g,b]=overlayRgb();
    document.documentElement.style.setProperty('--owned-overlay',`rgba(${r},${g},${b},${state.checkAlpha})`);
    $('colorBlackBtn').classList.toggle('active',state.checkColor==='black');
    $('colorGrayBtn').classList.toggle('active',state.checkColor==='gray');
    document.querySelectorAll('.alpha-btn').forEach(btn=>btn.classList.toggle('active',Number(btn.dataset.alpha)===state.checkAlpha));
  }
  function filteredCards() {
    const q=state.query.toLowerCase().trim();
    return CARDS.filter(card => (state.category==='all'||card.category===state.category) &&
      (state.filterMode==='all'||state.owned.has(card.id)===(state.filterMode==='owned')) &&
      (!q || (card.name+' '+card.english+' '+card.variant+(card.variant.includes('색이 다른')?' 이로치 shiny':'')).toLowerCase().includes(q)));
  }
  function groups(cards) {
    return CATEGORIES.map(category=>({...category, cards:cards.filter(card=>card.category===category.id), all:CARDS.filter(card=>card.category===category.id)})).filter(group=>group.cards.length);
  }
  function updateHeader(visibleCount) {
    const owned=state.owned.size,total=CARDS.length;
    $('progressText').textContent=`보유 ${owned} / ${total} · 미보유 ${total-owned} · 완성률 ${(owned*100/total).toFixed(1)}%`;
    $('ownershipFilter').value=state.filterMode;
    $('grid').dataset.filterMode=state.filterMode;
    const parts=[];
    if(state.category!=='all')parts.push(CATEGORIES.find(c=>c.id===state.category).name);
    if(state.filterMode==='unowned')parts.push('미보유 카드만 표시 중');
    if(state.filterMode==='owned')parts.push('보유 카드만 표시 중');
    if(state.query)parts.push(`검색 결과 ${visibleCount}개`);
    $('filterStatus').textContent=parts.join(' · ');$('filterStatus').hidden=!parts.length;
    document.querySelectorAll('[data-category].category-bar button,.category-bar button[data-category]').forEach(b=>{
      const active=b.dataset.category===state.category;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    });
  }
  function render(preserveScroll=false) {
    const previousY=window.scrollY;
    const cards=filteredCards(),frag=document.createDocumentFragment();
    for(const group of groups(cards)) {
      const heading=document.createElement('h2');heading.className='category-heading';heading.dataset.category=group.id;
      heading.append(group.name);
      const count=document.createElement('span');count.textContent=`보유 ${group.all.filter(c=>state.owned.has(c.id)).length} / ${group.all.length}`;heading.append(count);frag.append(heading);
      for(const card of group.cards) {
        const btn=document.createElement('button');btn.type='button';
        const owned=state.owned.has(card.id);
        btn.className='card'+(owned?' owned':'');btn.dataset.id=card.id;
        btn.setAttribute('aria-label',`${card.name} · ${card.variant} · ${owned?'보유':'미보유'}`);btn.setAttribute('aria-pressed',String(owned));
        // Image is a separately cropped cell stored in a compact sprite atlas.
        const img=document.createElement('img');img.src=card.preview||card.image;img.decoding="async";img.alt=card.name+' '+card.variant;img.loading='lazy';img.draggable=false;
        const [x,y,w,h]=card.crop,[aw,ah]=card.atlasSize;
        img.style.left=`${-x/w*100}%`;img.style.top=`${-y/h*100}%`;img.style.width=`${aw/w*100}%`;img.style.height=`${ah/h*100}%`;
        btn.append(img);frag.append(btn);
      }
    }
    $('grid').replaceChildren(frag);$('emptyState').hidden=cards.length>0;updateHeader(cards.length);
    if(preserveScroll) window.scrollTo({top:previousY,behavior:'instant'});
  }
  // Keep the existing card nodes and loaded images when changing ownership.
  function refreshOwnership(changedId) {
    const cards=filteredCards(),grid=$('grid');
    if(state.filterMode!=='all' && changedId===undefined) { render(true); return; }
    if(state.filterMode!=='all' && cards.some(card=>card.id===changedId)) { render(true); return; }
    for(const btn of grid.querySelectorAll('.card')) {
      const id=Number(btn.dataset.id),card=byId.get(id),owned=state.owned.has(id);
      if(state.filterMode!=='all' && id===changedId) { btn.remove(); continue; }
      btn.classList.toggle('owned',owned);
      btn.setAttribute('aria-label',`${card.name} · ${card.variant} · ${owned?'보유':'미보유'}`);
      btn.setAttribute('aria-pressed',String(owned));
    }
    for(const heading of grid.querySelectorAll('.category-heading')) {
      const all=CARDS.filter(card=>card.category===heading.dataset.category);
      if(!cards.some(card=>card.category===heading.dataset.category)) { heading.remove(); continue; }
      heading.querySelector('span').textContent=`보유 ${all.filter(card=>state.owned.has(card.id)).length} / ${all.length}`;
    }
    $('emptyState').hidden=cards.length>0;updateHeader(cards.length);
  }
  function toggle(id) {
    if(!byId.has(id))return;
    const wasOwned=state.owned.has(id);
    if(wasOwned)state.owned.delete(id);else state.owned.add(id);
    state.history.push({id,wasOwned});save();refreshOwnership(id);
  }
  $('grid').addEventListener('click',e=>{const card=e.target.closest('.card');if(card)toggle(Number(card.dataset.id));});
  $('ownershipFilter').addEventListener('change',e=>{state.filterMode=e.target.value;render();window.scrollTo({top:0,behavior:'smooth'});});
  $('searchInput').addEventListener('input',e=>{state.query=e.target.value;render();});
  document.querySelectorAll('.category-bar button').forEach(btn=>btn.addEventListener('click',()=>{state.category=btn.dataset.category;render();window.scrollTo({top:0,behavior:'smooth'});}));
  $('undoBtn').addEventListener('click',()=>{
    const last=state.history.pop();if(!last)return;
    if(last.all)state.owned=new Set(last.all);else if(last.wasOwned)state.owned.add(last.id);else state.owned.delete(last.id);
    save();refreshOwnership(last.all?undefined:last.id);
  });
  $('resetBtn').addEventListener('click',()=>$('confirmDialog').showModal());
  $('confirmReset').addEventListener('click',()=>{state.history.push({all:[...state.owned]});state.owned.clear();save();refreshOwnership();});
  $('menuBtn').addEventListener('click',e=>{e.stopPropagation();$('settingsPopup').hidden=!$('settingsPopup').hidden;});
  $('settingsPopup').addEventListener('click',e=>e.stopPropagation());
  document.addEventListener('click',()=>$('settingsPopup').hidden=true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$('settingsPopup').hidden=true;});
  $('colorBlackBtn').addEventListener('click',()=>{state.checkColor='black';save();applyCheckStyle();});
  $('colorGrayBtn').addEventListener('click',()=>{state.checkColor='gray';save();applyCheckStyle();});
  document.querySelectorAll('.alpha-btn').forEach(btn=>btn.addEventListener('click',()=>{state.checkAlpha=Number(btn.dataset.alpha);save();applyCheckStyle();}));
  function download(blob,filename) {
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  const date=()=>new Date().toISOString().slice(0,10);
  $('exportBtn').addEventListener('click',()=>{
    const owned=[...state.owned].sort((a,b)=>a-b);
    const payload={app:APP,version:1,total:CARDS.length,owned,ownedNames:owned.map(id=>byId.get(id).name+' · '+byId.get(id).variant),settings:{checkColor:state.checkColor,checkAlpha:state.checkAlpha},exportedAt:new Date().toISOString()};
    download(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),`legendary-dex-backup-${date()}.json`);
  });
  $('importBtn').addEventListener('click',()=>$('importFile').click());
  $('importFile').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    try {
      const data=JSON.parse(await file.text());
      // Explicit app marker prevents mixing Pikachu IDs with Legendary IDs.
      if(data.app!==APP||!Array.isArray(data.owned))throw new Error('wrong collection');
      const imported=validIds(data.owned);
      if(!confirm(`전설 도감의 보유 기록을 ${imported.size}개로 교체할까요? 피카츄 도감은 변경되지 않습니다.`))return;
      state.owned=imported;state.history=[];settings(data.settings);save();applyCheckStyle();render();alert('전설 도감 백업을 불러왔습니다.');
    } catch(_) { alert('전설 도감 백업 파일만 불러올 수 있습니다. 피카츄 백업은 피카츄 페이지에서 불러오세요.'); }
    finally { e.target.value=''; }
  });
  function loadImage(src, timeout=12000) {
    return new Promise((resolve,reject)=>{
      const image=new Image();
      const finish=(error)=>{clearTimeout(timer);image.onload=null;image.onerror=null;if(error){image.removeAttribute('src');reject(error);}else resolve(image);};
      const timer=setTimeout(()=>finish(new Error('Image timeout: '+src)),timeout);
      image.onload=()=>finish();image.onerror=()=>finish(new Error('Image failed: '+src));image.src=src;
    });
  }
  function jpgBlob(canvas) {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('JPG encoding timed out')),30000);
      try{canvas.toBlob(blob=>{clearTimeout(timer);blob && blob.type === 'image/jpeg'?resolve(blob):reject(new Error('JPG failed'));},'image/jpeg',0.96);}
      catch(error){clearTimeout(timer);reject(error);}
    });
  }
  function roundedRect(ctx,x,y,w,h,r) {
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  $('saveImageBtn').addEventListener('click',async()=>{
    const cards=filteredCards();if(!cards.length){alert('저장할 카드가 없습니다.');return;}
    const grouped=groups(cards),button=$('saveImageBtn'),oldText=button.textContent;
    // Snapshot controls and checked IDs before asynchronously loading images.
    const owned=new Set(state.owned),variant=state.category,query=state.query,filterMode=state.filterMode,alpha=state.checkAlpha,rgb=overlayRgb();
    button.disabled=true;button.textContent='이미지 만드는 중...';
    try {
      const cols=10,w=134,h=158,gap=6,margin=16,headerH=112,sectionH=40;
      const width=margin*2+cols*w+(cols-1)*gap;
      const height=headerH+margin+grouped.reduce((n,g)=>n+sectionH+Math.ceil(g.cards.length/cols)*(h+gap),0)+margin;
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#08131e';ctx.fillRect(0,0,width,height);ctx.fillStyle='#122536';ctx.fillRect(0,0,width,headerH);
      ctx.textBaseline='top';ctx.fillStyle='#fff';ctx.font='900 33px system-ui, sans-serif';ctx.fillText('전설 포켓몬 도감',margin,12);
      ctx.fillStyle='#d6e0e8';ctx.font='700 23px system-ui, sans-serif';ctx.fillText(`보유 ${owned.size} / ${CARDS.length} · 미보유 ${CARDS.length-owned.size} · 완성률 ${(owned.size*100/CARDS.length).toFixed(1)}%`,margin,52);
      ctx.font='600 18px system-ui, sans-serif';ctx.fillStyle='#9aabba';ctx.fillText([filterMode==='owned'?'보유 카드만':filterMode==='unowned'?'미보유만':'전체 보유 현황',query?'검색: '+query:'',`표시 ${cards.length}개`].filter(Boolean).join(' · '),margin,83);
      // Batch by original atlas, not card order. Keep only four decoded atlases in flight.
      const jobs=new Map();
      let sy=headerH+margin;
      for(const group of grouped) {
        ctx.fillStyle=group.color;roundedRect(ctx,margin,sy,width-margin*2,30,5);ctx.fill();
        ctx.font='700 20px system-ui,sans-serif';ctx.fillStyle='#fff';ctx.fillText(`${group.name} · 보유 ${group.all.filter(c=>owned.has(c.id)).length} / ${group.all.length}`,margin+10,sy+3);
        sy+=sectionH;
        for(let i=0;i<group.cards.length;i++){
          const card=group.cards[i],x=margin+i%cols*(w+gap),y=sy+Math.floor(i/cols)*(h+gap);
          if(!jobs.has(card.image)) jobs.set(card.image,[]);
          jobs.get(card.image).push({card,x,y});
        }
        sy+=Math.ceil(group.cards.length/cols)*(h+gap);
      }
      const queue=[...jobs.entries()];let next=0,drawn=0,fallbacks=0,failure=null;
      button.textContent=`이미지 준비 중... 0 / ${cards.length}`;
      async function worker(){
        while(!failure&&next<queue.length){
          const [source,placements]=queue[next++];
          try{
            let image;
            try{image=await loadImage(source,10000);}
            catch(error){
              // Preserve the save operation on a slow connection. Use the original lossless
              // preview (228×268 per card, larger than the 134×158 output) when possible.
              const preview=placements[0].card.preview;
              if(!preview)throw error;
              const lossless=preview.replace('/fast-','/');
              try{image=await loadImage(lossless,6000);}
              catch(_){image=await loadImage(preview,8000);}
              fallbacks++;
            }
            if(failure)return;
            for(const {card,x,y} of placements){
              const sx=image.naturalWidth/card.atlasSize[0],sy=image.naturalHeight/card.atlasSize[1];
              const [cx,cy,cw,ch]=card.crop;
              ctx.save();roundedRect(ctx,x,y,w,h,8);ctx.clip();
              ctx.drawImage(image,cx*sx,cy*sy,cw*sx,ch*sy,x,y,w,h);
              if(filterMode!=='owned'&&owned.has(card.id)){ctx.fillStyle=`rgba(${rgb.join(',')},${alpha})`;ctx.fillRect(x,y,w,h);}
              ctx.restore();
              drawn++;
            }
            button.textContent=`이미지 준비 중... ${drawn} / ${cards.length}`;
            await new Promise(resolve=>setTimeout(resolve,0));
          }catch(error){failure=error;}
        }
      }
      await Promise.all(Array.from({length:Math.min(4,queue.length)},()=>worker()));
      if(failure)throw failure;
      if(drawn!==cards.length)throw new Error('Incomplete export');
      button.textContent='JPG 파일 생성 중...';
      const blob=await jpgBlob(canvas);
      download(blob,`legendary-dex-${variant}-${filterMode}-${date()}.jpg`);
      if(fallbacks)console.info('Export used preview fallback for '+fallbacks+' atlas files');
    }catch(err){console.error(err);alert('현재 목록 이미지를 저장하지 못했습니다. 새로고침 후 다시 시도해 주세요.');}
    finally{button.disabled=false;button.textContent=oldText;}
  });
  load();applyCheckStyle();render();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
