(() => {
  const definitions = [
    {id:'Gza', key:'gza', name:'ქუჩები და გზები', icon:'↗', tint:'#eaf1fc', color:'#5e7db9', stroke:'#6a86bd', kind:'line'},
    {id:'Mdinare', key:'mdinare', name:'მდინარეები', icon:'≈', tint:'#e7f5fb', color:'#2386ac', stroke:'#2f98be', kind:'line'},
    {id:'Skolebi', key:'skolebi', name:'სკოლები', icon:'⌂', tint:'#fff3df', color:'#d88b28', marker:'school', kind:'point'},
    {id:'Eklesia', key:'eklesia', name:'ეკლესია', icon:'✦', tint:'#f5ecfb', color:'#8c62a8', marker:'church', kind:'point'},
    {id:'Saavadmyofo', key:'saavadmyofo', name:'საავადმყოფო', icon:'+', tint:'#ffeded', color:'#cb6264', marker:'hospital', kind:'point'},
    {id:'Sadguri', key:'sadguri', name:'სადგური', icon:'↔', tint:'#edf0f9', color:'#697aac', marker:'station', kind:'point'},
    {id:'Bankebi', key:'bankebi', name:'ბანკები', icon:'₾', tint:'#e8f5ee', color:'#348368', marker:'bank', kind:'point'},
    {id:'stadioni', key:'stadioni', name:'სტადიონები', icon:'◎', tint:'#ebf5e9', color:'#60944a', kind:'polygon'}
  ];
  const layerData = window.GIS_LAYERS || {};
  const startBounds = L.latLngBounds([[42.0807,42.5056],[42.0946,42.5191]]);
  const map = L.map('map', {zoomControl:true, scrollWheelZoom:true, preferCanvas:true}).fitBounds(startBounds,{padding:[22,22]});
  const basemaps = {
    'ღია რუკა': L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',{maxZoom:20,subdomains:'abcd',attribution:'© OpenStreetMap contributors · © CARTO'}),
    'OpenStreetMap': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}),
    'მუქი რუკა': L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{maxZoom:20,subdomains:'abcd',attribution:'© OpenStreetMap contributors · © CARTO'})
  };
  let activeBasemap = 'ღია რუკა';
  basemaps[activeBasemap].addTo(map);
  const groups = new Map();
  const allFeatures = [];
  const layerList = document.getElementById('layerList');
  const iconSvg = {
    school:'<path d="M3 10 12 4l9 6M5 9v10h14V9M9 19v-6h6v6"/>',
    church:'<path d="M12 3v6m-3-3h6M5 11l7-5 7 5v9H5v-9Zm4 9v-5h6v5"/>',
    hospital:'<path d="M12 5v14M5 12h14"/>',
    station:'<path d="M5 19h14M7 17V6h10v11M9 9h6M10 13h4"/>',
    bank:'<path d="m3 9 9-5 9 5M5 10v7m4-7v7m6-7v7m4-7v7M3 19h18"/>'
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const trim = s => String(s ?? '').trim();
  function getName(p, d){
    return trim(p['სახელწოდება'] || p['ქუჩა'] || p['სახელი'] || p['ობიექტი'] || (d.id==='stadioni'?'სტადიონი':'ობიექტი'));
  }
  function details(p,d){
    const lines=[];
    if(p['ქუჩა']) lines.push(['ქუჩის დასახელება',p['ქუჩა']]);
    if(p['კატეგორია']) lines.push(['კატეგორია',p['კატეგორია']]);
    const length=Number(p['length']); if(Number.isFinite(length)&&length>0) lines.push(['სიგრძე',`${Math.round(length)} მ`]);
    const area=Number(p['area']); if(Number.isFinite(area)&&area>0) lines.push(['ფართობი',`${Math.round(area).toLocaleString('ka-GE')} მ²`]);
    const category=trim(p['ობიექტი'] || p['ობიექტი ']);
    let desc=category;
    if(d.id==='Gza') desc=trim(p['კატეგორია'] || 'ქუჩის მონაკვეთი');
    if(d.id==='Mdinare') desc=trim(p['ობიექტი'] || 'მდინარე');
    if(d.id==='stadioni') desc='სპორტული ობიექტის ტერიტორია';
    return {desc,lines};
  }
  function popupHtml(feature,d){
    const p=feature.properties||{}, info=details(p,d), name=getName(p,d);
    return `<div class="map-popup"><span class="popup-type">${esc(d.name)}</span><h3>${esc(name)}</h3><p>${esc(info.desc || 'რუკის მონაცემთა ბაზიდან')}</p>${info.lines.length?`<div class="popup-data">${info.lines.map(([k,v])=>`<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join('')}</div>`:''}</div>`;
  }
  function markerIcon(d){
    const content=iconSvg[d.marker] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${iconSvg[d.marker]}</svg>` : esc(d.icon);
    return L.divIcon({className:'',html:`<span class="layer-marker" style="background:${d.color}">${content}</span>`,iconSize:[31,31],iconAnchor:[15,15],popupAnchor:[0,-14]});
  }
  definitions.forEach(d=>{
    const fc=layerData[d.key] || {features:[]};
    let style={};
    if(d.kind==='line') style=feature=>{
      const cat=String((feature.properties||{})['კატეგორია']||'');
      const primary=cat.includes('მთავარი');
      return {color:d.stroke,weight:d.id==='Mdinare'?3.3:(primary?3:2),opacity:.9,dashArray:d.id==='Mdinare'?'':undefined,lineCap:'round',lineJoin:'round'};
    };
    if(d.kind==='polygon') style={color:d.color,weight:2,fillColor:d.color,fillOpacity:.24};
    const group=L.geoJSON(fc,{
      style,
      pointToLayer:(f,latlng)=>L.marker(latlng,{icon:markerIcon(d)}),
      onEachFeature:(feature,layer)=>{
        layer.bindPopup(popupHtml(feature,d),{maxWidth:260});
        allFeatures.push({feature,layer,definition:d,search:`${getName(feature.properties||{},d)} ${Object.values(feature.properties||{}).filter(x=>typeof x==='string').join(' ')}`.toLocaleLowerCase('ka-GE')});
      }
    });
    groups.set(d.id,group);
    group.addTo(map);
    const label=document.createElement('label');
    label.className='layer-item';
    label.innerHTML=`<input type="checkbox" checked aria-label="${esc(d.name)}"><span class="layer-check"></span><span class="layer-icon" style="color:${d.color};background:${d.tint}">${esc(d.icon)}</span><span class="layer-name">${esc(d.name)}</span><span class="layer-count">${fc.features.length}</span>`;
    const checkbox=label.querySelector('input');
    checkbox.addEventListener('change',()=>checkbox.checked?group.addTo(map):map.removeLayer(group));
    layerList.appendChild(label);
  });
  document.getElementById('featureCount').textContent=allFeatures.length;
  const zoomLabel=document.getElementById('zoomLevel');
  const updateZoom=()=>zoomLabel.textContent=`1:${Math.round(591657550.5*Math.cos(map.getCenter().lat*Math.PI/180)/Math.pow(2,map.getZoom()))}`;
  map.on('zoomend',updateZoom); updateZoom();
  document.getElementById('homeButton').addEventListener('click',()=>map.fitBounds(startBounds,{padding:[22,22],animate:true}));
  const hint=document.getElementById('searchHint');
  const search=document.getElementById('featureSearch');
  let searchTimer;
  search.addEventListener('input',()=>{
    clearTimeout(searchTimer);
    searchTimer=setTimeout(()=>{
      const term=search.value.trim().toLocaleLowerCase('ka-GE');
      if(!term){hint.textContent='';return;}
      const match=allFeatures.find(item=>item.search.includes(term));
      if(!match){hint.textContent='ობიექტი ვერ მოიძებნა';return;}
      const group=groups.get(match.definition.id);
      if(!map.hasLayer(group)){
        const input=[...layerList.querySelectorAll('.layer-item')].find(el=>el.querySelector('.layer-name').textContent===match.definition.name)?.querySelector('input');
        if(input){input.checked=true;group.addTo(map);}
      }
      const bounds=match.layer.getBounds?.();
      if(bounds?.isValid()) map.fitBounds(bounds,{maxZoom:17,padding:[65,65]});
      else map.flyTo(match.layer.getLatLng(),17,{duration:.45});
      match.layer.openPopup();
      hint.textContent=match.definition.name;
    },180);
  });
  let basemapMenu;
  document.getElementById('basemapButton').addEventListener('click',()=>{
    if(basemapMenu){basemapMenu.remove();basemapMenu=null;return;}
    basemapMenu=document.createElement('div');basemapMenu.className='basemap-pop';
    basemapMenu.innerHTML=`<strong>აირჩიე რუკის ფონი</strong>${Object.keys(basemaps).map(name=>`<button type="button" class="basemap-choice ${name===activeBasemap?'active':''}">${esc(name)}</button>`).join('')}`;
    document.querySelector('.map-stage').appendChild(basemapMenu);
    basemapMenu.querySelectorAll('.basemap-choice').forEach(btn=>btn.addEventListener('click',()=>{
      map.removeLayer(basemaps[activeBasemap]); activeBasemap=btn.textContent; basemaps[activeBasemap].addTo(map); basemapMenu?.remove(); basemapMenu=null;
    }));
  });
  document.getElementById('toggleAll').addEventListener('click',e=>{
    const boxes=[...layerList.querySelectorAll('input')];
    const show=boxes.some(box=>!box.checked);
    boxes.forEach((box,i)=>{box.checked=show;show?groups.get(definitions[i].id).addTo(map):map.removeLayer(groups.get(definitions[i].id));});
    e.currentTarget.textContent=show?'ყველას დამალვა':'ყველას ჩვენება';
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){basemapMenu?.remove();basemapMenu=null;search.blur();}});
  setTimeout(()=>map.invalidateSize(),100);
})();
