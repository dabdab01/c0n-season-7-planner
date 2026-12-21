// A map layer for the planner. All geometry uses the same 25-column grid.
const Atlas = (() => {
  // Separate the map fill from text on light surfaces and text inside a pin.
  const tones=['#765400','#c03764'], fills=['#FFDD18','#c03764'];
  const inks=['#322600','#fff'], soft=['#fff28c','#ef9eb0'];
  function territoryPalette(tag,i){
    const name=tag.toLowerCase();
    if(name==='r3d')return {fill:'#FF821B',ink:'#381900',tone:'#963800'};
    const standard={neti:'#7440a0',sfeo:'#a74b0e',oth:'#395e26',ig3m:'#614734'};
    const fill=Object.hasOwn(standard,name)?standard[name]:
      ['#2255a2','#7440a0','#a74b0e','#395e26','#614734','#405573'][i]??('hsl('+Math.round(i*137.5%360)+',55%,34%)');
    return {fill,ink:'#fff',tone:fill};
  }
  const pt=n=>[n.x*40+20,n.y*40+20];
  const definitions = `
    <defs>
      <g id="block" stroke="#71401f" stroke-width="1" stroke-linejoin="round">
        <path d="M-8 -4 0 -9 8 -4V5L0 10 -8 5Z" fill="#efb362"/>
        <path d="M0 1 8 -4V5L0 10Z" fill="#a45c32"/>
        <path d="M-8 -4 0 -9 8 -4 0 1Z" fill="#ffda82"/>
        <path d="M-4.5 -4 0 -6.5 4.5 -4 0 -1.5Z" fill="#b17840"/>
        <path d="M-5 6V1l2 1v5" fill="#643f39"/>
      </g>
      <g id="city" stroke-linejoin="round">
        <path d="M-20 4 -1 -6 21 5 1 17Z" fill="#9f6838" opacity=".35"/>
        <path d="M-19 3 0 -8 19 3 0 14Z" fill="#edbd6f" stroke="#904522"/>
        <use href="#block" transform="translate(0,-7) scale(1.12)"/>
        <use href="#block" transform="translate(-10,1) scale(.72)"/>
        <use href="#block" transform="translate(9,1) scale(.74)"/>
        <use href="#block" transform="translate(0,5) scale(.84)"/>
        <path d="M0 -16V-24" stroke="#6f4d28" stroke-width="1.5"/>
        <path d="M0 -24 10 -22 0 -18" fill="#a73e22"/>
      </g>
      <g id="temple" stroke="#654765" stroke-width="1.2" stroke-linejoin="round">
        <path d="M-18 6 0 -4 19 6 0 17Z" fill="#826080"/>
        <path d="M-16 3 0 -6 16 3 0 12Z" fill="#c9a7be"/>
        <path d="M-12 -7V2L0 9 12 2V-7" fill="#aa7ea0"/>
        <path d="M-9 -5V3M-4 -3V6M5 -3V6M10 -5V3" stroke="#f5dac5" stroke-width="2.5"/>
        <path d="m-15 -7 15-9 15 9-15 9Z" fill="#edc695"/>
        <path d="M-9 -8 0 -22 9 -8 0 -3Z" fill="#986282"/><path d="M0 -22V-3L9 -8Z" fill="#613d66"/>
      </g>
      <g id="trade" stroke="#364e58" stroke-width="1.2" stroke-linejoin="round">
        <path d="M-16 5 0 -4 16 5 0 14Z" fill="#ac9472"/>
        <path d="M-12 -5V4L0 10 12 4V-5" fill="#edc991"/>
        <path d="M-16 -4 0 -17 16 -4 0 3Z" fill="#558791"/>
        <path d="M-12 -2 0 -16 -5 1M5 1 0 -16 12 -2" fill="#fbf0d3"/>
        <path d="M-9 6V1l6 3v5" fill="#624128"/>
      </g>
      <g id="console"><use href="#block"/><path d="M-5 0 -8 -15 8 -15 5 0Z" fill="#315a5e" stroke="#ae7732" stroke-width="3"/></g>
      <g id="capitol" stroke="#6e421f" stroke-width="1" stroke-linejoin="round">
        <path d="M-38 6 0 -10 38 6 0 30Z" fill="#80502e"/>
        <path d="M-37 3 0 -14 37 3 0 26Z" fill="#ffdb82"/>
        <path d="M-31 2 0 -39 32 2 0 21Z" fill="#fdce57"/>
        <path d="M0 21V-39L32 2Z" fill="#b76928"/>
        <path d="M-9 -27 0 -20 9 -27 0 -39Z" fill="#fff5b6"/>
        <path d="M-24 -7 0 9 24 -7M-18 -15 0 -2 18 -15M-29 0 0 17 29 0" fill="none" opacity=".6"/>
      </g>
    </defs>`;
  const glyph={C:'city',T:'temple',P:'capitol',M:'trade',X:'console'};
  const tiles = new Map();
  function footprint(n) {
    const [x,y]=pt(n);
    if(!['S','P'].includes(n.k))return 'M'+(x-20)+' '+(y-20)+'h40v40h-40z';
    return 'M'+(x-20)+' '+(y-40)+'h40v20h20v40h-20v20h-40v-20h-20v-40h20z';
  }
  const defs=definitions+`<clipPath id="limits"><rect width="1000" height="1000" rx="5"/></clipPath>`;
  const ground=['','#f1dfbb','#ebd4a8','#e5c798','#dcb782','#d3a374','#be895d','#aa7848'];
  function coordinates(n){return 'X:'+n.gameX+'  Y:'+n.gameY}
  function label(n){return [n.ref,n.name,n.level?'L'+n.level:''].join(' ').trim()+' · '+coordinates(n)}
  function tile(n) {
    const [x,y]=pt(n);
    const ring=Math.floor(Math.min(n.x,n.y,24-n.x,24-n.y)/2)+1;
    return `<path d="${footprint(n)}" fill="${ground[ring]}" stroke="#ab804e" stroke-opacity=".36" stroke-width=".95"/>`;
  }
  function art(n) {
    const [x,y]=pt(n);
    const symbol=n.k==='S'?`<path d="M0 -12 11 -6V6L0 12 -11 6V-6Z" stroke="#95734b" stroke-width="1.3" fill="#ffefc9"/>
      <text y="4.6" font-size="13.5" fill="#705332">${n.level}</text>`:
      `<use href="#${glyph[n.k]}"/>`+(n.k!=='P'&&n.level?`<circle cx="13" cy="10" r="8.5" fill="${n.k==='T'?'#70415e':'#553d28'}" stroke="#fff2ce" stroke-width="1.35"/><text x="13" y="14" font-size="11.8" fill="white">${n.level}</text>`:'');
    return `<g transform="translate(${x} ${y})">${symbol}</g>`;
  }
  const nodes=Array.from(Planner.nodes.values());
  const basemap=nodes.map(tile).join('');
  const features=nodes.map(art).join('');
  const ticks=Array.from({length:25},(_,i)=>`<text x="${20+i*40}" y="1018">${String.fromCharCode(65+i)}</text><text x="-15" y="${25+i*40}">${i+1}</text><text x="1015" y="${25+i*40}">${i+1}</text>`).join('');
  function terrain() {
    let seeds=823;
    const rand=()=> (seeds=seeds*16807%2147483647)/2147483647;
    let svg='';
    for(let i=0;i<5600;i++)svg+=`M${Math.floor(rand()*1000)} ${Math.floor(rand()*1000)}h${i%4+1}`;
    let dunes='';
    for(const [x,y] of [[30,95],[590,130],[820,20],[910,420],[110,405],[60,875],[770,838],[540,972],[208,680],[816,659]]){
      dunes+=`<g transform="translate(${x} ${y}) rotate(-17)">`;
      for(let j=0;j<6;j++) dunes+=`<path d="M-135 ${j*6}q45 -34 79 -12T17 -7t85 20" transform="translate(0 ${j*6})"/>`;
      dunes+='</g>';
    }
    return `<path d="${svg}" stroke="#70492b" stroke-width="1.3" stroke-opacity=".1"/><g fill="none" stroke="#bb8c50" opacity=".2">${dunes}</g>`;
  }
  function initialize() {
    document.getElementById('scene').innerHTML=`<svg id="atlas" xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 1060 1060" style="font-family:Arial,sans-serif;font-weight:700;text-anchor:middle" role="group" aria-label="${tr('mapAria')}">
      ${defs}<g fill="#886e48" font-size="12">${ticks}</g>
      <g clip-path="url(#limits)">${basemap}${terrain()}<g id="fills"></g></g>
      <rect width="1000" height="1000" rx="5" fill="none" stroke="#ad8858" stroke-width="2"/>
      <g id="landmarks">${features}</g><g id="tracks"></g>
      <g id="hits">${nodes.map(n=>`<path data-id="${n.id}" aria-label="${label(n)}" d="${footprint(n)}" fill="transparent" role="button" tabindex="-1"/>`).join('')}</g>
      </svg>`;
    document.querySelectorAll('#hits path').forEach(p=>tiles.set(p.dataset.id,p));
  }
  function paint(s,forecasts,marking=null) {
    document.getElementById('atlas').setAttribute('aria-label',tr('mapAria'));
    let highlights='', paths='';
    const routes=s[s.active],held=Planner.held(routes[s.team]);
    const planned=new Set(routes.flat().map(n=>n.id));
    tiles.forEach((tile,id)=>{
      const issue=Planner.mapIssue(s,id), enabled=!issue;
      const owner=Planner.owner(s,id);
      const dropped=issue?.code==='abandoned';
      const mine=issue?.code==='duplicate'||(dropped&&routes[s.team].some(stop=>stop.id===id)), node=Planner.nodes.get(id);
      const full=issue?.code==='full'&&held.some(stop=>Planner.touches(node,Planner.nodes.get(stop.id)));
      tile.setAttribute('class',marking?'markable':enabled?'possible':mine?'owned':full?'at-limit':'');
      tile.setAttribute('tabindex',marking||owner||enabled||mine||full?'0':'-1');
      const action=marking?tr(owner===marking?'unmarkTile':'markTile',marking):
        mine?(dropped?issue.title+' · ':'')+tr('editTile'):enabled?tr('addTile'):full?issue.title+' · '+tr('swaps'):issue.title;
      tile.setAttribute('aria-label',label(node)+' · '+(owner&&marking?tr('heldBy',owner)+' · ':'')+action);
      if(!marking&&enabled)highlights+=`<path d="${footprint(node)}" fill="#fff" opacity=".34" stroke="${tones[s.team]}" stroke-width="3" stroke-dasharray="5 4"/>`;
    });
    forecasts.forEach(({stops},t)=>{
      const color=fills[t],ink=inks[t],outline=t===0?tones[t]:'#fff9e9';
      for (const n of stops) {
        if(!n.releasedAt)highlights+=`<path d="${footprint(n)}" stroke="${tones[t]}" stroke-width="2" fill="${soft[t]}"/>`;
        if(n.parent<0)continue;
        const [x,y]=pt(stops[n.parent]),[u,v]=pt(n);
        const len=Math.hypot(x-u,y-v), rot=Math.atan2(v-y,u-x)*180/Math.PI;
        paths+=`<g transform="translate(${x} ${y}) rotate(${rot})">
          <path d="M0 0H${len}" stroke="${n.releasedAt||stops[n.parent].releasedAt?'#fff7df':outline}" stroke-width="11"/>
          <path d="M0 0H${len}" ${n.releasedAt||stops[n.parent].releasedAt?'stroke="#777b75" stroke-dasharray="5 4"':'stroke="'+color+'"'} stroke-width="7"/>
          <path d="M-3 -4 2 0 -3 4" fill="none" stroke="${n.releasedAt||stops[n.parent].releasedAt?'#fff':ink}" stroke-width="2.3" transform="translate(${len/2} 0)"/></g>`;
      }
      stops.forEach((n,i)=>{
        const [x,y]=pt(n);
        const stamp=n.k==='C'?'<rect x="-16" y="-16" width="32" height="32" rx="6"/>':'<circle r="16"/>';
        const cross=n.releasedAt?'<g transform="translate(14 -12)"><circle r="9" fill="#fff9e9" stroke="#646861"/><path d="M-4 -4 4 4M4 -4-4 4" stroke="#515752" stroke-width="3"/></g>':'';
        paths+=`<g transform="translate(${x} ${y})"><g fill="${n.releasedAt?'#686e68':color}" stroke="${n.releasedAt?'#fff9e9':outline}" stroke-width="2.5">${stamp}</g><text y="5.3" fill="${n.releasedAt?'#fff':ink}" font-size="16">${i+1}</text>${cross}</g>`;
      });
      if(stops.length) {
        const [x,y]=pt(stops[0]);
        const top=y===20,bottom=y===980;
        // On the side edges put the badge away from the first diagonal,
        // leaving the next stronghold and the edge numbers visible.
        const dx=top||bottom?(x<60?25:x>940?-25:0):x<500?-4:4;
        // At A13 the lower label would be on C0N's B14 approach.
        const dy=top?-35:bottom?35:stops[0].ref==='A13'&&t===1?-40:(stops[1]?.y??stops[0].y)>stops[0].y?-40:40;
        const half=top||bottom?34:22;
        paths+=`<g transform="translate(${x+dx} ${y+dy})"><rect x="${-half}" y="-14" width="${half*2}" height="28" fill="${color}" rx="6" stroke="${outline}" stroke-width="2"/><text y="5.5" fill="${ink}" font-size="${top||bottom?19:16}">${Planner.teams[t]}</text></g>`;
      }
    });
    // Mark the footprint, then place the tag above the art. Preserve the
    // numbered route underneath a conflict so it remains visible in exports.
    s.territories.forEach(({tag,sites},i)=>{
      const {fill:color,ink,tone}=territoryPalette(tag,i);
      for(const id of sites){
        const n=Planner.nodes.get(id),[x,y]=pt(n),overlap=planned.has(id);
        const width=[...tag].length>4?42:36;
        highlights+=`<path d="${footprint(n)}" fill="${color}" fill-opacity="${color===tone?'.38':'.65'}" stroke="${tone}" stroke-width="3"/>`;
        paths+=`<g data-territory="${tag}" transform="translate(${x} ${y+(overlap?(y>960?-21:21):0)})">
          <rect x="${-width/2}" y="-10" width="${width}" height="20" rx="4" fill="${color}" stroke="${color!==tone?tone:overlap?'#ffc259':'#fff9e9'}" stroke-width="2"/>
          <text y="4.5" font-size="13" fill="${ink}" textLength="${width-6}" lengthAdjust="spacingAndGlyphs">${tag}</text></g>`;
      }
    });
    document.getElementById('fills').innerHTML=highlights;
    document.getElementById('tracks').innerHTML=paths;
  }
  return {initialize,paint,label,coordinates,pt,tiles,tones,fills,inks,territoryPalette};
})();
