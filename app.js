(() => {
  'use strict';
  // Para transferir o backend para outra conta, atualize esta URL e publique o site.
  const FIXED_API_URL = 'https://script.google.com/macros/s/AKfycbyFqZVh88U6mjSC7uhhZvUbz6kbyfNv9hjhGD9xxbK-yQ_74gq0y-O_Nypd2r5hu1Jp/exec';
  const MAINTENANCE_API_KEY = 'assisMaintenanceApiUrl';
  const savedMaintenanceApiUrl = localStorage.getItem(MAINTENANCE_API_KEY) || '';
  let API_URL = savedMaintenanceApiUrl || FIXED_API_URL;
  localStorage.setItem('AssisServiçoDigitaisApiUrl', API_URL);
  const PHOTO = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&q=82`;
  const initialDishes = [
    {id:'pizza-marguerita',name:'Pizza Marguerita',category:'Pizzas clássicas',price:42,description:'Clássica combinação de molho artesanal, queijo derretido e manjericão fresco.',ingredients:'Massa de fermentação lenta, molho de tomate, muçarela, tomate e manjericão. Tamanho grande, 8 fatias.',image:PHOTO('photo-1579751626657-72bc17010498')},
    {id:'pizza-calabresa',name:'Pizza de Calabresa',category:'Pizzas clássicas',price:46,description:'Calabresa acebolada e muçarela sobre massa leve e crocante.',ingredients:'Molho de tomate, muçarela, calabresa fatiada, cebola e orégano. Tamanho grande, 8 fatias.',image:PHOTO('photo-1571407970349-bc81e7e96d47')},
    {id:'pizza-frango-catupiry',name:'Frango com Catupiry',category:'Pizzas especiais',price:52,description:'Frango temperado e requeijão cremoso em uma das favoritas da casa.',ingredients:'Molho de tomate, muçarela, frango desfiado, requeijão cremoso e orégano. Tamanho grande, 8 fatias.',image:PHOTO('photo-1593560708920-61dd98c46a4e')},
    {id:'pizza-sabor-nordeste',name:'Sabor do Nordeste',category:'Pizzas especiais',price:58,description:'Receita especial da casa com sabores marcantes e ingredientes selecionados.',ingredients:'Carne de sol desfiada, queijo coalho, cebola roxa, toque de manteiga de garrafa e orégano. Tamanho grande, 8 fatias.',image:PHOTO('photo-1513104890138-7c749659a591')},
    {id:'pizza-quatro-queijos',name:'Quatro Queijos',category:'Pizzas especiais',price:54,description:'Mistura cremosa de queijos sobre molho artesanal e massa dourada.',ingredients:'Muçarela, provolone, parmesão, requeijão cremoso e orégano. Tamanho grande, 8 fatias.',image:PHOTO('photo-1574071318508-1cdbab80d002')},
    {id:'pizza-portuguesa',name:'Pizza Portuguesa',category:'Pizzas clássicas',price:49,description:'Combinação farta, saborosa e perfeita para compartilhar.',ingredients:'Molho de tomate, muçarela, presunto, ovo, cebola, azeitona e orégano. Tamanho grande, 8 fatias.',image:PHOTO('photo-1579751626657-72bc17010498')},
    {id:'pizza-chocolate',name:'Pizza de Chocolate',category:'Pizzas doces',price:44,description:'Final doce para dividir: chocolate cremoso servido quentinho.',ingredients:'Massa assada, chocolate ao leite e granulado. Tamanho grande, 8 fatias.',image:PHOTO('photo-1579751626657-72bc17010498')},
    {id:'refrigerante',name:'Refrigerante 2 litros',category:'Bebidas',price:12,description:'Bebida gelada para acompanhar sua pizza favorita.',ingredients:'Garrafa de 2 litros. Consulte os sabores disponíveis no atendimento.',image:PHOTO('photo-1544145945-f90425340c7e')},
  ];
  const $ = (selector) => document.querySelector(selector);
  function replaceRangeWithButtons(input){
    if(input.dataset.stepperReady)return;
    input.dataset.stepperReady='true';
    const step=Number(input.step)||1;
    const row=document.createElement('div');
    row.className='range-stepper';
    const minus=document.createElement('button');
    minus.type='button';minus.textContent='−';minus.setAttribute('aria-label','Diminuir valor');
    const value=document.createElement('output');
    value.className='range-stepper-value';
    const plus=document.createElement('button');
    plus.type='button';plus.textContent='+';plus.setAttribute('aria-label','Aumentar valor');
    row.append(minus,value,plus);
    input.insertAdjacentElement('beforebegin',row);
    input.classList.add('range-stepper-input');
    const update=()=>{value.value=input.value;value.textContent=`${input.value}${input.id==='heroZoom'||input.id==='visualBackgroundOpacity'||input.id==='heroTransparency'?'%':input.id==='heroBorderWidth'?' px':''}`;};
    const adjust=direction=>{const min=Number(input.min)||0,max=Number(input.max)||100;input.value=String(Math.max(min,Math.min(max,Number(input.value||min)+step*direction)));input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));update();};
    minus.addEventListener('click',()=>adjust(-1));plus.addEventListener('click',()=>adjust(1));
    input.addEventListener('input',update);input.addEventListener('change',update);update();
  }
  document.querySelectorAll('input[type="range"]').forEach(replaceRangeWithButtons);
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType!==1)return;if(node.matches?.('input[type="range"]'))replaceRangeWithButtons(node);node.querySelectorAll?.('input[type="range"]').forEach(replaceRangeWithButtons);}))).observe(document.body,{childList:true,subtree:true});
  let selectedDishPhotos=[];
  let removedDishPhotoIndexes=new Set();
  $('#chooseGallery').addEventListener('click',()=>$('#dishGalleryInput').click());
  $('#takePhoto').addEventListener('click',()=>$('#dishCameraInput').click());
  const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); } catch (error) { console.error('Falha ao ler dados salvos:', error); return fallback; } };
  let dishes = read('saborNordesteDishes', initialDishes);
  let catalogDbPromise;
  function openCatalogDB(){
    if(!catalogDbPromise){
      catalogDbPromise=new Promise((resolve,reject)=>{
        if(!window.indexedDB){reject(new Error('IndexedDB indisponível'));return;}
        const request=indexedDB.open('saborNordesteCatalog',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('catalog');
        request.onerror=()=>reject(request.error);
        request.onsuccess=()=>{
          const db=request.result;
          db.onversionchange=()=>{db.close();catalogDbPromise=null;};
          resolve(db);
        };
      }).catch(error=>{catalogDbPromise=null;throw error;});
    }
    return catalogDbPromise;
  }
  async function readCatalog(){
    const db=await openCatalogDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('catalog','readonly'),request=tx.objectStore('catalog').get('dishes');
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=tx.onabort=()=>reject(tx.error||request.error);
    });
  }
  async function writeCatalog(items){
    const db=await openCatalogDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('catalog','readwrite');
      tx.objectStore('catalog').put(items,'dishes');
      tx.oncomplete=()=>resolve();
      tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Falha ao gravar catálogo'));
    });
  }
  async function initializeCatalog(){
    try{
      const stored=await readCatalog();
      const hadSavedCatalog=Array.isArray(stored)||localStorage.getItem('saborNordesteDishes')!==null;
      if(Array.isArray(stored))dishes=stored;
      else if(localStorage.getItem('saborNordesteDishes')!==null)await writeCatalog(dishes);
      if(Array.isArray(stored)||localStorage.getItem('saborNordesteDishes')!==null){
        localStorage.removeItem('saborNordesteDishes');
      }
      if(ensureDishCodes()){
        await writeCatalog(dishes);
        if(hadSavedCatalog)await save();
      }
    }catch(error){console.error('Não foi possível abrir o catálogo local:',error);}
  }
  // A chave nova elimina categorias antigas predefinidas sem apagar as criadas daqui em diante.
  let customCategories = read('saborNordesteCategoriesV2', []);
  const fixedCategories = ['Serviços', 'Afiliado', 'Produtos', 'Especial do dia'];
  let categorySchedules = read('saborNordesteCategorySchedules', {});
  // Migra o nome anterior para a categoria fixa atual, preservando os itens cadastrados.
  customCategories = customCategories.filter(name => String(name).trim().toLocaleLowerCase('pt-BR') !== 'produto');
  dishes.forEach(dish => {
    if (String(dish.category || '').trim().toLocaleLowerCase('pt-BR') === 'produto') dish.category = 'Produtos';
  });
  fixedCategories.forEach(name => {
    if (!customCategories.some(item => String(item).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR') === name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR'))) customCategories.push(name);
  });
  localStorage.setItem('saborNordesteCategoriesV2', JSON.stringify(customCategories));
  const defaultOrderMessage='Olá! Gostaria de solicitar estes produtos/serviços';
  const defaultBusiness={name:'Sua empresa',tagline:'Conheça nossos produtos e serviços.',shareText:'Confira a vitrine de Assis Serviços Digitais',orderMessage:defaultOrderMessage,address:'',whatsapp:'',openTime:'',closeTime:'',deliveryFee:null,specialHours:[],resetAt:Number(localStorage.getItem('saborNordesteResetAt'))||0};
  let heroOverlayDraft='';
  let heroOverlayRemoved=false;
  let business = {...defaultBusiness,...read('saborNordesteBusiness', {})};
  function normalizeOrderMessage(value){return String(value||defaultOrderMessage).replace(/\s*\((?:\{modalidade\}|Retirar na loja|Retirar no local|Receber no endereço)\)\s*:?\s*$/i,'').trim()||defaultOrderMessage;}
  function renderSocialLinks(){
    const container=$('#socialLinks');
    if(!container)return;
    const platforms=[['instagram','Instagram','◎'],['facebook','Facebook','f'],['youtube','YouTube','▶']];
    const iconFor={instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="social-icon-dot" cx="17.5" cy="6.7" r="1"/></svg>',facebook:'<svg class="social-facebook-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.7 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2v2.3H8v3.1h2.6v8z"/></svg>',youtube:'<svg viewBox="0 0 24 24" aria-hidden="true"><path class="social-youtube-shape" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>'};
    const links=platforms.map(([key,label])=>{
      const raw=String(business.socialLinks?.[key]||'').trim();
      if(!raw)return '';
      const value=raw.replace(/^@/,'').trim();
      const profileUrl=/^https?:\/\//i.test(value)?value:/^(www\.)?(instagram\.com|facebook\.com|youtube\.com|youtu\.be)\//i.test(value)?`https://${value}`:`https://${key==='youtube'?'www.youtube.com':key==='facebook'?'www.facebook.com':'www.instagram.com'}/${value}`;
      try{const url=new URL(profileUrl);if(!['http:','https:'].includes(url.protocol))return '';return `<a class="social-link social-${key}" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${label}" title="${label}">${iconFor[key]}</a>`;}catch{return '';}
    }).join('');
    container.innerHTML=links;
    container.hidden=!links;
  }
  // Keep the saved WhatsApp cover from the catalog settings when one exists.
  const defaultOgImage = new URL('capa-compartilhamento.jpg', location.href).href;
  const legacyOgControls=document.createElement('div');legacyOgControls.className='og-settings';legacyOgControls.innerHTML='<h3>Capa do link compartilhado</h3><p>A capa é o arquivo <strong>capa-compartilhamento.jpg</strong> na raiz do projeto. Para trocar, substitua esse JPEG e publique o projeto. O WhatsApp usa a imagem publicada no link.</p><div class="og-preview"><img id="ogImagePreview" alt="Imagem da prévia de divulgação"><span id="ogPreviewEmpty" hidden>Imagem indisponível</span><b id="ogTitlePreview"></b></div><details><summary>Trocar o ícone do site</summary><p>Substitua <strong>icon.ico</strong> na raiz do projeto e publique o site.</p></details>';$('#identityForm').append(legacyOgControls);
  function applyOgPreview() {
    const normalized = defaultOgImage;
    const imageMeta = document.querySelector('meta[property="og:image"]');
    const secureMeta = document.querySelector('meta[property="og:image:secure_url"]');
    const titleMeta = document.querySelector('meta[property="og:title"]');
    const descriptionMeta = document.querySelector('meta[property="og:description"]');
    const title = business.ogTitle || business.name || 'Assis Serviços Digitais';
    const description = business.tagline || 'Serviços digitais. Faça seu pedido online!';
    if (imageMeta) imageMeta.content = normalized;
    if (secureMeta) secureMeta.content = normalized;
    if (titleMeta) titleMeta.content = title;
    if (descriptionMeta) descriptionMeta.content = description;
    const preview = $('#ogImagePreview');
    const empty = $('#ogPreviewEmpty');
    const titlePreview = $('#ogTitlePreview');
    if (preview && empty && titlePreview) {
      preview.hidden = !normalized;
      preview.src = normalized;
      empty.hidden = Boolean(normalized);
      titlePreview.textContent = title;
    }
  }
  applyOgPreview();
  let ownerPassword = localStorage.getItem('saborNordesteOwnerPassword') || '1410';
  let category = 'Todos';
  let searchTerm = '';
  let cart = [];
  let selectedDishId = null;
  let heroTransparencyPreview = null;
  let toastTimer;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let speechRecognition = null;
  let pendingInstallPrompt = null;
  let installAppName = String(business.installAppName || read('assisInstallAppName', 'Minha vitrine')).trim() || 'Minha vitrine';
  
  function applyInstallAppName() {
    const title = installAppName;
    $('#installHelpDialog h2').textContent = `Instale ${title}`;
    document.querySelector('meta[name="apple-mobile-web-app-title"]').content = title.slice(0, 15);
    const manifestLink = document.querySelector('link[rel="manifest"]');
    const appUrl = new URL('./', location.href).href;
    const manifest = {id:appUrl,name:title,short_name:title.slice(0,12),description:`Acesse ${title} no seu celular.`,lang:'pt-BR',start_url:appUrl,scope:appUrl,display:'standalone',background_color:'#fff8ed',theme_color:'#a83220',icons:[{src:new URL('icon.ico', appUrl).href,sizes:'16x16 32x32 48x48',type:'image/x-icon',purpose:'any maskable'}]};
    manifestLink.href = `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`;
  }
  applyInstallAppName();
  const installHelpDialog = $('#installHelpDialog');
  const isInstalledApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const installAppSide=$('#installAppSide');
  installAppSide.hidden=isInstalledApp;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pendingInstallPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    pendingInstallPrompt = null;
    installAppSide.hidden = true;
    toast('Aplicativo instalado com sucesso!');
  });
  async function openInstallAction(){
    if (pendingInstallPrompt) {
      const prompt=pendingInstallPrompt;
      pendingInstallPrompt=null;
      prompt.prompt();
      await prompt.userChoice;
      return;
    }
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    $('#installHelpText').textContent = isIOS
      ? 'No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.'
      : 'Abra o menu do navegador e escolha “Instalar aplicativo” ou “Adicionar à tela inicial”.';
    installHelpDialog.showModal();
  }
  installAppSide.addEventListener('click',openInstallAction);
  $('#installHelpClose').addEventListener('click', () => installHelpDialog.close());
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      const hadController=Boolean(navigator.serviceWorker.controller);
      let updateReloadPending=false;
      const reloadWhenIdle=()=>{
        if(!updateReloadPending||document.querySelector('dialog[open]'))return;
        updateReloadPending=false;location.reload();
      };
      navigator.serviceWorker.addEventListener('controllerchange',()=>{
        if(!hadController)return;
        updateReloadPending=true;reloadWhenIdle();
      });
      document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',reloadWhenIdle));
      navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' }).then(registration => {
        const checkForUpdates = () => registration.update().catch(error => console.error('Falha ao buscar atualização:', error));
        checkForUpdates();
        window.addEventListener('focus', checkForUpdates);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdates(); });
      }).catch(error => console.error('Falha ao preparar o aplicativo para instalação:', error));
    });
  }
  const money = value => Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const dishNameCollator=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
  const compareDishNames=(a,b)=>dishNameCollator.compare(String(a.name||'').trim(),String(b.name||'').trim());
  const normalizeCategory = value => String(value || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
  const isSpecialCategory = value => normalizeCategory(value) === 'especial do dia';
  const isServiceCategory = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').includes('servic');
  const fallbackPhoto = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540"><rect width="800" height="540" fill="#fff4df"/><rect x="210" y="100" width="380" height="280" rx="22" fill="#a83220"/><circle cx="400" cy="240" r="95" fill="#e7a83e"/><path d="M310 240h180M400 150v180" stroke="#fff4df" stroke-width="12"/><text x="400" y="465" text-anchor="middle" fill="#722518" font-family="sans-serif" font-size="25" font-weight="700">SABOR DO NORDESTE</text></svg>');
  document.addEventListener('error', event => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.src !== fallbackPhoto) {
      image.src = fallbackPhoto;
      image.classList.add('photo-fallback');
    }
  }, true);
  let dishRevision=0,dishSyncQueue=Promise.resolve(true),lastCatalogSyncError="",catalogSyncBusy=0;
  let catalogPending=localStorage.getItem('saborNordesteCatalogPending')==='1';
  // Evita enviar ao sistema do cliente uma sincronização que ficou pendente no aparelho.
  if(savedMaintenanceApiUrl){catalogPending=false;localStorage.removeItem('saborNordesteCatalogPending');}
  function markCatalogPending(value){
    catalogPending=value;
    try{if(value)localStorage.setItem('saborNordesteCatalogPending','1');else localStorage.removeItem('saborNordesteCatalogPending');}
    catch(error){console.error('Não foi possível registrar a sincronização pendente:',error);}
  }
  async function syncCatalogToDrive(snapshot,revision){
    const check=await fetch(API_URL,{cache:'no-store'});
    if(!check.ok)throw new Error('Apps Script indisponível');
    const capability=await check.json();
    if(capability.imageStorage!=='drive-v1')throw new Error('Publique a nova versão do Apps Script para ativar o Drive');
    if(capability.driveAccounts!=='v1')throw new Error('Publique o script.txt atualizado para ativar as contas Google Drive');
    const operation=Date.now()+'_'+Math.random().toString(36).slice(2);
    await fetch(API_URL,{
      method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({action:'saveDishes',revision:operation,dishes:snapshot,resetAt:Number(localStorage.getItem('saborNordesteResetAt'))||0})
    });
    let status;
    for(let attempt=0;attempt<120;attempt++){
      const response=await fetch(catalogEndpoint('catalogStatus',{revision:operation}),{cache:'no-store'});
      if(!response.ok)throw new Error('Falha ao consultar a sincronização');
      status=await response.json();
      if(status.status==='ok')break;
      if(status.status==='error'||status.status==='invalid')throw new Error(status.message||'Falha ao gravar no Drive');
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    if(status?.status!=='ok')throw new Error('A sincronização demorou demais');
    if(revision===dishRevision){
      const response=await fetch(API_URL,{cache:'no-store'});
      const data=await response.json();
      if(!response.ok||!Array.isArray(data.dishes))throw new Error('Não foi possível confirmar o catálogo');
      if(revision===dishRevision){
        await writeCatalog(data.dishes);
        if(revision===dishRevision){
          dishes=data.dishes;markCatalogPending(false);render();
          if($('#adminDialog').open)renderAdmin();
        }
      }
    }
    return true;
  }
  async function uploadDeliveryImageToDrive(image){
    const check=await fetch(API_URL,{cache:'no-store'});
    if(!check.ok)throw new Error('Apps Script indisponível.');
    const capability=await check.json();
    if(capability.imageStorage!=='drive-v1'||capability.driveAccounts!=='v1')throw new Error('Publique a versão atualizada do script.txt para salvar imagens no Drive.');
    const operation=Date.now()+'_'+Math.random().toString(36).slice(2);
    await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'saveDeliveryImage',revision:operation,image})});
    for(let attempt=0;attempt<60;attempt++){
      const response=await fetch(catalogEndpoint('catalogStatus',{revision:operation}),{cache:'no-store'});
      if(!response.ok)throw new Error('Falha ao confirmar o envio da imagem ao Drive.');
      const status=await response.json();
      if(status.status==='ok'&&typeof status.image==='string'&&status.image.startsWith('drive:'))return status.image;
      if(status.status==='error'||status.status==='invalid')throw new Error(status.message||'Falha ao salvar a imagem no Google Drive.');
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    throw new Error('O Google Drive não confirmou o salvamento da imagem.');
  }
  function queueCatalogSync(snapshot,revision){
    catalogSyncBusy++;
    const task=dishSyncQueue.then(()=>{lastCatalogSyncError='';return syncCatalogToDrive(snapshot,revision);});
    dishSyncQueue=task.catch(error=>{
      lastCatalogSyncError=error.message||'Falha de conexao';
      console.error('Falha ao sincronizar fotos com o Drive:',error);
      toast('Catálogo salvo neste aparelho. Sincronização pendente: '+error.message);
      return false;
    }).finally(()=>{catalogSyncBusy--;});
    return dishSyncQueue;
  }
  function retryPendingCatalog(){
    if(!localStorage.getItem(MAINTENANCE_API_KEY)&&catalogPending&&!catalogSyncBusy&&navigator.onLine!==false){
      queueCatalogSync(structuredClone(dishes),dishRevision);
    }
  }
  async function migrateLegacyCatalogPhotos(){
    if(catalogPending){retryPendingCatalog();return;}
    if(catalogSyncBusy||!dishes.some(dish=>dishImages(dish).some(image=>typeof image==='string'&&image.startsWith('data:image/'))))return;
    try{await save();}catch(error){console.error('Falha ao migrar fotos antigas:',error);}
  }
  window.addEventListener('online',retryPendingCatalog);
  const pendingSheetWritesKey='saborNordestePendingSheetWritesV1';
  function readPendingSheetWrites(){try{const value=JSON.parse(localStorage.getItem(pendingSheetWritesKey)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch(error){return{};}}
  function pendingSheetWriteKey(action,endpoint=API_URL){return `${endpoint}|${action}`;}
  function hasPendingSheetWrite(action,endpoint=API_URL){return Boolean(readPendingSheetWrites()[pendingSheetWriteKey(action,endpoint)]);}
  function markSheetWritePending(action,endpoint,revision){const pending=readPendingSheetWrites();pending[pendingSheetWriteKey(action,endpoint)]={action,endpoint,revision};try{localStorage.setItem(pendingSheetWritesKey,JSON.stringify(pending));}catch(error){console.error('Não foi possível registrar a sincronização pendente:',error);}}
  function clearSheetWritePending(action,endpoint,revision){const pending=readPendingSheetWrites(),key=pendingSheetWriteKey(action,endpoint);if(pending[key]?.revision!==revision)return;delete pending[key];try{if(Object.keys(pending).length)localStorage.setItem(pendingSheetWritesKey,JSON.stringify(pending));else localStorage.removeItem(pendingSheetWritesKey);}catch(error){console.error('Não foi possível limpar a sincronização pendente:',error);}}
  let pendingSheetRetryBusy=false;
  async function retryPendingSheetWrites(){if(pendingSheetRetryBusy||navigator.onLine===false||!API_URL)return;const writes=Object.values(readPendingSheetWrites()).filter(item=>item?.endpoint===API_URL);if(!writes.length)return;pendingSheetRetryBusy=true;try{for(const item of writes){if(item.action==='saveBusiness')await syncToSheet({action:'saveBusiness',business});else if(item.action==='saveOwnerInformation'){let information={};try{information=JSON.parse(localStorage.getItem('assisOwnerInformation')||'{}');}catch(error){}await syncToSheet({action:'saveOwnerInformation',information:{notes:information.notes||'',email:information.email||'',github:information.github||'',scriptUrl:information.scriptUrl||''}});}}}finally{pendingSheetRetryBusy=false;}}
  window.addEventListener('online',()=>{void retryPendingSheetWrites();});
  async function syncToSheet(payload) {
    if (!API_URL) return false;
    const endpoint=API_URL;
    try {
      const resetAt=Number(localStorage.getItem('saborNordesteResetAt'))||Number(business.resetAt)||0;
      const revision='business_'+Date.now()+'_'+Math.random().toString(36).slice(2);
      if(payload.business)payload={...payload,revision,business:{...payload.business,resetAt,categories:[...customCategories],categorySchedules:structuredClone(categorySchedules),visualSettings:{...visualSettings}}};
      else payload={...payload,revision};
      markSheetWritePending(payload.action,endpoint,revision);
      await fetch(endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
      const statusUrl=new URL(endpoint);statusUrl.searchParams.set('action','catalogStatus');statusUrl.searchParams.set('revision',revision);
      for(let attempt=0;attempt<40;attempt++){
        const response=await fetch(statusUrl.href,{cache:'no-store'});
        if(!response.ok)throw new Error('Não foi possível confirmar a gravação na planilha.');
        const status=await response.json();
        if(status.status==='ok'){clearSheetWritePending(payload.action,endpoint,revision);return true;}
        if(status.status==='error'||status.status==='invalid')throw new Error(status.message||'Falha ao gravar na planilha.');
        await new Promise(resolve=>setTimeout(resolve,500));
      }
      throw new Error('A planilha não confirmou a gravação a tempo.');
    } catch (error) {
      console.error('Erro ao enviar dados para a planilha:', error);
      toast('Salvo neste aparelho; a sincronização com a planilha será tentada novamente.');
      return false;
    }
  }
  async function loadFromSheet() {
    if (!API_URL) return;
    const startingDishRevision=dishRevision;
    try {
      const response = await fetch(API_URL, { method: 'GET', cache: 'no-store' });
      if (!response.ok) throw new Error(`Resposta HTTP ${response.status}`);
      const data = await response.json();
      let changed = false;
      const remoteResetAt=Number(data.business?.resetAt)||0;
      const localResetAt=Number(localStorage.getItem('saborNordesteResetAt'))||0;
      if(remoteResetAt>localResetAt){
        ['saborNordesteDishes','saborNordesteBusiness','saborNordesteCategoriesV2','saborNordesteCategorySchedules','saborNordesteCatalogPending','saborNordestePendingSheetWritesV1','saborNordesteOwnerPassword','assisVisualSettings','assisInstallAppName','assisHideInstallPrompt','assisTheme'].forEach(key=>localStorage.removeItem(key));
        try{indexedDB.deleteDatabase('saborNordesteCatalog');indexedDB.deleteDatabase('saborNordesteDrivePhotos');}catch(error){}
        localStorage.setItem('saborNordesteResetAt',String(remoteResetAt));
        location.reload();return;
      }
      if (data.initialized === false && !catalogPending) { dishes = []; await writeCatalog(dishes); changed = true; }
      else if (!catalogPending && dishRevision===startingDishRevision && Array.isArray(data.dishes)) { dishes = data.dishes; const assignedCodes=ensureDishCodes(); await writeCatalog(dishes); if(assignedCodes){dishRevision++;markCatalogPending(true);queueCatalogSync(structuredClone(dishes),dishRevision);} changed = true; }
      if (catalogPending && !remoteResetAt && data.imageStorage==='drive-v1') queueCatalogSync(structuredClone(dishes),dishRevision);
      if (!hasPendingSheetWrite('saveBusiness') && data.initialized !== false && data.business && typeof data.business === 'object' && !Array.isArray(data.business)) { const {resetAt,...remoteBusiness}=data.business; business = { ...business, ...remoteBusiness, resetAt:resetAt||0 }; if(Array.isArray(business.categories)){customCategories=business.categories;localStorage.setItem('saborNordesteCategoriesV2',JSON.stringify(customCategories));} if(business.categorySchedules&&typeof business.categorySchedules==='object'){categorySchedules=business.categorySchedules;localStorage.setItem('saborNordesteCategorySchedules',JSON.stringify(categorySchedules));}  if(resetAt&&!business.heroImage&&!business.visualSettings?.backgroundImage){visualSettings={...visualSettings,backgroundImage:""};localStorage.setItem("assisVisualSettings",JSON.stringify(visualSettings));} localStorage.setItem('saborNordesteBusiness', JSON.stringify(business)); if (business.visualSettings && typeof business.visualSettings === 'object') { visualSettings = { ...visualSettings, ...business.visualSettings }; localStorage.setItem('assisVisualSettings', JSON.stringify(visualSettings)); } if (typeof business.installAppName === 'string' && business.installAppName.trim()) { installAppName = business.installAppName.trim(); localStorage.setItem('assisInstallAppName', JSON.stringify(installAppName)); applyInstallAppName(); } changed = true; }
      if (changed) { customCategories.forEach(name=>{if(![...$('#dishCategory').options].some(option=>option.value===name))$('#dishCategory').add(new Option(name,name));}); renderCategoryManager(); updateCategoryScheduleFields(); render(); renderSocialLinks(); applyVisualSettings(); applyFooterSloganSetting(); applyOgPreview(); }
    } catch (error) { console.error('Erro ao carregar dados da planilha:', error); }
  }
  const save = async () => {
    const snapshot=structuredClone(dishes);
    const revision=++dishRevision;
    await writeCatalog(snapshot);
    markCatalogPending(true);
    queueCatalogSync(snapshot,revision);
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  renderSocialLinks();
  function toast(message){
    const element=$('#toast');
    element.textContent=message;
    element.classList.add('show');
    const panel=$('#adminDialog');
    const savedMessages=['Configurações salvas!','Horário salvo!','Aparência salva!','Produto adicionado à vitrine!','Produto atualizado!','Período de Especial do dia salvo.','Senha alterada com sucesso!'];
    if(panel?.open && savedMessages.includes(message))panel.close();
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>element.classList.remove('show'),2300);
  }
  let detailImages=[];let detailImageIndex=0;let detailSlideTimer=0;let featuredSlideTimer=0;let featuredSlideIndex=0;let featuredSlideSignature='';let dishSlideTimer=0;
  function dishImages(dish){return [...new Set([...(Array.isArray(dish.images)?dish.images:[]),dish.image].filter(Boolean))].slice(0,5);}
  const driveImageCache=new Map(),driveImagePending=new Set(),driveImageFailures=new Map(),driveImageQueue=[];
  const drivePhotoPlaceholder='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#e8e4d9"/><path d="M35 55l17-19 11 12 9-10 14 17z" fill="#c6c0b3"/><circle cx="72" cy="27" r="6" fill="#c6c0b3"/></svg>');
  let drivePhotoDb;
  function openDrivePhotoDb(){
    if(!drivePhotoDb)drivePhotoDb=new Promise(resolve=>{
      try{
        if(!window.indexedDB){resolve(null);return;}
        const request=indexedDB.open('saborNordesteDrivePhotos',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('photos');
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>resolve(null);
        request.onblocked=()=>resolve(null);
      }catch(error){resolve(null);}
    });
    return drivePhotoDb;
  }
  async function readDrivePhoto(id){
    try{
      const db=await openDrivePhotoDb();
      if(!db)return null;
      return await new Promise(resolve=>{
        const request=db.transaction('photos','readonly').objectStore('photos').get(id);
        request.onsuccess=()=>resolve(request.result||null);
        request.onerror=()=>resolve(null);
      });
    }catch(error){return null;}
  }
  async function writeDrivePhoto(id,data){
    try{
      const db=await openDrivePhotoDb();
      if(!db)return;
      const tx=db.transaction('photos','readwrite');
      tx.objectStore('photos').put(data,id);
      tx.onerror=()=>{};
    }catch(error){/* O navegador pode não permitir armazenamento local. */}
  }
  let activeDriveImages=0;
  function catalogEndpoint(action,params={}){
    const url=new URL(API_URL);
    url.searchParams.set('action',action);
    Object.entries(params).forEach(([key,value])=>url.searchParams.set(key,value));
    return url.href;
  }
  function pumpDriveImages(){
    while(activeDriveImages<5&&driveImageQueue.length){
      const id=driveImageQueue.shift();
      activeDriveImages++;
      readDrivePhoto(id).then(async cached=>{
          if(cached?.startsWith('data:image/'))return cached;
          const response=await fetch(catalogEndpoint('catalogImage',{fileId:id}),{cache:'no-store'});
          if(!response.ok)throw new Error('Falha ao carregar foto');
          const result=await response.json();
          if(!result.data?.startsWith('data:image/'))throw new Error('Foto indisponível');
          void writeDrivePhoto(id,result.data);
          return result.data;
        }).then(data=>{
          driveImageCache.set(id,data);
          document.querySelectorAll('img[data-drive-id]').forEach(image=>{if(image.dataset.driveId===id)image.src=data;});
        })
        .catch(error=>{console.error('Falha ao carregar foto do Drive:',error);driveImageFailures.set(id,Date.now());})
        .finally(()=>{activeDriveImages--;driveImagePending.delete(id);pumpDriveImages();});
    }
  }
  function driveImageId(ref){
    const match=typeof ref==='string'&&ref.match(/^drive:([A-Za-z0-9_-]+(?::[A-Za-z0-9_-]+)?)$/);
    if(match)return match[1];
    try{const url=new URL(ref);if(url.hostname==='drive.google.com'&&url.pathname==='/thumbnail')return url.searchParams.get('id');}catch(error){}
    return null;
  }
  function dishImageSource(ref,load=true){
    const id=driveImageId(ref);
    if(!id)return ref||fallbackPhoto;
    if(driveImageCache.has(id))return driveImageCache.get(id);
    if(load&&!driveImagePending.has(id)&&(!driveImageFailures.has(id)||Date.now()-driveImageFailures.get(id)>30000)){
      driveImagePending.add(id);driveImageQueue.push(id);pumpDriveImages();
    }
    return drivePhotoPlaceholder;
  }
  function prioritizeDishImage(ref){
    const id=driveImageId(ref);
    if(!id||driveImageCache.has(id))return;
    if(driveImagePending.has(id)){
      const queued=driveImageQueue.indexOf(id);
      if(queued>0){driveImageQueue.splice(queued,1);driveImageQueue.unshift(id);}
      return;
    }
    if(driveImageFailures.has(id)&&Date.now()-driveImageFailures.get(id)<=30000)return;
    driveImagePending.add(id);
    driveImageQueue.unshift(id);
    pumpDriveImages();
  }
  function dishImageAttributes(ref){
    const id=driveImageId(ref);
    return 'src="'+esc(dishImageSource(ref,false))+'"'+(id?' data-drive-id="'+id+'"':'');
  }
  const drivePhotoObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const image=entry.target;
      drivePhotoObserver.unobserve(image);
      if(image.dataset.driveId)image.src=dishImageSource('drive:'+image.dataset.driveId);
    });
  },{rootMargin:'350px'}):null;
  function watchDrivePhotos(node){
    if(node.nodeType!==1)return;
    const images=[...(node.matches('img[data-drive-id]')?[node]:[]),...node.querySelectorAll('img[data-drive-id]')];
    images.forEach(image=>{
      if(drivePhotoObserver)drivePhotoObserver.observe(image);
      else image.src=dishImageSource('drive:'+image.dataset.driveId);
    });
  }
  function stopWatchingDrivePhotos(node){
    if(node.nodeType!==1||!drivePhotoObserver)return;
    if(node.matches('img[data-drive-id]'))drivePhotoObserver.unobserve(node);
    node.querySelectorAll('img[data-drive-id]').forEach(image=>drivePhotoObserver.unobserve(image));
  }
  const drivePhotoMutations=new MutationObserver(records=>{
    records.forEach(record=>{
      record.removedNodes.forEach(stopWatchingDrivePhotos);
      record.addedNodes.forEach(watchDrivePhotos);
    });
  });
  drivePhotoMutations.observe(document.body,{childList:true,subtree:true});
  function setDishImage(image,ref){
    const id=driveImageId(ref);
    if(id)image.dataset.driveId=id;else delete image.dataset.driveId;
    if(id)image.fetchPriority='high';
    image.src=dishImageSource(ref);
  }
  function render(){
    applyMonthlyTheme();
    const hero=$('.hero');
    document.title=business.name?`${business.name} | Vitrine Digital`:'Vitrine Digital';
    hero.classList.toggle('has-custom-image',Boolean(business.heroImage));
    updateHeroPhoto(business.heroImage,Number(business.heroPositionX??50),Number(business.heroPosition??50),Number(business.heroZoom??100));
    hero.style.backgroundImage=business.heroImage?'none':business.resetAt?'none':'';
    $('#businessName').innerHTML=esc(business.name).replace(/\s+/, '<br><em>')+'</em>';
    $('.brand p').textContent=business.tagline;
    const address=$('#businessAddress');
    address.textContent=business.address||'';
    address.hidden=!business.address||visualSettings.footerAddressEnabled===false;
    let footerPhone=$('#businessPhone');
    if(!footerPhone){footerPhone=document.createElement('p');footerPhone.id='businessPhone';$('#businessAddress').after(footerPhone);}
    const phoneDigits=String(business.whatsapp||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
    const formattedPhone=phoneDigits.length===11?`(${phoneDigits.slice(0,2)}) ${phoneDigits.slice(2,7)}-${phoneDigits.slice(7)}`:phoneDigits.length===10?`(${phoneDigits.slice(0,2)}) ${phoneDigits.slice(2,6)}-${phoneDigits.slice(6)}`:'';
    footerPhone.textContent=formattedPhone;
    footerPhone.hidden=!formattedPhone||visualSettings.footerPhoneEnabled===false;
    renderIdentityImages(address,footerPhone,formattedPhone);
    const mapLink=$('#footerMapLink');
    const lat=business.mapLatitude, lng=business.mapLongitude;
    const hasCoords=lat!==undefined&&lat!==null&&lat!==''&&lng!==undefined&&lng!==null&&lng!==''&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lng))&&Math.abs(Number(lat))<=90&&Math.abs(Number(lng))<=180;
    let mapUrl=business.mapUseCoordinates===true&&hasCoords?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lng):'';
    if(!mapUrl)mapUrl=business.address?.trim()?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(business.address.trim()):'';
    if(!mapUrl){try{const url=new URL(business.mapsUrl||'');if(['https:','http:'].includes(url.protocol))mapUrl=url.href;}catch{}}
    if(!mapUrl&&hasCoords)mapUrl='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lng);
    mapLink.hidden=true;
    mapLink.href=mapUrl||'https://www.google.com/maps';
    const mapImage=business.mapImage||'mapa.png';
    if(mapImage.startsWith('drive:'))setDishImage($('#footerMapImage'),mapImage);else $('#footerMapImage').src=mapImage;
    const deliveryImage=$('#deliveryImage');
    if(deliveryImage){const deliverySource=business.deliveryImage||'entrega.png';if(deliverySource.startsWith('drive:'))setDishImage(deliveryImage,deliverySource);else deliveryImage.src=deliverySource;deliveryImage.hidden=business.deliveryImageEnabled!==true;}
    renderBusinessHours();
    const now=Date.now();
    // Mostra categorias com itens cadastrados. O Especial do dia precisa
    // ter pelo menos um item disponível no período programado.
    const visibleCategories=customCategories.filter(name=>dishes.some(dish=>
      !dish.hidden&&normalizeCategory(dish.category)===normalizeCategory(name)&&
      (!isSpecialCategory(name)||isDishAvailable(dish,now))
    ));
    const categories=['Todos',...new Set(visibleCategories)];
    if(!categories.includes(category)) category='Todos';
    $('#categories').innerHTML=categories.map(item=>`<button class="category-chip ${item===category?'active':''}" data-category="${esc(item)}">${esc(item)}</button>`).join('');
    const query=searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
    const filtered=dishes.filter(dish=>!dish.hidden&&isDishAvailable(dish,now)&&visibleCategories.some(name=>normalizeCategory(name)===normalizeCategory(dish.category))&&(category==='Todos'||normalizeCategory(dish.category)===normalizeCategory(category))&&(!query||[dish.name,dish.category,dish.description,dish.ingredients,dish.code].some(value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').includes(query)))).sort((a,b)=>Number(isSpecialCategory(b.category))-Number(isSpecialCategory(a.category))||compareDishNames(a,b));
    const bannerItems=dishes.filter(dish=>!dish.hidden&&dish.featured&&isDishAvailable(dish,now)).sort(compareDishNames);
    const bannerRow=$('#specialFeatureRow');
    bannerRow.hidden=!bannerItems.length;
    const banner=$('#specialFeature');
    const bannerSlides=bannerItems.flatMap(dish=>dishImages(dish).map(image=>({dish,image})));
    const bannerSignature=bannerSlides.map(({dish,image})=>`${dish.id}|${image}|${dish.name}|${dish.price}`).join('::');
    if(bannerSignature!==featuredSlideSignature){clearInterval(featuredSlideTimer);featuredSlideSignature=bannerSignature;featuredSlideIndex=0;if(bannerSlides.length>1)featuredSlideTimer=setInterval(()=>{featuredSlideIndex=(featuredSlideIndex+1)%bannerSlides.length;renderFeaturedBanner();},10000);}
    function renderFeaturedBanner(){
      const slide=bannerSlides[featuredSlideIndex%bannerSlides.length];
      if(!slide)return;
      const {dish:bannerDish,image}=slide;
      const slideKey=JSON.stringify([bannerDish.id,bannerDish.name,bannerDish.price,image]);
      if(banner.dataset.slideKey===slideKey)return;
      banner.dataset.slideKey=slideKey;
      banner.innerHTML=`<span class="special-feature-copy"><strong>${esc(bannerDish.name)}</strong><b>${money(bannerDish.price)}</b></span><img class="special-feature-photo" ${dishImageAttributes(image)} alt="Foto de ${esc(bannerDish.name)}">`;
      banner.dataset.food=bannerDish.id;
      banner.setAttribute('aria-label',`Ver produto em destaque: ${bannerDish.name}`);
    }
    if(bannerItems.length)renderFeaturedBanner();
    clearInterval(dishSlideTimer);
    $('#foodGrid').innerHTML=filtered.length?filtered.map(dish=>{
      return `<article class="food-card ${dish.outOfStock?'out-of-stock':''}" tabindex="0" role="button" data-food="${esc(dish.id)}" aria-label="${dish.outOfStock?'Em falta. ':''}Ver ${esc(dish.name)}">
        <div class="food-photo-wrap"><img class="food-photo" ${dishImageAttributes(dish.image)} alt="${esc(dish.name)}" loading="lazy"><strong class="food-price food-price-float">${money(dish.price)}</strong></div>
        <div class="food-info"><span class="food-category">${esc(dish.category)}</span><h3 class="food-name">${esc(dish.name)}</h3>
        ${dish.outOfStock?'<span class="stock-badge">Em falta</span>':''}
        <div class="food-bottom"><span class="food-more" aria-hidden="true">+</span></div></div>
      </article>`;
    }).join(''):`<div class="empty-state"><b>${query?'Nenhum resultado encontrado':'Novidades em breve'}</b>${query?'Tente buscar outro produto ou serviço.':'Ainda não há itens nesta categoria.'}</div>`;
    if($('#adminDialog').open&&$('#panel-affiliates')?.closest('.dish-admin-view')?.hidden===false)renderAffiliateAdmin();
    dishSlideTimer=setInterval(()=>{for(const dish of filtered){const images=dishImages(dish);if(images.length<2)continue;const card=document.querySelector(`#foodGrid [data-food="${CSS.escape(dish.id)}"]`);const photo=card?.querySelector('.food-photo');if(!photo)continue;const next=(Number(card.dataset.slideIndex||0)+1)%images.length;card.dataset.slideIndex=String(next);setDishImage(photo,images[next]);}},3500);
  }
  function dishCreatedAt(dish){
    const saved=Number(dish.createdAt);
    if(Number.isFinite(saved)&&saved>0)return saved;
    const idTime=String(dish.id||'').match(/^dish-(\d{10,})/);
    return idTime?Number(idTime[1]):0;
  }
  function updateHeroPhoto(source=business.heroImage,x=Number(business.heroPositionX??50),y=Number(business.heroPosition??50),zoom=Number(business.heroZoom??100)){
    const hero=$('.hero'),photo=$('#heroPhoto');
    const hasImage=Boolean(source);
    hero.classList.toggle('has-custom-image',hasImage);
    photo.hidden=!hasImage;
    if(hasImage&&photo.getAttribute('src')!==source)photo.src=source;
    photo.style.objectPosition=`${x}% ${y}%`;
    photo.style.transform=`scale(${Math.max(100,Math.min(200,zoom))/100})`;
    photo.style.objectFit=business.heroFit==='fill'?'fill':'cover';
    const transparency=Math.min(100,Math.max(0,Number(heroTransparencyPreview??business.heroTransparency)||0));
    photo.style.opacity=String((100-transparency)/100);
    const background=$('#heroBackgroundPhoto');
    const backgroundSource=business.heroBackgroundImage||'';
    background.hidden=!backgroundSource;
    if(backgroundSource&&background.getAttribute('src')!==backgroundSource)background.src=backgroundSource;
    background.style.opacity=String((100-Math.min(100,Math.max(0,Number(business.heroBackgroundOpacity)||0)))/100);
  }
  function scheduleTime(value,isEnd=false){
    if(value instanceof Date)return value.getTime();
    if(typeof value==='number')return value;
    const text=String(value??'').trim();
    if(!text)return NaN;
    // datetime-local values have no timezone and must be interpreted in the
    // visitor's local time. Accept persisted ISO values and legacy date formats too.
    const localMatch=text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if(localMatch){
      const [,year,month,day,hour,minute,second='0']=localMatch;
      const date=new Date(Number(year),Number(month)-1,Number(day),Number(hour),Number(minute),Number(second),isEnd?999:0);
      if(date.getFullYear()!==Number(year)||date.getMonth()!==Number(month)-1||date.getDate()!==Number(day))return NaN;
      return date.getTime();
    }
    const parsed=Date.parse(text);
    return Number.isFinite(parsed)?parsed:NaN;
  }
  function isScheduleActive(schedule,now=Date.now()){
    if(!schedule?.start||!schedule?.end)return false;
    const start=scheduleTime(schedule.start),end=scheduleTime(schedule.end,true);
    return Number.isFinite(start)&&Number.isFinite(end)&&now>=start&&now<=end;
  }
  function isDishAvailable(dish,now=Date.now()){
    if(!isSpecialCategory(dish.category))return true;
    const ownSchedule=dish.specialSchedule;
    const hasOwnSchedule=ownSchedule&&ownSchedule.start&&ownSchedule.end;
    const schedule=hasOwnSchedule?ownSchedule:categorySchedules['Especial do dia'];
    return schedule?.start&&schedule?.end?isScheduleActive(schedule,now):true;
  }

  const weekDays=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  const weekOrder=[1,2,3,4,5,6,0];
  function businessDateKey(day){return [day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');}
  function hoursForDay(day){
    const special=(business.specialHours||[]).find(item=>item.date===businessDateKey(day));
    if(special)return {...special,special:true};
    return business.weeklyHours?.[day.getDay()] ?? {openTime:business.openTime,closeTime:business.closeTime,closed:false};
  }
  function hoursInterval(day){
    const hours=hoursForDay(day);
    if(hours.closed||!hours.openTime||!hours.closeTime)return null;
    const [oh,om]=hours.openTime.split(':').map(Number),[ch,cm]=hours.closeTime.split(':').map(Number);
    if(![oh,om,ch,cm].every(Number.isFinite))return null;
    const start=new Date(day),end=new Date(day);
    start.setHours(oh,om,0,0);end.setHours(ch,cm,0,0);
    if(end<=start)end.setDate(end.getDate()+1);
    return {start,end};
  }
  function isBusinessOpen(now=new Date()){
    const yesterday=new Date(now);yesterday.setDate(yesterday.getDate()-1);
    return [now,yesterday].some(day=>{const interval=hoursInterval(day);return interval&&now>=interval.start&&now<interval.end;});
  }
  function nextBusinessOpening(now){
    for(let offset=0;offset<=8;offset++){
      const day=new Date(now);day.setDate(day.getDate()+offset);
      const interval=hoursInterval(day);
      if(interval&&interval.start>now)return interval.start;
    }
    return null;
  }
  function renderWeeklyHours(){
    document.querySelectorAll('#weeklyHours [data-day]').forEach(row=>{
      const hours=business.weeklyHours?.[row.dataset.day] ?? {openTime:business.openTime,closeTime:business.closeTime};
      const closed=row.querySelector('[data-closed]');
      closed.checked=Boolean(hours.closed);
      const opening=row.querySelector('[data-open]'),closing=row.querySelector('[data-close-time]');
      opening.value=hours.openTime||'';closing.value=hours.closeTime||'';
      [opening,closing].forEach(input=>{input.disabled=closed.checked;input.required=!closed.checked;});
    });
  }
  $('#weeklyHours').addEventListener('change',event=>{
    if(!event.target.matches('[data-closed]'))return;
    event.target.closest('[data-day]').querySelectorAll('input[type="time"]').forEach(input=>{input.disabled=event.target.checked;input.required=!event.target.checked;});
  });
  const hoursForm=$('#hoursForm');
  const timePickerDialog=document.createElement('dialog');
  timePickerDialog.className='dialog time-picker-dialog';
  timePickerDialog.setAttribute('aria-labelledby','timePickerTitle');
  timePickerDialog.innerHTML='<div class="dialog-body"><h2 id="timePickerTitle">Definir horário</h2><div class="time-picker-fields"><label>Hora<select id="timePickerHour" aria-label="Hora"></select></label><label>Minuto<select id="timePickerMinute" aria-label="Minuto"></select></label></div><div class="time-picker-actions"><button type="button" class="time-picker-cancel">Cancelar</button><button type="button" class="primary-button time-picker-confirm">Definir</button></div></div>';
  document.body.append(timePickerDialog);
  const timePickerHour=timePickerDialog.querySelector('#timePickerHour');
  const timePickerMinute=timePickerDialog.querySelector('#timePickerMinute');
  const twoDigits=value=>String(value).padStart(2,'0');
  for(let hour=0;hour<24;hour++)timePickerHour.add(new Option(twoDigits(hour),twoDigits(hour)));
  for(let minute=0;minute<60;minute++)timePickerMinute.add(new Option(twoDigits(minute),twoDigits(minute)));
  let activeTimeInput=null;
  function openTimePicker(input){
    if(!input||input.disabled)return;
    activeTimeInput=input;
    const [hour='09',minute='00']=String(input.value||'09:00').split(':');
    timePickerHour.value=hour;timePickerMinute.value=minute;
    timePickerDialog.showModal();
  }
  hoursForm.addEventListener('click',event=>{
    const input=event.target.closest('#weeklyHours input[type="time"],.special-hours input[type="time"]');
    if(!input)return;
    event.preventDefault();
    openTimePicker(input);
  });
  hoursForm.addEventListener('keydown',event=>{
    if(!event.target.matches('#weeklyHours input[type="time"],.special-hours input[type="time"]'))return;
    if(event.key!=='Enter'&&event.key!==' ')return;
    event.preventDefault();openTimePicker(event.target);
  });
  timePickerDialog.querySelector('.time-picker-cancel').addEventListener('click',()=>timePickerDialog.close());
  timePickerDialog.querySelector('.time-picker-confirm').addEventListener('click',()=>{
    if(!activeTimeInput)return;
    activeTimeInput.value=`${timePickerHour.value}:${timePickerMinute.value}`;
    activeTimeInput.dispatchEvent(new Event('input',{bubbles:true}));
    activeTimeInput.dispatchEvent(new Event('change',{bubbles:true}));
    timePickerDialog.close();
  });
  timePickerDialog.addEventListener('close',()=>{activeTimeInput=null;});
  const hoursTabs=document.createElement('div');
  hoursTabs.className='hours-admin-tabs';
  hoursTabs.setAttribute('role','tablist');
  hoursTabs.innerHTML='<button type="button" role="tab" aria-selected="true" class="active" data-hours-view="weekly">Horário semanal</button><button type="button" role="tab" aria-selected="false" data-hours-view="special">Datas especiais</button>';
  const weeklyHoursView=document.createElement('section');
  weeklyHoursView.className='hours-admin-view';
  const specialHoursView=document.createElement('section');
  specialHoursView.className='hours-admin-view';
  const weeklyHeading=hoursForm.querySelector('h3');
  const weeklyIntro=weeklyHeading.nextElementSibling;
  const weeklyTable=$('#weeklyHours');
  const weeklyNote=weeklyTable.nextElementSibling;
  const specialHoursSection=hoursForm.querySelector('.special-hours');
  const saveHoursButton=hoursForm.querySelector('.primary-button');
  weeklyHoursView.append(weeklyHeading,weeklyIntro,weeklyTable,weeklyNote,saveHoursButton);
  specialHoursView.append(specialHoursSection);
  hoursForm.replaceChildren(hoursTabs,weeklyHoursView,specialHoursView);
  specialHoursView.hidden=true;
  hoursTabs.querySelectorAll('[data-hours-view]').forEach(button=>button.addEventListener('click',()=>{
    const showSpecial=button.dataset.hoursView==='special';
    weeklyHoursView.hidden=showSpecial;
    specialHoursView.hidden=!showSpecial;
    hoursTabs.querySelectorAll('[data-hours-view]').forEach(tab=>{
      const active=tab===button;
      tab.classList.toggle('active',active);
      tab.setAttribute('aria-selected',String(active));
    });
    if(showSpecial)renderSpecialHours();
  }));
  function renderBusinessHours(){const badge=$('#openBadge');const now=new Date();const dateKey=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;const special=hoursForDay(now);const openTime=special.openTime;const closeTime=special.closeTime;const isOpen=isBusinessOpen(now);if(special?.closed){badge.innerHTML='<i></i> Fechado hoje';}else if(!openTime||!closeTime){badge.innerHTML=`<i></i> Horário não informado`;}else{badge.innerHTML=`<i></i> ${isOpen?'Aberto agora':'Fechado'} · ${openTime} às ${closeTime}${special.special?' · especial':''}`;}badge.classList.toggle('closed',!isOpen);const addButton=$('#addToCart');const selected=dishes.find(item=>item.id===selectedDishId);const usesDishSchedule=isSpecialCategory(selected?.category);const available=usesDishSchedule?isDishAvailable(selected):isOpen;addButton.disabled=!available;addButton.setAttribute('aria-disabled',String(!available));addButton.classList.toggle('closed-hours',!available);if(available){addButton.innerHTML='Enviar para o carrinho <span>＋</span>';addButton.removeAttribute('aria-label');}else{const next=usesDishSchedule?null:nextBusinessOpening(now);if(next){const seconds=Math.max(0,Math.floor((next-now)/1000));const hours=Math.floor(seconds/3600);const minutes=Math.floor((seconds%3600)/60);const remaining=seconds%60;const clock=`${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(remaining).padStart(2,'0')}`;addButton.innerHTML=`Enviar para o carrinho <span class="closed-countdown">◷ ${clock}</span>`;addButton.setAttribute('aria-label',`Enviar para o carrinho indisponível. Abre em ${clock}`);}else{addButton.innerHTML=`Enviar para o carrinho <span class="closed-countdown">◷ ${usesDishSchedule?'Fora do período':'Horário indisponível'}</span>`;addButton.setAttribute('aria-label',usesDishSchedule?'Enviar para o carrinho indisponível. Fora do período programado':'Enviar para o carrinho indisponível. Horário de abertura não informado');}}}
  function updateDetailGallery(){const image=$('#detailImage');setDishImage(image,detailImages[detailImageIndex]);$('#detailImageCount').textContent=`${detailImageIndex+1} / ${detailImages.length}`;$('#detailImageCount').hidden=detailImages.length<2;}
    const readDescriptionButton=$('#readDescription');
  let descriptionUtterance=null;
  function chooseDescriptionVoice(voices){
    const brazilian=voices.filter(voice=>/^pt-BR$/i.test(voice.lang));
    const portuguese=brazilian.length?brazilian:voices.filter(voice=>/^pt(?:-|$)/i.test(voice.lang));
    const natural=portuguese.find(voice=>/natural|enhanced|neural|online/i.test(voice.name));
    return natural||portuguese.find(voice=>/google|microsoft/i.test(voice.name))||portuguese.find(voice=>voice.default)||portuguese[0];
  }
  function finishDescriptionSpeech(utterance){
    if(descriptionUtterance!==utterance)return;
    descriptionUtterance=null;
    readDescriptionButton.innerHTML='<span aria-hidden="true">🔊</span>';
  }
  function stopDescriptionSpeech(){
    if('speechSynthesis' in window)window.speechSynthesis.cancel();
    descriptionUtterance=null;
    readDescriptionButton.innerHTML='<span aria-hidden="true">🔊</span>';
  }
  function startDescriptionSpeech(){
    if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return;
    if(descriptionUtterance){stopDescriptionSpeech();return;}
    const description=$('#detailDescription').textContent.trim();
    const specifications=$('#detailIngredients').textContent.trim();
    const text=[description,specifications].filter(Boolean).join('. ');
    if(!text)return;
    const utterance=new SpeechSynthesisUtterance(text);
    descriptionUtterance=utterance;
    utterance.lang='pt-BR';
    utterance.rate=0.9;
    utterance.pitch=1;
    utterance.onend=()=>finishDescriptionSpeech(utterance);
    utterance.onerror=()=>finishDescriptionSpeech(utterance);
    readDescriptionButton.innerHTML='<span aria-hidden="true">⏹</span>';
    const synthesis=window.speechSynthesis;
    synthesis.cancel();
    const voice=chooseDescriptionVoice(synthesis.getVoices());
    if(voice)utterance.voice=voice;
    // Falar dentro do clique mantém a autorização de áudio exigida por navegadores móveis.
    synthesis.speak(utterance);
  }
  readDescriptionButton.addEventListener('click',startDescriptionSpeech);
  $('#foodDialog').addEventListener('close',()=>{clearInterval(detailSlideTimer);detailSlideTimer=0;stopDescriptionSpeech();});
  function showDish(id){
    const dish=dishes.find(item=>item.id===id);
    if(!dish)return;
    stopDescriptionSpeech();
    detailImages=dishImages(dish);
    detailImageIndex=0;
    clearInterval(detailSlideTimer);
    prioritizeDishImage(detailImages[0]);
    $('#detailImage').alt=dish.name;
    updateDetailGallery();
    $('#detailCategory').textContent=dish.category.toUpperCase();
    $('#detailName').textContent=dish.name;

    $('#detailDescription').textContent=dish.description||'';
    readDescriptionButton.hidden=Boolean(visualSettings.hideReadDescription)||!(dish.description?.trim()||dish.ingredients?.trim());
    $('#detailIngredients').textContent=dish.ingredients;
    $('#productPreference').value='';
    $('#productPreferencePanel').hidden=true;
    $('#preferenceToggle').setAttribute('aria-expanded','false');
    $('#preferenceToggle').textContent=`＋ ${String(visualSettings.preferenceButtonLabel||'Personalizar este produto ou serviço').trim()||'Personalizar este produto ou serviço'}`;
    $('#detailPrice').textContent=money(dish.price);
    $('#foodDialog').querySelector('.stock-notice')?.remove();
    const addButton=$('#addToCart');
    const unavailable=Boolean(dish.outOfStock);
    const affiliate=isAffiliateCategory(dish.category);
    const service=isServiceCategory(dish.category);
    $('#preferenceToggle').hidden=isCategoryActionHidden(dish.category,'preference');
    const affiliateLink=String(dish.affiliateUrl||'').trim();
    addButton.hidden=unavailable||affiliate||service||isCategoryActionHidden(dish.category,'add');
    if(unavailable)$('#detailPrice').insertAdjacentHTML('afterend','<p class="stock-notice">Este produto está em falta no momento.</p>');
    const order=$('#whatsappOrder');
    order.classList.remove('primary-button','whatsapp-button');
    order.removeAttribute('target');
    order.removeAttribute('rel');
    if(affiliate){
      order.hidden=unavailable||!affiliateLink||isCategoryActionHidden(dish.category,'buy');
      if(!order.hidden){
        order.href=affiliateLink;
        order.target='_blank';
        order.rel='noopener noreferrer';
        order.className='primary-button whatsapp-button';
        order.textContent='Comprar agora';
      }else{
        order.removeAttribute('href');
        order.textContent='';
      }
      $('#foodDialog').showModal();
    if(detailImages.length>1)detailSlideTimer=setInterval(()=>{if(!$('#foodDialog').open)return;detailImageIndex=(detailImageIndex+1)%detailImages.length;updateDetailGallery();},3500);
      return;
    }
    const phone=String(business.whatsapp||'').replace(/\D/g,'');
    order.hidden=unavailable||phone.length<10||isCategoryActionHidden(dish.category,'whatsapp');
    if(!order.hidden){
      const number=phone.startsWith('55')?phone:`55${phone}`;
      const message=service
        ? `Olá! Tenho interesse no serviço ${dish.name} (Código: ${dish.code}). Pode me passar mais informações?`
        : `Olá! Tenho interesse em ${dish.name} (Código: ${dish.code}) — ${money(dish.price)}. Pode me passar mais informações?`;
      order.href=`https://wa.me/${number}?text=${encodeURIComponent(message)}`;
      order.className='primary-button whatsapp-button';
      order.textContent=service?'Perguntar sobre o serviço ↗':'Perguntar pelo WhatsApp ↗';
    }else{
      order.removeAttribute('href');
      order.textContent='';
    }
    renderBusinessHours();
    $('#foodDialog').showModal();
    if(detailImages.length>1)detailSlideTimer=setInterval(()=>{if(!$('#foodDialog').open)return;detailImageIndex=(detailImageIndex+1)%detailImages.length;updateDetailGallery();},3500);
  }
  $('#whatsappOrder').addEventListener('click',event=>{
    const order=event.currentTarget;
    if(order.hidden||!order.href)return;
    const selected=dishes.find(item=>item.id===selectedDishId);if(selected&&!isDishAvailable(selected)){event.preventDefault();event.stopImmediatePropagation();$('#foodDialog').close();render();toast('Este Especial do dia está fora do período programado.');return;}
    if(order.target!=='_blank'){
      const preference=$('#productPreference').value.trim();
      if(preference){const number=String(business.whatsapp||'').replace(/\D/g,'');const normalized=number.startsWith('55')?number:`55${number}`;const message=selected&&isServiceCategory(selected.category)?`Olá! Tenho interesse no serviço ${selected.name} (Código: ${selected.code}). Pode me passar mais informações?\nPreferência: ${preference}`:`Olá! Tenho interesse no item ${selected?.code} - ${selected?.name||'este produto'} — ${selected?money(selected.price):''}. Pode me passar mais informações?\nPreferência: ${preference}`;order.href=`https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;}
    }
    if(order.target==='_blank')return;
    event.preventDefault();
    window.location.assign(order.href);
  });
  $('#preferenceToggle').addEventListener('click',event=>{const button=event.currentTarget;const panel=$('#productPreferencePanel');const expanded=button.getAttribute('aria-expanded')==='true';const label=String(visualSettings.preferenceButtonLabel||'Personalizar este produto ou serviço').trim()||'Personalizar este produto ou serviço';panel.hidden=expanded;button.setAttribute('aria-expanded',String(!expanded));button.textContent=expanded?`＋ ${label}`:'− Fechar preferências';if(!expanded)$('#productPreference').focus();});
  const adminSearchBox=document.createElement('div');
  const dishPanel=$('#panel-dishes');
  const dishAdminTabs=document.createElement('div');
  dishAdminTabs.className='dish-admin-tabs';
  dishAdminTabs.innerHTML='<button type="button" class="active" data-dish-view="form">Cadastrar produto</button><button type="button" data-dish-view="products">Produtos cadastrados</button><button type="button" data-dish-view="affiliates">Afiliados</button>';
  const dishFormView=document.createElement('div');
  dishFormView.className='dish-admin-view';
  const dishProductsView=document.createElement('div');
  dishProductsView.className='dish-admin-view';
  dishProductsView.hidden=true;
  const dishAffiliatesView=document.createElement('div');
  dishAffiliatesView.className='dish-admin-view';
  dishAffiliatesView.hidden=true;
  const affiliatePanel=$('#panel-affiliates');
  affiliatePanel.hidden=false;
  dishAffiliatesView.append(affiliatePanel);
  dishFormView.append($('#dishForm'));
  dishProductsView.append($('#adminList'));
  dishPanel.replaceChildren(dishAdminTabs,dishFormView,dishProductsView,dishAffiliatesView);
  function setDishAdminView(view){
    const showProducts=view==='products';
    const showAffiliates=view==='affiliates';
    affiliatePanel.hidden=!showAffiliates;
    dishFormView.hidden=showProducts||showAffiliates;
    dishProductsView.hidden=!showProducts||showAffiliates;
    dishAffiliatesView.hidden=!showAffiliates;
    dishAdminTabs.querySelectorAll('[data-dish-view]').forEach(button=>{
      const active=button.dataset.dishView===view;
      button.classList.toggle('active',active);
      button.setAttribute('aria-selected',String(active));
    });
    if(showProducts){adminDialog.scrollTop=0;renderAdmin();}
    if(showAffiliates){
      adminDialog.scrollTop=0;$('#affiliateSearch').value='';renderAffiliateAdmin();
      void loadFromSheet().then(()=>renderAffiliateAdmin());
    }
    updateAdminBackToTop();
  }
  dishAdminTabs.setAttribute('role','tablist');
  dishAdminTabs.querySelectorAll('[data-dish-view]').forEach(button=>{button.setAttribute('role','tab');button.setAttribute('aria-selected',String(button.dataset.dishView==='form'));button.addEventListener('click',()=>setDishAdminView(button.dataset.dishView));});
  adminSearchBox.className='admin-search-box';
  adminSearchBox.innerHTML='<h3>Produtos cadastrados</h3><label for="adminDishSearch">Buscar produto</label><div class="admin-voice-field"><input id="adminDishSearch" type="search" placeholder="Nome, categoria ou código" autocomplete="off"><button id="adminVoiceSearch" class="admin-voice-button" type="button" aria-label="Buscar produto por voz" title="Buscar por voz"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"></path></svg></button></div><small id="adminSearchCount" aria-live="polite"></small><small id="adminVoiceStatus" aria-live="polite" hidden></small>';
  $('#adminList').before(adminSearchBox);
  const normalizeAdminSearch=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
  function productCodePrefix(category){
    const value=String(category||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
    if(value==='produtos'||value==='produto')return 'PRD';
    if(value==='servicos'||value==='servico')return 'SRV';
    if(value==='afiliado')return 'AFI';
    if(value==='especial do dia')return 'ESP';
    return 'CAT';
  }
  function generateDishCode(category,items=dishes){
    const prefix=productCodePrefix(category);
    const existingCodes=new Set(items.map(dish=>String(dish.code||'').trim().toLocaleUpperCase('pt-BR')).filter(Boolean));
    let number=items.reduce((max,dish)=>{const match=String(dish.code||'').match(new RegExp(`^${prefix}-(\\d+)$`,'i'));return match?Math.max(max,Number(match[1])):max;},0)+1;
    let code=`${prefix}-${String(number).padStart(4,'0')}`;
    while(existingCodes.has(code)){number++;code=`${prefix}-${String(number).padStart(4,'0')}`;}
    return code;
  }
  function ensureDishCodes(){
    let changed=false;
    const usedCodes=new Set();
    dishes=dishes.map(dish=>{
      const existingCode=String(dish.code||'').trim(),normalizedCode=existingCode.toLocaleUpperCase('pt-BR');
      if(existingCode&&!usedCodes.has(normalizedCode)){usedCodes.add(normalizedCode);return dish;}
      const baseCode=generateDishCode(dish.category,dishes.filter(item=>item!==dish));
      let uniqueCode=baseCode,sequence=2;
      while(usedCodes.has(uniqueCode.toLocaleUpperCase('pt-BR')))uniqueCode=`${baseCode}-${sequence++}`;
      usedCodes.add(uniqueCode.toLocaleUpperCase('pt-BR'));changed=true;return {...dish,code:uniqueCode};
    });
    return changed;
  }
  function renderAdmin(){
    const query=normalizeAdminSearch($('#adminDishSearch').value);
    const matches=dishes.filter(dish=>normalizeAdminSearch(`${dish.name} ${dish.category} ${dish.code||''}`).includes(query)).sort(compareDishNames);
    $('#adminSearchCount').textContent=`${matches.length} de ${dishes.length} produtos`;
    $('#adminList').innerHTML=matches.length?matches.map(dish=>`<div class="admin-row"><img class="admin-thumb" ${dishImageAttributes(dish.image)} alt=""><div class="admin-row-copy"><b>${esc(dish.name)}</b><small>${money(dish.price)} · ${esc(dish.category)}${dish.code?` · Código ${esc(dish.code)}`:''}${dish.outOfStock?' · Em falta':''}${dish.hidden?' · Oculto':''}</small></div><div class="admin-actions"><button data-stock="${esc(dish.id)}">${dish.outOfStock?'Marcar disponível':'Marcar em falta'}</button><button data-edit="${esc(dish.id)}">Editar</button><button class="delete" data-delete="${esc(dish.id)}">Excluir</button></div></div>`).join(''): `<div class="empty-state">${dishes.length?'Nenhum produto encontrado.':'Sua vitrine está vazia. Cadastre o primeiro produto acima.'}</div>`;
  }
  function renderAffiliateAdmin(){
    const affiliates=dishes.filter(isAffiliateDish).map(dish=>({...dish,affiliateUrl:affiliateUrlOf(dish)})).sort(compareDishNames);
    const query=normalizeAdminSearch($('#affiliateSearch').value);
    const matches=affiliates.filter(dish=>normalizeAdminSearch(`${dish.name} ${dish.affiliateUrl||''} ${dish.code||''}`).includes(query));
    $('#affiliateSearchCount').textContent=`${matches.length} de ${affiliates.length} afiliados`;
    $('#affiliateAdminList').innerHTML=matches.length?matches.map(dish=>`<div class="admin-row affiliate-admin-row"><img class="admin-thumb" ${dishImageAttributes(dish.image)} alt=""><div class="admin-row-copy"><b>${esc(dish.name)}</b><small>${money(dish.price)} · Código ${esc(dish.code||'')}${dish.hidden?' · Oculto':''}</small><a class="affiliate-link-preview" href="${esc(dish.affiliateUrl||'#')}" target="_blank" rel="noopener">${esc(dish.affiliateUrl||'Link não informado')}</a></div><div class="admin-actions"><button type="button" data-copy-affiliate="${esc(dish.id)}" ${dish.affiliateUrl?'':'disabled'}>Copiar link</button><button type="button" data-edit-affiliate="${esc(dish.id)}">Editar</button></div></div>`).join(''):`<div class="empty-state">${affiliates.length?'Nenhum afiliado encontrado.':'Nenhum afiliado cadastrado. Cadastre um produto e escolha a categoria Afiliado para ele aparecer aqui.'}</div>`;
  }
  $('#affiliateSearch').addEventListener('input',renderAffiliateAdmin);
  $('#affiliateAdminList').addEventListener('click',async event=>{
    const copy=event.target.closest('[data-copy-affiliate]'),edit=event.target.closest('[data-edit-affiliate]');
    if(copy){const dish=dishes.find(item=>item.id===copy.dataset.copyAffiliate);const link=affiliateUrlOf(dish);if(!link)return;try{await navigator.clipboard.writeText(link);toast('Link copiado!');}catch(error){const field=document.createElement('textarea');field.value=link;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();const copied=document.execCommand('copy');field.remove();toast(copied?'Link copiado!':'Não foi possível copiar o link.');}return;}
    if(edit)openDishEditor(edit.dataset.editAffiliate);
  });
  $('#adminDishSearch').addEventListener('input',renderAdmin);
  const adminVoiceButton=$('#adminVoiceSearch');
  const adminVoiceStatus=$('#adminVoiceStatus');
  if(SpeechRecognition){
    const adminRecognition=new SpeechRecognition();
    adminRecognition.lang='pt-BR';
    adminRecognition.interimResults=false;
    adminRecognition.maxAlternatives=1;
    adminRecognition.addEventListener('start',()=>{adminVoiceButton.classList.add('listening');adminVoiceButton.setAttribute('aria-label','Parar busca por voz');adminVoiceButton.title='Parar de ouvir';adminVoiceStatus.hidden=false;adminVoiceStatus.textContent='Estou ouvindo…';});
    adminRecognition.addEventListener('result',event=>{const transcript=event.results?.[0]?.[0]?.transcript?.trim().replace(/[.!?,;:…]+\s*$/u,'').trim();if(transcript){$('#adminDishSearch').value=transcript;renderAdmin();adminVoiceStatus.textContent=`Busca por voz: ${transcript}`;}});
    adminRecognition.addEventListener('error',event=>{const messages={'not-allowed':'Permita o acesso ao microfone para pesquisar por voz.','service-not-allowed':'A busca por voz não está disponível neste momento.','no-speech':'Não ouvi nada. Toque no microfone e tente novamente.','audio-capture':'Não encontrei um microfone disponível.'};adminVoiceStatus.hidden=false;adminVoiceStatus.textContent=messages[event.error]||'Não foi possível reconhecer a voz. Tente novamente.';});
    adminRecognition.addEventListener('end',()=>{adminVoiceButton.classList.remove('listening');adminVoiceButton.setAttribute('aria-label','Buscar produto por voz');adminVoiceButton.title='Buscar por voz';});
    adminVoiceButton.addEventListener('click',()=>{if(adminVoiceButton.classList.contains('listening'))adminRecognition.stop();else{try{adminRecognition.start();}catch(error){if(error.name!=='InvalidStateError')throw error;}}});
  }else{adminVoiceButton.addEventListener('click',()=>{adminVoiceStatus.hidden=false;adminVoiceStatus.textContent='A busca por voz não é compatível com este navegador. Você pode digitar sua busca.';});}
  function openAdmin(){renderAdmin();$('#adminDialog').showModal();void migrateLegacyCatalogPhotos();}
  const adminDialog = $('#adminDialog');
  const dishFormNode=$('#dishForm'),dishFormHome=document.createElement('div');dishFormHome.className='dish-form-home';dishFormNode.before(dishFormHome);
  const dishEditDialog=document.createElement('dialog');dishEditDialog.id='dishEditDialog';dishEditDialog.className='dialog dish-edit-dialog';dishEditDialog.innerHTML='<button type="button" class="close-button" data-close-dish-editor aria-label="Fechar">×</button><div class="dialog-body"><span class="eyebrow dark">PRODUTOS CADASTRADOS</span><h2>Editar produto ou serviço</h2><p id="dishEditLockHint" class="dish-edit-lock-hint">Os campos estão protegidos contra alterações acidentais.</p><button id="unlockDishEdit" class="list-unlock-button" type="button" aria-pressed="false">Desproteger alterações</button></div>';
  const dishEditBody=dishEditDialog.querySelector('.dialog-body');adminDialog.append(dishEditDialog);
  let dishEditorUnlocked=false;
  function setDishEditorUnlocked(enabled){dishEditorUnlocked=enabled;dishFormNode.inert=!enabled;$('#unlockDishEdit').textContent=enabled?'Bloquear alterações':'Desproteger alterações';$('#unlockDishEdit').setAttribute('aria-pressed',String(enabled));$('#dishEditLockHint').textContent=enabled?'Edição liberada para este item.':'Os campos estão protegidos contra alterações acidentais.';}
  function openDishEditor(id){dishEditBody.append(dishFormNode);editDish(id);setDishEditorUnlocked(false);dishEditDialog.showModal();}
  function restoreDishForm(){if(dishFormNode.parentElement!==dishFormHome.parentElement)dishFormHome.after(dishFormNode);}
  dishEditDialog.querySelector('[data-close-dish-editor]').addEventListener('click',()=>dishEditDialog.close());
  $('#unlockDishEdit').addEventListener('click',()=>{setDishEditorUnlocked(!dishEditorUnlocked);if(dishEditorUnlocked)setTimeout(()=>$('#dishName').focus(),0);});
  dishEditDialog.addEventListener('close',()=>{restoreDishForm();dishFormNode.inert=false;dishEditorUnlocked=false;if($('#dishId').value)resetDishForm();});
  const closeOwnerPanelAfterSave=()=>{if(adminDialog.open)adminDialog.close();};
  const adminBackToTop=document.createElement('button');
  adminBackToTop.type='button';
  adminBackToTop.className='admin-back-to-top';
  adminBackToTop.setAttribute('aria-label','Voltar ao topo dos produtos cadastrados');
  adminBackToTop.title='Voltar ao topo';
  adminBackToTop.innerHTML='<span aria-hidden="true">↑</span>';
  adminBackToTop.hidden=true;
  adminDialog.append(adminBackToTop);
  function updateAdminBackToTop(){adminBackToTop.hidden=!adminDialog.open||dishProductsView.hidden||adminDialog.scrollTop<180;}
  adminDialog.addEventListener('scroll',updateAdminBackToTop,{passive:true});
  adminDialog.addEventListener('close',updateAdminBackToTop);
  adminDialog.addEventListener('cancel',event=>event.preventDefault());
  adminDialog.addEventListener('close',()=>{if($('#informationForm'))$('#informationForm').reset();if($('#ownerSecrets'))$('#ownerSecrets').type='password';if($('#toggleOwnerSecrets')){$('#toggleOwnerSecrets').textContent='Mostrar senhas';$('#toggleOwnerSecrets').setAttribute('aria-pressed','false');}});
  dishAdminTabs.addEventListener('click',()=>requestAnimationFrame(updateAdminBackToTop));
  adminBackToTop.addEventListener('click',()=>adminDialog.scrollTo({top:0,behavior:'smooth'}));
  function normalizeAdminTranscript(text){const commonCorrections={nao:'não',voce:'você',descricao:'descrição',especificacoes:'especificações',preco:'preço',endereco:'endereço',servico:'serviço',pagina:'página',facil:'fácil',unico:'único',unica:'única'};return String(text||'').normalize('NFC').replace(/\s+/g,' ').replace(/\s+([,.!?;:])/g,'$1').replace(/([,.!?;:])(?=\S)/g,'$1 ').replace(/\b(nao|voce|descricao|especificacoes|preco|endereco|servico|pagina|facil|unico|unica)\b/gi,word=>commonCorrections[word.toLocaleLowerCase('pt-BR')]).trim().replace(/^\p{L}/u,letter=>letter.toLocaleUpperCase('pt-BR'));}
  const enhanceAdminVoiceFields = () => {
    adminDialog.querySelectorAll('.admin-panel:not(#panel-visual) input[type="text"], .admin-panel:not(#panel-visual) input[type="search"]:not(#adminDishSearch), .admin-panel:not(#panel-visual) textarea, #dishForm input[type="text"], #dishForm input[type="search"], #dishForm textarea').forEach(field => {
      if (field.dataset.voiceReady) return;
      field.dataset.voiceReady = 'true';
      field.spellcheck = true;
      field.autocapitalize = 'sentences';
      const wrapper = document.createElement('span');
      wrapper.className = 'admin-voice-field';
      field.parentNode.insertBefore(wrapper, field);
      wrapper.append(field);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'admin-voice-button';
      button.title = 'Preencher por voz';
      button.setAttribute('aria-label', 'Preencher este campo por voz');
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"></path></svg>';
      let activeRecognition = null;
      button.addEventListener('click', () => {
        if (activeRecognition && button.classList.contains('listening')) { activeRecognition.stop(); return; }
        if (!SpeechRecognition) { toast('O ditado por voz não é compatível com este navegador.'); return; }
        const recognition = new SpeechRecognition();
        activeRecognition = recognition;
        recognition.lang = 'pt-BR';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        const delayDescription = field.id === 'dishDescription' || field.id === 'dishIngredients';
        let pendingTranscript = '';
        button.classList.add('listening');
        button.title = 'Ouvindo...';
        recognition.addEventListener('result', event => {
          const transcript = normalizeAdminTranscript(event.results?.[0]?.[0]?.transcript);
          if (!transcript) return;
          if (delayDescription) {
            pendingTranscript = transcript;
            button.title = 'Solte o microfone para inserir o texto';
            button.setAttribute('aria-label', 'Texto reconhecido; toque para parar e inserir');
          }
          const insertTranscript = () => {
          let value = transcript;
          if (field.type === 'number') {
            const numeric = transcript.replace(/\s/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.').match(/-?\d+(?:\.\d+)?/);
            if (numeric) value = numeric[0];
          } else if (field.type === 'time') {
            const time = transcript.match(/\b(\d{1,2})(?:[:h ]\s*(\d{2}))?\b/i);
            if (time) value = `${time[1].padStart(2, '0')}:${(time[2] || '00').padStart(2, '0')}`;
          } else if (field.type === 'date') {
            const date = transcript.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/);
            if (date) value = `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`;
          } else if (field.value && field.selectionStart !== undefined) {
            const start = field.selectionStart, end = field.selectionEnd;
            field.setRangeText(`${field.value ? ' ' : ''}${transcript}`, start, end, 'end');
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.focus();
            return;
          }
          field.value = value;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          field.dispatchEvent(new Event('change', { bubbles: true }));
          field.focus();
          };
          if (!delayDescription) insertTranscript();
        });
        recognition.addEventListener('error', event => {
          if (event.error !== 'no-speech' && event.error !== 'aborted') toast(event.error === 'not-allowed' ? 'Permita o acesso ao microfone para ditar.' : 'Não foi possível reconhecer a voz. Tente novamente.');
        });
        recognition.addEventListener('end', () => {
          button.classList.remove('listening');
          if (delayDescription && pendingTranscript) {
            const value = pendingTranscript;
            if (field.value && field.selectionStart !== undefined) {
              const start = field.selectionStart, end = field.selectionEnd;
              field.setRangeText(`${field.value ? ' ' : ''}${value}`, start, end, 'end');
            } else field.value = value;
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
            field.focus();
          }
          button.title = 'Preencher por voz';
          button.setAttribute('aria-label', 'Preencher este campo por voz');
          activeRecognition = null;
        });
        try { recognition.start(); } catch (error) { button.classList.remove('listening'); if (error.name !== 'InvalidStateError') throw error; }
      });
      wrapper.append(button);
    });
  };
  const voiceFieldObserver = new MutationObserver(enhanceAdminVoiceFields);
  voiceFieldObserver.observe(adminDialog, { childList: true, subtree: true });
  enhanceAdminVoiceFields();
  function resetDishForm(){
    $('#dishForm').reset();$('#dishHidden').checked=false;
    for(const id of ['dishId','dishCode','dishName','dishPrice','dishAffiliateUrl','dishDescription','dishIngredients','dishGalleryInput','dishCameraInput']){
      document.getElementById(id).value='';
    }
    const categorySelect=$('#dishCategory');
    categorySelect.selectedIndex=categorySelect.options[0]?.disabled?0:-1;
    selectedDishPhotos=[];
    removedDishPhotoIndexes=new Set();
    $('#dishPhotoPreview').replaceChildren();
    $('#saveDish').innerHTML='Adicionar produto <span>＋</span>';
    $('#cancelEdit').hidden=true;
    updateAffiliateField();
  }
  function isAffiliateCategory(value){
    const category=String(value||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
    return category==='afiliado'||category==='afiliados';
  }
  function affiliateUrlOf(dish){
    return String(dish?.affiliateUrl||dish?.affiliateLink||dish?.linkAfiliado||dish?.urlAfiliado||dish?.affiliate_url||'').trim();
  }
  function isAffiliateDish(dish){
    return isAffiliateCategory(dish.category)||/^AFI(?:[0-9 _-]|$)/i.test(String(dish.code||''))||Boolean(affiliateUrlOf(dish));
  }
  function setSplitDateTime(prefix,value){const [date='',time='']=String(value||'').split('T');$(`#${prefix}Date`).value=date;$(`#${prefix}Time`).value=time.slice(0,5);}
  function getSplitDateTime(prefix){const date=$(`#${prefix}Date`).value;const time=$(`#${prefix}Time`).value;return date&&time?`${date}T${time}`:'';}
  function updateAffiliateField(){const category=$('#dishCategory').value;const existing=dishes.find(item=>item.id===$('#dishId').value);$('#dishCode').value=existing?.code||(category?generateDishCode(category):'');const active=isAffiliateCategory(category);$('#affiliateUrlField').hidden=!active;$('#dishAffiliateUrl').required=active;$('#dishAffiliateUrl').disabled=!active;const special=category==='Especial do dia';$('#dishIngredients').required=false;$('#dishSpecialSchedule').hidden=!special;['dishSpecialStartDate','dishSpecialStartTime','dishSpecialEndDate','dishSpecialEndTime'].forEach(id=>{if(document.getElementById(id)){$(`#${id}`).required=false;$(`#${id}`).disabled=!special;}});if(special){const schedule=existing?.specialSchedule||categorySchedules['Especial do dia']||{};setSplitDateTime('dishSpecialStart',schedule.start);setSplitDateTime('dishSpecialEnd',schedule.end);}else{setSplitDateTime('dishSpecialStart','');setSplitDateTime('dishSpecialEnd','');}}
  function editDish(id){const dish=dishes.find(item=>item.id===id);if(!dish)return;selectedDishPhotos=[];removedDishPhotoIndexes=new Set();$('#dishGalleryInput').value='';$('#dishCameraInput').value='';if(![...$('#dishCategory').options].some(option=>option.value===dish.category))$('#dishCategory').add(new Option(dish.category,dish.category));$('#dishId').value=id;$('#dishName').value=dish.name;$('#dishPrice').value=dish.price;$('#dishCategory').value=dish.category;$('#dishFeatured').checked=Boolean(dish.featured);$('#dishHidden').checked=Boolean(dish.hidden);$('#dishAffiliateUrl').value=affiliateUrlOf(dish);updateAffiliateField();$('#dishDescription').value=dish.description||'';$('#dishIngredients').value=dish.ingredients;renderDishPhotoPreview();$('#saveDish').innerHTML='Salvar alterações <span>✓</span>';$('#cancelEdit').hidden=false;}
  function renderDishPhotoPreview(){const holder=$('#dishPhotoPreview');holder.replaceChildren();const existing=dishes.find(dish=>dish.id===$('#dishId').value);const current=existing?dishImages(existing):[];const photos=[...current.map((src,index)=>({src,kind:'existing',index})),...selectedDishPhotos.map((file,index)=>({src:URL.createObjectURL(file),kind:'new',index}))];if(!photos.length)return;const title=document.createElement('small');title.textContent=`${photos.length} de 5 fotos`;holder.append(title);for(const photo of photos){if(photo.kind==='existing'&&removedDishPhotoIndexes.has(photo.index))continue;const item=document.createElement('span');item.className='dish-photo-item';const img=document.createElement('img');if(photo.kind==='new'){img.onload=img.onerror=()=>URL.revokeObjectURL(photo.src);}setDishImage(img,photo.src);img.alt='Prévia da foto do produto';const remove=document.createElement('button');remove.type='button';remove.className='dish-photo-remove';remove.dataset.removePhoto=photo.kind;remove.dataset.photoIndex=photo.index;remove.setAttribute('aria-label','Remover esta foto');remove.title='Remover esta foto';remove.textContent='×';item.append(img,remove);holder.append(item);}}
  $('#dishPhotoPreview').addEventListener('click',event=>{const button=event.target.closest('[data-remove-photo]');if(!button)return;const index=Number(button.dataset.photoIndex);if(button.dataset.removePhoto==='existing')removedDishPhotoIndexes.add(index);else selectedDishPhotos.splice(index,1);renderDishPhotoPreview();});
  function addDishPhotoFiles(input){const files=[...input.files];input.value='';if(!files.length)return;const existing=dishes.find(dish=>dish.id===$('#dishId').value);const current=existing?dishImages(existing):[];const remaining=current.filter((_,index)=>!removedDishPhotoIndexes.has(index)).length;if(files.length+selectedDishPhotos.length+remaining>5){toast(`Este produto aceita até 5 fotos. Você ainda pode adicionar ${Math.max(0,5-remaining-selectedDishPhotos.length)} foto(s).`);return;}selectedDishPhotos.push(...files);renderDishPhotoPreview();}
  $('#dishGalleryInput').addEventListener('change',event=>addDishPhotoFiles(event.target));
  $('#dishCameraInput').addEventListener('change',event=>addDishPhotoFiles(event.target));
  function compactImage(file,maxSide=600,quality=0.7,targetSize=null){
    return new Promise((resolve,reject)=>{
      const image=new Image(),url=URL.createObjectURL(file);
      let finished=false;
      const finish=(error,result)=>{if(finished)return;finished=true;clearTimeout(timer);URL.revokeObjectURL(url);image.onload=null;image.onerror=null;if(error)reject(error);else resolve(result);};
      const timer=setTimeout(()=>finish(new Error('Tempo excedido ao carregar a imagem')),20000);
      image.onload=()=>{
        try{
          if(!image.naturalWidth||!image.naturalHeight)throw new Error("Imagem invalida");
          const canvas=document.createElement("canvas");
          const context=canvas.getContext("2d");
          if(!context)throw new Error("Canvas indisponivel");
          if(targetSize){
            canvas.width=targetSize.width;
            canvas.height=targetSize.height;
            const sourceWidth=Math.min(image.naturalWidth,image.naturalHeight*canvas.width/canvas.height);
            const sourceHeight=Math.min(image.naturalHeight,image.naturalWidth*canvas.height/canvas.width);
            context.fillStyle='#ffffff';
            context.fillRect(0,0,canvas.width,canvas.height);
            context.drawImage(image,(image.naturalWidth-sourceWidth)/2,(image.naturalHeight-sourceHeight)/2,sourceWidth,sourceHeight,0,0,canvas.width,canvas.height);
          }else{
            const scale=Math.min(1,maxSide/Math.max(image.naturalWidth,image.naturalHeight));
            canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
            canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
            context.drawImage(image,0,0,canvas.width,canvas.height);
          }
          const result=canvas.toDataURL("image/jpeg",quality);
          if(!result.startsWith("data:image/jpeg"))throw new Error("Falha ao converter imagem");
          canvas.width=canvas.height=0;
          finish(null,result);
        }catch(error){finish(error);}
      };
      image.onerror=()=>finish(new Error("Formato de imagem nao suportado"));
      image.src=url;
    });
  }
  function compactDeliveryImage(file,maxSide=480){
    return new Promise((resolve,reject)=>{
      const image=new Image(),url=URL.createObjectURL(file);
      image.onload=()=>{try{const scale=Math.min(1,maxSide/Math.max(image.naturalWidth,image.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));const context=canvas.getContext('2d');if(!context)throw new Error('Canvas indisponível');context.drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL(file.type==='image/png'?'image/png':'image/jpeg',.82));}catch(error){reject(error);}finally{URL.revokeObjectURL(url);}};
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível abrir a imagem.'));};
      image.src=url;
    });
  }
  $('#categories').addEventListener('click',event=>{const button=event.target.closest('[data-category]');if(button){category=button.dataset.category;render();}});
  $('#dishSearch').addEventListener('input',event=>{searchTerm=event.target.value.trim();render();const input=$('#dishSearch');input.focus();input.setSelectionRange(input.value.length,input.value.length);});
  const voiceButton=$('#voiceSearch');
  const voiceStatus=$('#voiceStatus');
  if(SpeechRecognition){
    speechRecognition=new SpeechRecognition();
    speechRecognition.lang='pt-BR';
    speechRecognition.interimResults=false;
    speechRecognition.maxAlternatives=1;
    speechRecognition.addEventListener('start',()=>{voiceButton.classList.add('listening');voiceButton.setAttribute('aria-label','Parar busca por voz');voiceButton.title='Parar de ouvir';voiceStatus.hidden=false;voiceStatus.textContent='Estou ouvindo…';});
    speechRecognition.addEventListener('result',event=>{const transcript=event.results?.[0]?.[0]?.transcript?.trim().replace(/[.!?,;:…]+\s*$/u,'').trim();if(transcript){$('#dishSearch').value=transcript;searchTerm=transcript;render();voiceStatus.textContent=`Busca por voz: ${transcript}`;}});
    speechRecognition.addEventListener('error',event=>{const messages={ 'not-allowed':'Permita o acesso ao microfone para pesquisar por voz.','service-not-allowed':'A busca por voz não está disponível neste momento.','no-speech':'Não ouvi nada. Toque no microfone e tente novamente.','audio-capture':'Não encontrei um microfone disponível.' };voiceStatus.hidden=false;voiceStatus.textContent=messages[event.error]||'Não foi possível reconhecer a voz. Tente novamente.';});
    speechRecognition.addEventListener('end',()=>{voiceButton.classList.remove('listening');voiceButton.setAttribute('aria-label','Buscar por voz');voiceButton.title='Buscar por voz';});
    voiceButton.addEventListener('click',()=>{if(voiceButton.classList.contains('listening'))speechRecognition.stop();else{try{speechRecognition.start();}catch(error){if(error.name!=='InvalidStateError')throw error;}}});
  }else{voiceButton.addEventListener('click',()=>{voiceStatus.hidden=false;voiceStatus.textContent='A busca por voz não é compatível com este navegador. Você pode digitar sua busca.';});}
  function activateDish(id){
    const dish=dishes.find(item=>item.id===id);
    if(!dish)return;
    if(!isDishAvailable(dish)){toast('Este Especial do dia está fora do período programado.');return;}
    const affiliate=isAffiliateCategory(dish.category);
    if(visualSettings.cartEnabled===false&&!affiliate&&!isServiceCategory(dish.category))return;
    if(affiliate){
      const link=String(dish.affiliateUrl||'').trim();
      if(!link){toast('O link deste produto afiliado ainda não foi cadastrado.');return;}
      selectedDishId=id;
      showDish(id);
      return;
    }
    selectedDishId=id;
    showDish(id);
  }
  $('#foodGrid').addEventListener('click',event=>{const card=event.target.closest('[data-food]');if(card)activateDish(card.dataset.food);});
  $('#specialFeature').addEventListener('click',event=>{const feature=event.currentTarget;if(feature.dataset.food)activateDish(feature.dataset.food);});
  $('#foodGrid').addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches('[data-food]')){event.preventDefault();activateDish(event.target.dataset.food);}});
  $('#dishCategory').addEventListener('change',updateAffiliateField);
  function updateMaintenanceLoginControls(){const activeUrl=localStorage.getItem(MAINTENANCE_API_KEY)||'';$('#maintenanceScriptUrl').value=activeUrl;$('#maintenanceSystemStatus').textContent=activeUrl?'Modo de manutenção ativo: as alterações são enviadas para o sistema conectado.':'Conectado ao seu sistema principal.';$('#returnOwnSystem').hidden=!activeUrl;}
  $('#openMaintenanceAccess').addEventListener('click',()=>{if($('#ownerPassword').value!=='*5515'){$('#loginError').textContent='Digite a senha mestre no teclado para abrir a manutenção.';return;}$('#ownerPassword').value='';$('#loginError').textContent='';$('#loginDialog').close();updateMaintenanceLoginControls();$('#maintenanceDialog').showModal();});
  $('#maintenanceDialog [data-maintenance-close]').addEventListener('click',()=>$('#maintenanceDialog').close());
  $('#ownerButton').addEventListener('click',()=>{$('#loginError').textContent='';$('#ownerPassword').value='';$('#loginDialog').showModal();setTimeout(()=>$('#ownerPassword').focus(),50);});
  $('#numericKeypad').addEventListener('click',event=>{const key=event.target.closest('[data-key]')?.dataset.key;if(!key)return;const input=$('#ownerPassword');if(key==='clear')input.value='';else if(key==='delete')input.value=input.value.slice(0,-1);else input.value+=key;input.dispatchEvent(new Event('input',{bubbles:true}));$('#loginError').textContent='';});
  function requestPassword(message,validator=value=>value===ownerPassword){return new Promise(resolve=>{const dialog=$('#confirmPasswordDialog'),form=$('#confirmPasswordForm'),input=$('#confirmPasswordInput'),error=$('#confirmPasswordError'),keypad=$('#confirmPasswordKeypad');$('#confirmPasswordMessage').textContent=message;input.value='';error.textContent='';if(!keypad.querySelector('[data-confirm-key="*"]')){const star=document.createElement('button');star.type='button';star.dataset.confirmKey='*';star.textContent='*';star.setAttribute('aria-label','Asterisco');keypad.append(star);}const finish=value=>{form.removeEventListener('submit',submit);dialog.removeEventListener('close',cancel);dialog.close();resolve(value);};const submit=event=>{event.preventDefault();if(!validator(input.value)){error.textContent='Senha incorreta. Tente novamente.';input.value='';return;}finish(input.value);};const cancel=()=>{form.removeEventListener('submit',submit);dialog.removeEventListener('close',cancel);resolve(null);};form.addEventListener('submit',submit);dialog.addEventListener('close',cancel);keypad.onclick=event=>{const key=event.target.closest('[data-confirm-key]')?.dataset.confirmKey;if(!key)return;if(key==='clear')input.value='';else if(key==='delete')input.value=input.value.slice(0,-1);else input.value+=key;error.textContent='';};$('#confirmPasswordDialog [data-password-cancel]').onclick=()=>dialog.close();dialog.showModal();setTimeout(()=>input.focus(),50);});}
  const loginKeypad=$('#numericKeypad');
  if(loginKeypad){
    loginKeypad.style.gridTemplateColumns='repeat(4,minmax(0,1fr))';
    const loginPositions={'1':[1,1],'2':[1,2],'3':[1,3],'4':[2,1],'5':[2,2],'6':[2,3],'7':[3,1],'8':[3,2],'9':[3,3],'clear':[4,1],'0':[4,2],'delete':[4,4]};
    Object.entries(loginPositions).forEach(([key,[row,column]])=>{const button=loginKeypad.querySelector(`[data-key="${key}"]`);if(button){button.style.gridRow=String(row);button.style.gridColumn=String(column);}});
    if(!loginKeypad.querySelector('[data-key="*"]')){const star=document.createElement('button');star.type='button';star.dataset.key='*';star.textContent='*';star.setAttribute('aria-label','Asterisco');loginKeypad.append(star);}
    const loginStar=loginKeypad.querySelector('[data-key="*"]');if(loginStar){loginStar.style.gridRow='4';loginStar.style.gridColumn='3';}
    if(!$('#showProjectScript')){const button=document.createElement('button');button.type='button';button.id='showProjectScript';button.textContent='Script';button.setAttribute('aria-label','Abrir URL do script');button.style.background='#a83220';button.style.color='#fff';button.style.fontSize='12px';loginKeypad.append(button);}
    const scriptButton=$('#showProjectScript');if(scriptButton){scriptButton.style.gridRow='1';scriptButton.style.gridColumn='4';}
  }
  function createProjectScriptDialog(){
    let dialog=$('#projectScriptDialog');
    if(!dialog){dialog=document.createElement('dialog');dialog.id='projectScriptDialog';dialog.className='dialog small-dialog';document.body.append(dialog);}
    if(!dialog.querySelector('#projectScriptUrl')||!dialog.querySelector('#projectScriptStatus')||!dialog.querySelector('#copyProjectScript'))dialog.innerHTML='<button type="button" class="close-button" aria-label="Fechar">×</button><div class="dialog-body"><span class="eyebrow dark">SCRIPT DO PROJETO</span><h2>URL do script</h2><p id="projectScriptStatus" role="status"></p><input id="projectScriptUrl" type="url" readonly aria-label="URL do Apps Script"><button type="button" class="primary-button" id="copyProjectScript">Copiar URL</button></div>';
    const closeButton=dialog.querySelector('[data-script-close],.close-button'),copyButton=dialog.querySelector('#copyProjectScript');
    if(closeButton)closeButton.onclick=event=>{event.preventDefault();dialog.close();};
    dialog.onclick=event=>{if(event.target===dialog)dialog.close();};
    copyButton.onclick=async()=>{
      const field=dialog.querySelector('#projectScriptUrl'),status=dialog.querySelector('#projectScriptStatus');
      let copied=false;
      try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(field.value);copied=true;}}catch(error){}
      if(!copied){field.focus();field.select();try{copied=Boolean(document.execCommand&&document.execCommand('copy'));}catch(error){copied=false;}}
      if(copied){status.textContent='URL copiado.';toast('URL do script copiado.');}
      else status.textContent='O URL está selecionado. Toque e segure para copiar.';
    };
    return dialog;
  }
  $('#numericKeypad').addEventListener('click',async event=>{
    if(!event.target.closest('#showProjectScript'))return;
    const entered=await requestPassword('Digite a senha completa *1410* para revelar o URL do script.',value=>String(value||'').replace(/\s/g,'')==='*1410*');
    if(entered===null)return;
    let information={};try{information=JSON.parse(localStorage.getItem('assisOwnerInformation')||'{}');}catch(error){}
    const dialog=createProjectScriptDialog(),field=dialog.querySelector('#projectScriptUrl'),status=dialog.querySelector('#projectScriptStatus'),copy=dialog.querySelector('#copyProjectScript');
    field.value=String(information.scriptUrl||'').trim();copy.disabled=!field.value;status.textContent=field.value?'URL local disponível. Verificando a planilha…':'Buscando o URL na planilha…';if(!dialog.open)dialog.showModal();
    try{
      const response=await fetch(catalogEndpoint('ownerInformation',{code:'*1410*'}),{cache:'no-store'});
      if(!response.ok)throw new Error('A planilha não respondeu.');
      const result=await response.json();
      if(result.available&&result.information){information={...information,...result.information,secrets:information.secrets||''};localStorage.setItem('assisOwnerInformation',JSON.stringify(information));field.value=String(information.scriptUrl||'').trim();copy.disabled=!field.value;status.textContent=field.value?'URL carregado. Toque em Copiar URL para copiar.':'Nenhum URL está salvo na aba Informação.';}
      else status.textContent=field.value?'URL local disponível. Toque em Copiar URL para copiar.':'Nenhum URL está salvo na aba Informação.';
    }catch(error){console.error('Não foi possível carregar o URL da planilha:',error);status.textContent=field.value?'URL local disponível. Toque em Copiar URL para copiar.':'Não foi possível carregar o URL. Confira a conexão e tente novamente.';}
  });
  let passwordKeypadTarget=$('#currentPassword');
  ['#currentPassword','#newPassword','#confirmPassword'].forEach(selector=>$(selector).addEventListener('focus',event=>{passwordKeypadTarget=event.currentTarget;}));
  $('#passwordNumericKeypad').addEventListener('click',event=>{const key=event.target.closest('[data-password-key]')?.dataset.passwordKey;if(!key)return;const input=passwordKeypadTarget;if(key==='clear')input.value='';else if(key==='delete')input.value=input.value.slice(0,-1);else input.value+=key;input.dispatchEvent(new Event('input',{bubbles:true}));$('#passwordError').textContent='';});
  let pendingConfigAccess=false;
  $('#loginForm').addEventListener('submit',event=>{event.preventDefault();const enteredPassword=$('#ownerPassword').value;if(enteredPassword!==ownerPassword&&enteredPassword!=='*5515'){ $('#loginError').textContent='Senha incorreta. Tente novamente.';return;}$('#loginDialog').close();if(pendingConfigAccess){pendingConfigAccess=false;openAdmin();document.querySelectorAll('.tab').forEach(tab=>tab.classList.toggle('active',tab.dataset.tab==='config'));document.querySelectorAll('.admin-panel').forEach(panel=>panel.hidden=panel.id!=='panel-config');fillConfigForm();return;}openAdmin();});
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>{if(button.closest('#loginDialog'))pendingConfigAccess=false;button.closest('dialog').close();}));
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog&&dialog.id!=='adminDialog')dialog.close();}));
  function renderSpecialHours(){const items=business.specialHours||[];$('#specialHoursList').innerHTML=items.length?items.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(item=>`<div class="special-hour-row"><span><b>${new Date(`${item.date}T12:00:00`).toLocaleDateString('pt-BR')}</b><small>${item.closed?'Fechado':`${item.openTime} às ${item.closeTime}`}</small></span><button type="button" data-remove-special="${esc(item.date)}" aria-label="Remover horário especial">Remover</button></div>`).join(''):'<p class="special-hours-empty">Nenhuma data especial cadastrada.</p>';}
  $('#addSpecialHours').addEventListener('click',async()=>{const date=$('#specialDate').value;const openTime=$('#specialOpen').value;const closeTime=$('#specialClose').value;if(!date){toast('Escolha a data especial.');return;}if(!openTime||!closeTime){toast('Informe os horários de abertura e fechamento.');return;}business.specialHours=business.specialHours||[];business.specialHours=business.specialHours.filter(item=>item.date!==date);business.specialHours.push({date,openTime,closeTime,closed:false});$('#specialDate').value='';$('#specialOpen').value='';$('#specialClose').value='';renderSpecialHours();localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));await syncToSheet({action:'saveBusiness',business});closeOwnerPanelAfterSave();});
  $('#specialHoursList').addEventListener('click',async event=>{const button=event.target.closest('[data-remove-special]');if(!button)return;business.specialHours=(business.specialHours||[]).filter(item=>item.date!==button.dataset.removeSpecial);renderSpecialHours();localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));if(await syncToSheet({action:'saveBusiness',business}))toast('Data especial removida.');});
  const heroPositionControl=document.createElement('div');heroPositionControl.className='hero-position-control wide';heroPositionControl.innerHTML='Mover imagem principal<div class="hero-crop-control"><input id="heroPositionX" type="hidden" value="50"><input id="heroPosition" type="hidden" value="50"><div class="hero-image-adjust-row"><button type="button" class="hero-auto-fit" data-hero-fit aria-label="Ajustar imagem automaticamente ao topo" title="Ajustar automaticamente ao tamanho do topo">Ajustar<br>automático</button><button type="button" class="hero-auto-fit" data-hero-stretch aria-label="Esticar imagem para preencher o topo" title="Esticar imagem até preencher o topo">Esticar<br>imagem</button><div class="hero-zoom-buttons" role="group" aria-label="Ajustar tamanho da imagem"><button type="button" data-hero-zoom="-10" aria-label="Diminuir imagem">−</button><button type="button" data-hero-zoom="10" aria-label="Aumentar imagem">+</button></div></div><label class="hero-zoom-control">Aproximar / afastar<input id="heroZoom" type="range" min="100" max="200" value="100"></label><small id="heroPositionValue">Centro · zoom 100%</small></div>';
  $('#editHeroImage').closest('label').after(heroPositionControl);
  let heroImageDraft='';
  let deliveryImageDraft='';
  let mapImageDraft='';
  function fillMapSettings(){
    $('#editMapLatitude').value=business.mapLatitude??'';
    $('#editMapLongitude').value=business.mapLongitude??'';
    mapImageDraft='';
    $('#editMapImage').value='';
    const source=business.mapImage||'mapa.png';
    if(source.startsWith('drive:'))setDishImage($('#editMapImagePreview'),source);else $('#editMapImagePreview').src=source;
    $('#mapCoordinateStatus').textContent=business.mapUseCoordinates===true?'O rodapé usa as coordenadas fixadas.':'Capture o GPS no local e salve para fixar a localização no rodapé.';
  }
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',fillMapSettings);
  const checkMapPoint=document.createElement('a');
  checkMapPoint.className='text-button';
  checkMapPoint.textContent='Conferir ponto no Google Maps';
  checkMapPoint.target='_blank';checkMapPoint.rel='noopener noreferrer';
  $('#captureMapCoordinates').after(checkMapPoint);
  function updateMapPointLink(){
    const lat=$('#editMapLatitude').value, lng=$('#editMapLongitude').value;
    const valid=lat!==''&&lng!==''&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lng))&&Math.abs(Number(lat))<=90&&Math.abs(Number(lng))<=180;
    checkMapPoint.hidden=!valid;
    if(valid)checkMapPoint.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lng);
    else checkMapPoint.removeAttribute('href');
  }
  $('#editMapLatitude').addEventListener('input',updateMapPointLink);
  $('#editMapLongitude').addEventListener('input',updateMapPointLink);
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',updateMapPointLink);
  updateMapPointLink();
  let mapUseCoordinatesDraft=false;
  const useAddressButton=document.createElement('button');
  useAddressButton.type='button';useAddressButton.className='text-button';useAddressButton.textContent='Usar endereço no rodapé';
  checkMapPoint.after(useAddressButton);
  useAddressButton.addEventListener('click',()=>{
    mapUseCoordinatesDraft=false;
    $('#mapCoordinateStatus').textContent='O rodapé usará o endereço após salvar.';
  });
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',()=>{mapUseCoordinatesDraft=business.mapUseCoordinates===true;});
  $('#editMapLatitude').addEventListener('input',()=>{mapUseCoordinatesDraft=true;});
  $('#editMapLongitude').addEventListener('input',()=>{mapUseCoordinatesDraft=true;});
  $('#captureMapCoordinates').addEventListener('click',()=>{
    const button=$('#captureMapCoordinates'),status=$('#mapCoordinateStatus');
    if(!navigator.geolocation){status.textContent='Geolocalização indisponível neste navegador.';return;}
    button.disabled=true;status.textContent='Buscando GPS de alta precisão. Fique no local por alguns segundos…';
    let best=null,watchId=null,done=false;
    const started=Date.now();
    const timer=setTimeout(()=>finish(),25000);
    function finish(error){
      if(done)return;done=true;clearTimeout(timer);
      if(watchId!==null)navigator.geolocation.clearWatch(watchId);
      button.disabled=false;
      if(!best){status.textContent=error?.code===1?'Permita o acesso à localização no navegador.':'GPS indisponível. Ative a localização precisa e tente novamente.';return;}
      $('#editMapLatitude').value=best.latitude.toFixed(6);
      $('#editMapLongitude').value=best.longitude.toFixed(6);
      mapUseCoordinatesDraft=true;updateMapPointLink();
      status.textContent='Melhor precisão informada: cerca de '+Math.round(best.accuracy)+' m. Confira o ponto no Google Maps e salve para fixar no rodapé.';
    }
    watchId=navigator.geolocation.watchPosition(position=>{
      if(done)return;
      const coords=position.coords;
      if(!Number.isFinite(coords.accuracy))return;
      if(!best||coords.accuracy<best.accuracy)best={latitude:coords.latitude,longitude:coords.longitude,accuracy:coords.accuracy};
      status.textContent='Buscando GPS. Melhor precisão até agora: cerca de '+Math.round(best.accuracy)+' m.';
      if(best.accuracy<=10&&Date.now()-started>=5000)finish();
    },error=>{if(error.code===1)finish(error);},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  });
  $('#editMapImage').addEventListener('change',async event=>{
    const file=event.target.files[0];if(!file)return;
    try{mapImageDraft=await compactDeliveryImage(file);$('#editMapImagePreview').src=mapImageDraft;}
    catch{toast('Não foi possível abrir a imagem do mapa.');event.target.value='';}
  });
  $('#resetMapImage').addEventListener('click',()=>{mapImageDraft='mapa.png';$('#editMapImage').value='';$('#editMapImagePreview').src='mapa.png';});
  let heroImageEditPending=false;
  const heroEditPreview=document.createElement('div');
  heroEditPreview.className='hero-edit-preview wide';
  heroEditPreview.innerHTML='<div class="hero-edit-preview-frame" role="button" tabindex="0" aria-label="Toque duas vezes para escolher uma imagem"><img id="heroEditPreviewImage" alt="Prévia da imagem do topo" hidden><span id="heroEditPreviewEmpty">Escolha uma imagem para ver a prévia</span><div class="hero-edit-preview-copy"><strong id="heroEditPreviewName"></strong><span id="heroEditPreviewTagline"></span></div></div><div class="hero-preview-actions"><small>A prévia acompanha os ajustes. Salvar leva de volta ao início da vitrine.</small></div>';
  function updateHeroEditPreview(){
    const source=heroImageDraft||business.heroImage||'';
    const image=$('#heroEditPreviewImage');
    image.hidden=!source;
    $('#heroEditPreviewEmpty').hidden=Boolean(source);
    if(source&&image.getAttribute('src')!==source)image.src=source;
    image.style.objectPosition=`${Number($('#heroPositionX').value)}% ${Number($('#heroPosition').value)}%`;
    image.style.transform=`scale(${Math.max(100,Math.min(200,Number($('#heroZoom').value)))/100})`;
    image.style.objectFit=business.heroFit==='fill'?'fill':'cover';
    image.style.opacity=String((100-Number($('#heroTransparency').value||0))/100);
    const previewBackground=$('#heroEditBackgroundImage');
    const backgroundSource=business.heroBackgroundImage||'';
    previewBackground.hidden=!backgroundSource;
    if(backgroundSource&&previewBackground.getAttribute('src')!==backgroundSource)previewBackground.src=backgroundSource;
    previewBackground.style.opacity=String((100-Number($('#heroBackgroundOpacity')?.value||0))/100);
    const name=$('#editBusinessName').value.trim();
    const tagline=$('#editTagline').value.trim();
    const previewName=$('#heroEditPreviewName');
    const previewTagline=$('#heroEditPreviewTagline');
    previewName.textContent=name;
    previewTagline.textContent=tagline;
    previewName.hidden=!name;
    previewTagline.hidden=!tagline;
    const textX=Math.min(100,Math.max(0,Number(visualSettings.heroTextX??visualDefaults.heroTextX)));
    const textY=Math.min(100,Math.max(0,Number(visualSettings.heroTextY??visualDefaults.heroTextY)));
    const textColor=visualSettings.heroText||visualDefaults.heroText;
    const textBorder=visualSettings.heroTextBorder||visualDefaults.heroTextBorder;
    const borderWidth=Math.min(6,Math.max(0,Number(visualSettings.heroTextBorderWidth??visualDefaults.heroTextBorderWidth)));
    const copy=heroEditPreview.querySelector('.hero-edit-preview-copy');
    copy.style.left=`calc(20px + (100% - 40px) * ${textX/100})`;
    copy.style.top=`calc(20px + (100% - 40px) * ${textY/100})`;
    copy.style.right='auto';
    copy.style.bottom='auto';
    copy.style.transform=`translate(${-textX}%,${-textY}%)`;
    [previewName,previewTagline].forEach(element=>{
      element.style.color=textColor;
      element.style.webkitTextStroke=borderWidth?`${borderWidth}px ${textBorder}`:'0 transparent';
      element.style.paintOrder='stroke fill';
    });
  }
  const heroPreviewFrame=heroEditPreview.querySelector('.hero-edit-preview-frame');
  const editBackgroundLayer=document.createElement('img');editBackgroundLayer.id='heroEditBackgroundImage';editBackgroundLayer.className='hero-edit-background';editBackgroundLayer.alt='';editBackgroundLayer.hidden=true;heroPreviewFrame.insertBefore(editBackgroundLayer,heroPreviewFrame.firstChild);
  const heroPreviewDimensions=document.createElement('small');
  heroPreviewDimensions.className='hero-preview-dimensions';
  heroPreviewDimensions.setAttribute('aria-live','polite');
  heroPreviewFrame.after(heroPreviewDimensions);
  function updateHeroPreviewDimensions(){
    const width=Math.round(heroPreviewFrame.clientWidth);
    const height=Math.round(heroPreviewFrame.clientHeight);
    if(!width||!height)return;
    const toCm=value=>(value*2.54/96).toFixed(1).replace('.',',');
    heroPreviewDimensions.textContent=`Tamanho da prévia do topo: ${width} × ${height} px · aproximadamente ${toCm(width)} × ${toCm(height)} cm`;
  }
  new ResizeObserver(updateHeroPreviewDimensions).observe(heroPreviewFrame);
  updateHeroPreviewDimensions();
  ['#editBusinessName','#editTagline'].forEach(selector=>$(selector).addEventListener('input',updateHeroEditPreview));
  heroPreviewFrame.addEventListener('dblclick',()=>$('#editHeroImage').click());
  heroPreviewFrame.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();$('#editHeroImage').click();}});
  let heroPreviewTapTimer=0;
  heroPreviewFrame.addEventListener('pointerup',event=>{if(event.pointerType==='mouse')return;if(heroPreviewTapTimer){clearTimeout(heroPreviewTapTimer);heroPreviewTapTimer=0;$('#editHeroImage').click();}else heroPreviewTapTimer=setTimeout(()=>{heroPreviewTapTimer=0;},360);});
  heroPositionControl.querySelector('[data-hero-stretch]').addEventListener('click',()=>{business.heroFit='fill';updateHeroEditPreview();heroImageEditPending=true;toast('Imagem esticada para preencher o topo.');});
  $('#editHeroImage').addEventListener('change',async event=>{
    const file=event.target.files[0];
    heroImageDraft='';
    if(!file)return;
    if(file.size>8*1024*1024){event.target.value='';toast('A imagem deve ter até 8 MB.');return;}
    heroImageEditPending=true;
    try{
      heroImageDraft=await compactImage(file,1600,0.86);
      const hero=$('.hero');
      updateHeroPhoto(heroImageDraft,Number($('#heroPositionX').value),Number($('#heroPosition').value),Number($('#heroZoom').value));
      updateHeroEditPreview();
      toast('Prévia ajustada no topo. Salve as configurações para guardar a foto.');
    }catch(error){heroImageEditPending=false;console.error('Não foi possível ajustar a foto do topo:',error);event.target.value='';toast('Não foi possível abrir essa imagem.');}
  });
  const heroTransparencyControl=document.createElement('label');
  heroTransparencyControl.className='hero-position-control wide';
  heroTransparencyControl.innerHTML='Transparência da imagem do topo <span class="position-labels"><span>0%</span><span id="heroTransparencyValue">0%</span><span>100%</span></span><input id="heroTransparency" type="range" min="0" max="100" value="0"><small>Quanto maior o valor, mais transparente fica a imagem.</small>';
  heroPositionControl.after(heroTransparencyControl);
  $('#heroTransparency').addEventListener('input',event=>{
    $('#heroTransparencyValue').textContent=`${event.target.value}%`;
    heroTransparencyPreview=Number(event.target.value);
    updateHeroPhoto(heroImageDraft||business.heroImage,Number($('#heroPositionX').value),Number($('#heroPosition').value),Number($('#heroZoom').value));
    heroImageEditPending=true;updateHeroEditPreview();
  });
  const mapsLabel=document.createElement('label');mapsLabel.innerHTML='Link da localização no Google Maps<input id="editMapsUrl" type="url" maxlength="500" inputmode="url" autocomplete="url" placeholder="https://maps.google.com/..." pattern="https://.*"><small>Cole o link de compartilhamento do Google Maps. Ele aparecerá no rodapé da página inicial.</small>';
  $('#identityForm').querySelector('.primary-button').before(mapsLabel);
  for(const control of ['#heroPositionX','#heroPosition','#heroZoom'])$(control).addEventListener('input',()=>{
    const x=Number($('#heroPositionX').value),y=Number($('#heroPosition').value),zoom=Number($('#heroZoom').value);
    $('#heroPositionValue').textContent=`Horizontal ${x}% · vertical ${y}% · zoom ${zoom}%`;
    updateHeroPhoto(heroImageDraft||business.heroImage,x,y,zoom);
    heroImageEditPending=true;updateHeroEditPreview();
  });
  heroPositionControl.addEventListener('click',event=>{
    if(event.target.closest('[data-hero-fit]')){ $('#heroPositionX').value='50';$('#heroPosition').value='50';$('#heroZoom').value='100';business.heroFit='cover';$('#heroZoom').dispatchEvent(new Event('input',{bubbles:true}));toast('Imagem ajustada para preencher todo o topo.');return; }
    const zoomButton=event.target.closest('[data-hero-zoom]');
    if(zoomButton){const zoom=$('#heroZoom');zoom.value=String(Math.min(200,Math.max(100,Number(zoom.value)+Number(zoomButton.dataset.heroZoom))));zoom.dispatchEvent(new Event('input',{bubbles:true}));return;}
    const direction=event.target.closest('[data-hero-move]')?.dataset.heroMove;
    if(!direction)return;
    const delta={left:[-5,0],right:[5,0],up:[0,-5],down:[0,5]}[direction];
    $('#heroPositionX').value=String(Math.min(100,Math.max(0,Number($('#heroPositionX').value)+delta[0])));
    $('#heroPosition').value=String(Math.min(100,Math.max(0,Number($('#heroPosition').value)+delta[1])));
    $('#heroPositionX').dispatchEvent(new Event('input',{bubbles:true}));
  });
  const visualDefaults={page:'#f4ead8',heroText:'#fffaf0',sectionText:'#39231d',productText:'#39231d',footerText:'#765f50',footerContactTextColor:'#000000',footerContactFont:'Georgia',footerShadowColor:'#a83220',button:'#a83220',backgroundImage:'',opacity:35,bgX:50,bgY:50,bgSize:100,headingFont:'Georgia',bodyFont:'Arial',productFont:'Georgia',specificationsTitle:'Especificações',hideReadDescription:false,menuTitle:'Nossa vitrine',menuTitleHidden:false,menuEyebrow:'PRODUTOS E SERVIÇOS',menuEyebrowHidden:false,heroEyebrowHidden:false,footerSloganHidden:false,cartEnabled:true};
  visualDefaults.heroTextBorder='#172343';
  visualDefaults.heroTextBorderWidth=1;
  visualDefaults.heroTextX=0;
  visualDefaults.heroTextY=100;
  const defaultHeroImage='https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=85';
  let visualSettings={...visualDefaults,...read('assisVisualSettings',{})};
  let visualSyncTimer;
  function persistVisualSettings(syncNow = false) {
    localStorage.setItem('assisVisualSettings', JSON.stringify(visualSettings));
    business = { ...business, visualSettings: { ...visualSettings } };
    localStorage.setItem('saborNordesteBusiness', JSON.stringify(business));
    clearTimeout(visualSyncTimer);
    const sync = () => { void syncToSheet({ action: 'saveBusiness', business }); };
    if (syncNow) sync(); else visualSyncTimer = setTimeout(sync, 450);
  }
  if(!business.resetAt&&!Object.prototype.hasOwnProperty.call(read('assisVisualSettings',{}),'backgroundImage')){
    visualSettings.backgroundImage=business.heroImage||defaultHeroImage;
  }
  document.body.dataset.theme='light';
  localStorage.removeItem('assisTheme');
  if(!$('.admin-tabs [data-tab="visual"]')){const visualButton=document.createElement('button');visualButton.type='button';visualButton.className='tab';visualButton.dataset.tab='visual';visualButton.textContent='Visual';$('.admin-tabs').append(visualButton);}
  const visualPanel=document.createElement('section');visualPanel.className='admin-panel';visualPanel.id='panel-visual';visualPanel.hidden=true;
  visualPanel.innerHTML='<form id="visualForm"><p>Personalize as cores e a aparência da imagem de fundo da vitrine.</p><div class="form-grid"><label>Cor de fundo da página<input id="visualPageColor" type="color"></label><label>Cor dos textos do topo<input id="visualHeroText" type="color"></label><label>Cor dos textos da vitrine<input id="visualSectionText" type="color"></label><label>Cor dos textos dos produtos<input id="visualProductText" type="color"></label><label>Cor dos textos do rodapé<input id="visualFooterText" type="color"></label><label>Cor do texto do endereço e telefone<input id="visualFooterContactTextColor" type="color"></label><label>Cor da sombra grossa do endereço e telefone<input id="visualFooterShadowColor" type="color"></label><label>Cor dos botões<input id="visualButtonColor" type="color"></label><label class="wide"><input id="visualCartEnabled" type="checkbox"> Exibir carrinho e permitir abrir produtos e serviços</label><label class="wide">Imagem de fundo<input id="visualBackgroundImage" type="file" accept="image/*"></label><label class="wide">Transparência <span id="visualOpacityValue">35%</span><input id="visualBackgroundOpacity" type="range" min="0" max="100" value="35"></label></div><button type="button" id="removeVisualBackground" class="text-button">Remover imagem</button><div class="form-actions"><button type="button" id="resetVisual" class="text-button">Voltar ao normal</button><button class="primary-button">Salvar visual <span>✓</span></button></div></form>';
  $('#panel-security').before(visualPanel);
  const audioTab=document.createElement('button');audioTab.type='button';audioTab.className='tab';audioTab.dataset.tab='audio';audioTab.textContent='Áudio';$('.admin-tabs').append(audioTab);
  const audioPanel=document.createElement('section');audioPanel.className='admin-panel';audioPanel.id='panel-audio';audioPanel.hidden=true;
  audioPanel.innerHTML='<div class="audio-admin-view"><section class="audio-admin-card"><h3>Recado de voz</h3><p>Grave um recado, escute a prévia e depois salve. Ele será reproduzido ao abrir a vitrine.</p><div class="audio-admin-actions"><button id="recordDailyAudio" class="primary-button" type="button">Gravar recado</button><button id="stopDailyAudioRecording" class="text-button" type="button" disabled>Parar gravação</button><input id="dailyAudioFile" type="file" accept="audio/*" hidden><button id="chooseDailyAudio" class="text-button" type="button">Escolher áudio</button></div><audio id="dailyAudioPreview" controls hidden></audio><audio id="savedDailyAudio" controls preload="none" hidden></audio><div class="audio-admin-actions"><button id="saveDailyAudio" class="primary-button" type="button" disabled>Salvar recado no Google Drive</button><button id="deleteDailyAudio" class="text-button" type="button" hidden>Apagar recado</button></div><p id="dailyAudioStatus" class="audio-admin-status" role="status" aria-live="polite"></p></section><section class="audio-admin-card"><h3>Música de fundo</h3><p>Adicione até 4 músicas. Elas tocam em sequência com volume baixo de 1%. Os arquivos ficam numa pasta de áudio separada das fotos.</p><label>Escolher música<input id="backgroundMusicFile" type="file" accept="audio/*"></label><audio id="backgroundMusicPreview" controls hidden></audio><div class="audio-admin-actions"><button id="saveBackgroundMusic" class="primary-button" type="button" disabled>Adicionar música ao Google Drive</button></div><p id="backgroundMusicStatus" class="audio-admin-status" role="status" aria-live="polite"></p><h4 class="background-music-list-title">Músicas salvas</h4><div id="backgroundMusicSavedList" class="background-music-saved-list" aria-live="polite"></div></section></div>';
  $('#panel-security').after(audioPanel);
  let audioLibrary={voice:null,music:[]},audioRecorder=null,audioRecordingChunks=[],selectedVoiceFile=null,selectedMusicFile=null;
  const audioDataCache=new Map();let backgroundMusicIndex=0,resumeMusicWhenVisible=false,musicNeedsLoad=false;
  const voicePreview=$('#dailyAudioPreview'),musicPreview=$('#backgroundMusicPreview'),dailyPlayback=$('#dailyAudio'),musicPlayback=$('#backgroundMusicAudio');
  function audioFileData(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('Não foi possível ler o arquivo de áudio.'));reader.readAsDataURL(file);});}
  function setAudioPreview(player,file){if(player.dataset.previewUrl)URL.revokeObjectURL(player.dataset.previewUrl);player.dataset.previewUrl=URL.createObjectURL(file);player.src=player.dataset.previewUrl;player.hidden=false;}
  async function getSavedAudioData(item){if(audioDataCache.has(item.id))return audioDataCache.get(item.id);const response=await fetch(catalogEndpoint('audioFile',{fileId:item.id}),{cache:'no-store'});if(!response.ok)throw new Error('Não foi possível carregar o áudio.');const data=await response.json();if(!data.dataUrl)throw new Error(data.error||'Áudio indisponível.');audioDataCache.set(item.id,data.dataUrl);return data.dataUrl;}
  function configureSavedAudioPlayer(player,item){if(player.dataset.boundAudioId===item.id)return;player.dataset.boundAudioId=item.id;player.addEventListener('play',async()=>{if(player.dataset.audioReady==='true')return;player.pause();try{player.src=await getSavedAudioData(item);player.dataset.audioReady='true';await player.play();}catch(error){player.title=error.message||'Áudio indisponível.';}},{once:true});}
  function updateAudioPlaybackButtons(){const voiceButton=$('#dailyAudioPlay'),musicButton=$('#backgroundMusicPlay');voiceButton.hidden=!audioLibrary.voice;musicButton.hidden=true;}
  async function playBackgroundTrack(index=0){const button=$('#backgroundMusicPlay');button.hidden=true;if(!audioLibrary.music.length){musicPlayback.pause();musicPlayback.removeAttribute('src');resumeMusicWhenVisible=false;musicNeedsLoad=false;return;}backgroundMusicIndex=((index%audioLibrary.music.length)+audioLibrary.music.length)%audioLibrary.music.length;if(document.hidden||(!dailyPlayback.paused&&!dailyPlayback.ended)){resumeMusicWhenVisible=true;musicNeedsLoad=true;musicPlayback.pause();return;}const item=audioLibrary.music[backgroundMusicIndex];try{musicPlayback.src=await getSavedAudioData(item);if(document.hidden||(!dailyPlayback.paused&&!dailyPlayback.ended)){resumeMusicWhenVisible=true;musicNeedsLoad=false;musicPlayback.pause();return;}musicNeedsLoad=false;resumeMusicWhenVisible=false;musicPlayback.volume=0.01;await musicPlayback.play();}catch(error){button.hidden=true;console.warn('A reprodução automática da música foi bloqueada:',error);}}
  musicPlayback.loop=false;musicPlayback.volume=0.01;musicPlayback.addEventListener('ended',()=>{if(audioLibrary.music.length)void playBackgroundTrack(backgroundMusicIndex+1);else $('#backgroundMusicPlay').hidden=true;});
  async function playDailyVoice(){if(!audioLibrary.voice)return;try{dailyPlayback.src=await getSavedAudioData(audioLibrary.voice);dailyPlayback.volume=1;await dailyPlayback.play();$('#dailyAudioPlay').hidden=true;}catch(error){$('#dailyAudioPlay').hidden=false;console.warn('A reprodução automática do recado foi bloqueada:',error);}}
  dailyPlayback.addEventListener('ended',()=>{if(audioLibrary.music.length)void playBackgroundTrack(backgroundMusicIndex);});
  function handleMusicPageVisibility(){if(document.hidden){if(!musicPlayback.paused){resumeMusicWhenVisible=true;musicNeedsLoad=false;musicPlayback.pause();}return;}if(!resumeMusicWhenVisible||!audioLibrary.music.length||(!dailyPlayback.paused&&!dailyPlayback.ended))return;if(musicNeedsLoad||!musicPlayback.src||musicPlayback.ended){void playBackgroundTrack(backgroundMusicIndex);return;}resumeMusicWhenVisible=false;musicPlayback.play().catch(error=>{resumeMusicWhenVisible=true;console.warn('Não foi possível retomar a música de fundo:',error);});}
  document.addEventListener('visibilitychange',handleMusicPageVisibility);
  window.addEventListener('pagehide',()=>{if(!musicPlayback.paused){resumeMusicWhenVisible=true;musicNeedsLoad=false;musicPlayback.pause();}});
  window.addEventListener('pageshow',handleMusicPageVisibility);
  $('#dailyAudioPlay').addEventListener('click',()=>{void playDailyVoice();if(audioLibrary.music.length)void playBackgroundTrack(backgroundMusicIndex);});
  $('#backgroundMusicPlay').addEventListener('click',()=>void playBackgroundTrack(backgroundMusicIndex));
  function renderAudioLibrary(){
    const voiceStatus=$('#dailyAudioStatus'),musicList=$('#backgroundMusicSavedList');
    $('#deleteDailyAudio').hidden=!audioLibrary.voice;
    if(audioLibrary.voice){voiceStatus.textContent='Recado salvo: '+audioLibrary.voice.name;const saved=$('#savedDailyAudio');if(saved){saved.removeAttribute('src');saved.dataset.audioReady='false';saved.hidden=false;configureSavedAudioPlayer(saved,audioLibrary.voice);}}
    else{voiceStatus.textContent='Nenhum recado salvo.';const saved=$('#savedDailyAudio');if(saved){saved.removeAttribute('src');saved.hidden=true;}}
    $('#saveBackgroundMusic').disabled=!selectedMusicFile||audioLibrary.music.length>=4;
    $('#backgroundMusicStatus').textContent=audioLibrary.music.length+'/4 músicas salvas.';
    musicList.innerHTML=audioLibrary.music.length?audioLibrary.music.map(item=>`<div class="background-music-saved-item"><span>${esc(item.name)}</span><button type="button" class="background-music-delete" data-delete-audio="${esc(item.id)}" aria-label="Apagar ${esc(item.name)}" title="Apagar música">×</button></div>`).join(''):'<p class="background-music-empty">Nenhuma música salva.</p>';
    musicList.querySelectorAll('[data-delete-audio]').forEach(button=>{const item=audioLibrary.music.find(entry=>entry.id===button.dataset.deleteAudio);if(!item)return;const player=document.createElement('audio');player.controls=true;player.preload='none';player.setAttribute('aria-label','Ouvir '+item.name);button.closest('.background-music-saved-item').append(player);configureSavedAudioPlayer(player,item);});
    updateAudioPlaybackButtons();
  }
  async function refreshAudioLibrary(playOnOpen=false){
    const response=await fetch(catalogEndpoint('audioList'),{cache:'no-store'});if(!response.ok)throw new Error('Não foi possível consultar os áudios do Google Drive.');const data=await response.json();if(data.error)throw new Error(data.error);audioLibrary={voice:data.voice||null,music:Array.isArray(data.music)?data.music:[]};renderAudioLibrary();if(playOnOpen){if(audioLibrary.music.length)void playBackgroundTrack(0);if(audioLibrary.voice)void playDailyVoice();else if(audioLibrary.music.length)$('#backgroundMusicPlay').hidden=true;}
  }
  async function saveAudioToDrive(kind,file){
    if(!file)throw new Error('Escolha ou grave um áudio antes de salvar.');
    const data=await audioFileData(file),revision='audio_'+Date.now()+'_'+Math.random().toString(36).slice(2);
    await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'saveAudio',kind,name:file.name|| (kind==='voice'?'Recado de voz':'Música de fundo'),data,revision})});
    for(let attempt=0;attempt<90;attempt++){const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});if(!response.ok)throw new Error('Não foi possível confirmar o salvamento.');const result=await response.json();if(result.status==='ok')return result.audio;if(result.status==='error'||result.status==='invalid')throw new Error(result.message||'Falha ao salvar áudio.');await new Promise(resolve=>setTimeout(resolve,1000));}
    throw new Error('O Google Drive demorou para confirmar o áudio.');
  }
  async function removeSavedAudio(fileId){const revision='audio_'+Date.now()+'_'+Math.random().toString(36).slice(2);await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'deleteAudio',fileId,revision})});for(let attempt=0;attempt<60;attempt++){const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});if(!response.ok)throw new Error('Não foi possível confirmar a exclusão.');const result=await response.json();if(result.status==='ok')return true;if(result.status==='error'||result.status==='invalid')throw new Error(result.message||'Falha ao apagar áudio.');await new Promise(resolve=>setTimeout(resolve,1000));}throw new Error('O Google Drive demorou para confirmar a exclusão.');}
  audioTab.addEventListener('click',()=>{void refreshAudioLibrary().catch(error=>{$('#dailyAudioStatus').textContent=error.message;});});
  $('#chooseDailyAudio').addEventListener('click',()=>$('#dailyAudioFile').click());
  $('#dailyAudioFile').addEventListener('change',event=>{selectedVoiceFile=event.target.files?.[0]||null;if(selectedVoiceFile){setAudioPreview(voicePreview,selectedVoiceFile);$('#saveDailyAudio').disabled=false;$('#dailyAudioStatus').textContent='Prévia pronta. Ouça antes de salvar.';}});
  $('#recordDailyAudio').addEventListener('click',async()=>{const resumeMusicAfterRecording=!musicPlayback.paused;musicPlayback.pause();try{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw new Error('A gravação não é compatível com este navegador.');const stream=await navigator.mediaDevices.getUserMedia({audio:true});audioRecordingChunks=[];audioRecorder=new MediaRecorder(stream);audioRecorder.addEventListener('dataavailable',event=>{if(event.data?.size)audioRecordingChunks.push(event.data);});audioRecorder.addEventListener('stop',()=>{stream.getTracks().forEach(track=>track.stop());const type=audioRecorder.mimeType||audioRecordingChunks[0]?.type||'audio/webm';selectedVoiceFile=new File([new Blob(audioRecordingChunks,{type})],'Recado de voz.'+(type.includes('mp4')?'m4a':'webm'),{type});setAudioPreview(voicePreview,selectedVoiceFile);$('#saveDailyAudio').disabled=false;$('#recordDailyAudio').disabled=false;$('#stopDailyAudioRecording').disabled=true;$('#dailyAudioStatus').textContent='Gravação pronta. Ouça a prévia antes de salvar.';if(resumeMusicAfterRecording)void playBackgroundTrack(backgroundMusicIndex);});audioRecorder.start(1000);$('#recordDailyAudio').disabled=true;$('#stopDailyAudioRecording').disabled=false;$('#dailyAudioStatus').textContent='Gravando… A música de fundo está pausada.';}catch(error){if(resumeMusicAfterRecording)void playBackgroundTrack(backgroundMusicIndex);$('#dailyAudioStatus').textContent=error.message||'Não foi possível iniciar a gravação.';}});
  $('#stopDailyAudioRecording').addEventListener('click',()=>{if(audioRecorder?.state==='recording')audioRecorder.stop();});
  $('#saveDailyAudio').addEventListener('click',async()=>{const button=$('#saveDailyAudio');button.disabled=true;$('#dailyAudioStatus').textContent='Enviando recado para o Google Drive…';try{await saveAudioToDrive('voice',selectedVoiceFile);selectedVoiceFile=null;$('#dailyAudioFile').value='';await refreshAudioLibrary();$('#dailyAudioStatus').textContent='Recado salvo no Google Drive.';}catch(error){$('#dailyAudioStatus').textContent=error.message||'Não foi possível salvar o recado.';button.disabled=!selectedVoiceFile;}});
  $('#backgroundMusicFile').addEventListener('change',event=>{selectedMusicFile=event.target.files?.[0]||null;if(selectedMusicFile){setAudioPreview(musicPreview,selectedMusicFile);$('#saveBackgroundMusic').disabled=audioLibrary.music.length>=4;$('#backgroundMusicStatus').textContent='Prévia pronta. Ouça antes de adicionar.';}});
  $('#saveBackgroundMusic').addEventListener('click',async()=>{const button=$('#saveBackgroundMusic');button.disabled=true;$('#backgroundMusicStatus').textContent='Enviando música para o Google Drive…';try{await saveAudioToDrive('music',selectedMusicFile);selectedMusicFile=null;$('#backgroundMusicFile').value='';await refreshAudioLibrary();$('#backgroundMusicStatus').textContent='Música adicionada ao Google Drive.';}catch(error){$('#backgroundMusicStatus').textContent=error.message||'Não foi possível salvar a música.';button.disabled=!selectedMusicFile||audioLibrary.music.length>=4;}});
  $('#deleteDailyAudio').addEventListener('click',async()=>{if(!audioLibrary.voice)return;const password=await requestPassword('Digite a senha da área restrita para apagar o recado de voz.');if(password===null)return;try{await removeSavedAudio(audioLibrary.voice.id);audioDataCache.delete(audioLibrary.voice.id);await refreshAudioLibrary();$('#dailyAudioStatus').textContent='Recado apagado do Google Drive.';}catch(error){$('#dailyAudioStatus').textContent=error.message||'Não foi possível apagar o recado.';}});
  $('#backgroundMusicSavedList').addEventListener('click',async event=>{const button=event.target.closest('[data-delete-audio]');if(!button)return;const item=audioLibrary.music.find(entry=>entry.id===button.dataset.deleteAudio);if(!item)return;const password=await requestPassword(`Digite a senha da área restrita para apagar “${item.name}”.`);if(password===null)return;try{await removeSavedAudio(item.id);audioDataCache.delete(item.id);await refreshAudioLibrary();}catch(error){$('#backgroundMusicStatus').textContent=error.message||'Não foi possível apagar a música.';}});
  const configButton=document.createElement('button');configButton.type='button';configButton.className='tab';configButton.dataset.tab='config';configButton.textContent='Config';$('.admin-tabs').append(configButton);
  const configPanel=document.createElement('section');configPanel.className='admin-panel';configPanel.id='panel-config';configPanel.hidden=true;configPanel.innerHTML='<form id="configForm"><p>Configure os textos exibidos nas seções da vitrine.</p><div class="form-grid"><label class="wide">Título do cardápio na tela inicial<input id="configMenuTitle" type="text" maxlength="60" placeholder="Ex.: Nosso cardápio"></label><label class="wide"><input id="configMenuTitleHidden" type="checkbox"> Ocultar “Nosso cardápio” na tela inicial</label><label class="wide">Texto superior do cardápio<input id="configMenuEyebrow" type="text" maxlength="60" placeholder="Ex.: PIZZAS ARTESANAIS"></label><label class="wide"><input id="configMenuEyebrowHidden" type="checkbox"> Ocultar “PIZZAS ARTESANAIS” na tela inicial</label><label class="wide">Título da seção de especificações<input id="configSpecificationsTitle" type="text" placeholder="Ex.: Ingredientes"></label><label>Cor de fundo da página<input id="configPageColor" type="color"></label></div><div class="form-actions"><button class="primary-button">Salvar configurações <span>✓</span></button></div></form>';$('#panel-security').after(configPanel);
  configPanel.querySelector('#configSpecificationsTitle').closest('label').insertAdjacentHTML('afterend','<label class="wide"><input id="configHideReadDescription" type="checkbox"> Ocultar botão “Ouvir descrição e especificações”</label>');
  configPanel.querySelector('#configMenuEyebrowHidden').closest('label').insertAdjacentHTML('afterend','<label class="wide"><input id="configFooterSloganHidden" type="checkbox"> Ocultar “Sua ideia impressa com capricho” no rodapé</label>');
  configPanel.querySelector('#configFooterSloganHidden').closest('label').insertAdjacentHTML('beforebegin','<label class="wide"><input id="configHeroEyebrowHidden" type="checkbox"> Ocultar “TRADIÇÃO EM CADA FATIA” no topo</label>');
  configPanel.querySelector('.form-grid').insertAdjacentHTML('afterbegin','<label class="wide">Nome do aplicativo instalado<input id="configInstallAppName" type="text" maxlength="40" placeholder="Ex.: Sabor do Nordeste" required><small>Este nome será usado quando o cliente adicionar a vitrine à tela inicial.</small></label><label class="wide">Nome do botão de preferências<input id="configPreferenceButtonLabel" type="text" maxlength="60" placeholder="Ex.: Personalizar este produto ou serviço"><small>Este botão permite ao cliente informar o que não quer ou o que gostaria de substituir.</small></label>');
  const menuTitleLabel=configPanel.querySelector('#configMenuTitle').closest('label');
  const menuTitleHiddenLabel=configPanel.querySelector('#configMenuTitleHidden').closest('label');
  const menuTitleRow=document.createElement('div');menuTitleRow.className='wide config-title-row';
  menuTitleLabel.before(menuTitleRow);menuTitleRow.append(menuTitleLabel,menuTitleHiddenLabel);
  menuTitleHiddenLabel.classList.add('config-inline-toggle');
  const menuEyebrowLabel=configPanel.querySelector('#configMenuEyebrow').closest('label');
  const menuEyebrowHiddenLabel=configPanel.querySelector('#configMenuEyebrowHidden').closest('label');
  const menuEyebrowRow=document.createElement('div');menuEyebrowRow.className='wide config-title-row';
  menuEyebrowLabel.before(menuEyebrowRow);menuEyebrowRow.append(menuEyebrowLabel,menuEyebrowHiddenLabel);
  menuEyebrowHiddenLabel.classList.add('config-inline-toggle');
  $('#configInstallAppName').value=installAppName;
  configPanel.querySelector('.form-grid').append(visualPanel.querySelector('#visualCartEnabled').closest('label'));
  configPanel.querySelector('.form-grid').append($('#identityForm #editMapsUrl').closest('label'));
  const heroImageLabel=$('#editHeroImage').closest('label');
   const heroPositionLabel=heroPositionControl;
  const visualImageLabel=visualPanel.querySelector('#visualBackgroundImage').closest('label');
  configPanel.querySelector('.form-grid').append(heroImageLabel,heroPositionLabel);
  configPanel.querySelector('.form-actions').before($('#removeHeroImage'));
  configPanel.querySelector('.form-actions').before($('#removeVisualBackground'));
  const configSubnav=document.createElement('div');configSubnav.className='config-subtabs';configSubnav.setAttribute('role','tablist');
  const protectedConfigViews=new Set(['hero','integrations','storage','more','information']);
  const configSections=[['brand','Marca'],['hero','Imagem do topo'],['categories','Categorias'],['social','Redes sociais'],['integrations','Integrações'],['storage','Contas Google Drive'],['more','Outras opções'],['information','Informação']];
  configSubnav.innerHTML=configSections.map(([id,title],index)=>`<button type="button" class="config-subtab${index===0?' active':''}" role="tab" aria-selected="${index===0}" data-config-view="${id}"${protectedConfigViews.has(id)?' hidden':''}>${title}</button>`).join('')+'<button type="button" class="config-subtab config-lock-tab" data-config-unlock aria-pressed="false">🔒 Cadeado</button>';
  const configViews=Object.fromEntries(configSections.map(([id],index)=>{const panel=document.createElement('div');panel.className='config-view form-grid';panel.dataset.configViewPanel=id;panel.hidden=index!==0;return[id,panel];}));
  configViews.information.innerHTML='<form id="informationForm"><p>Informações privadas do proprietário.</p><label>Anotações<textarea id="ownerNotes" rows="4" placeholder="Anotações privadas"></textarea></label><label>E-mail<input id="ownerEmail" type="email" autocomplete="off" placeholder="seu@email.com"></label><label>Endereço do GitHub<input id="ownerGithub" type="url" inputmode="url" autocomplete="off" placeholder="https://github.com/usuario"></label><label>URL script<input id="ownerScriptUrl" type="url" inputmode="url" autocomplete="off" placeholder="https://..."></label><label>Senhas<input id="ownerSecrets" type="password" autocomplete="new-password" placeholder="Senhas privadas"></label><button id="toggleOwnerSecrets" class="text-button" type="button" aria-pressed="false">Mostrar senhas</button><div class="form-actions"><button class="primary-button" type="submit">Salvar informações <span>✓</span></button></div></form>';
  const configBrandView=configViews.brand;const configMoreView=configViews.more;
  const configFormGrid=configPanel.querySelector('.form-grid');
  configViews.social.innerHTML='<label class="wide">Instagram<input id="configInstagram" type="text" inputmode="text" placeholder="@seuperfil ou instagram.com/seuperfil"></label><label class="wide">Facebook<input id="configFacebook" type="text" inputmode="text" placeholder="@suapagina ou facebook.com/suapagina"></label><label class="wide">YouTube<input id="configYoutube" type="text" inputmode="text" placeholder="@seucanal ou youtube.com/@seucanal"></label><small class="wide">Digite a arroba ou cole o endereço do perfil. Os ícones oficiais aparecem na tela inicial quando houver um perfil salvo.</small>';
  configFormGrid.before(configSubnav);
  configFormGrid.before(configBrandView,configMoreView);
  const fieldView={configInstallAppName:'integrations',configPreferenceButtonLabel:'more',visualCartEnabled:'brand',configMenuTitle:'hero',configMenuTitleHidden:'hero',configMenuEyebrow:'hero',configMenuEyebrowHidden:'hero',configSpecificationsTitle:'more',configPageColor:'brand',configHeroEyebrowHidden:'hero',configFooterSloganHidden:'hero',configFooterAddressEnabled:'more',configFooterPhoneEnabled:'more',editHeroImage:'hero',heroPosition:'hero',editMapsUrl:'integrations'};
  configFormGrid.querySelectorAll('label').forEach(label=>{
    if(label.closest('.config-title-row'))return;
    const control=label.querySelector('input,select,textarea');
    configViews[fieldView[control?.id]||'brand'].append(label);
  });
  configViews.hero.append(menuTitleRow,menuEyebrowRow);
  heroPositionLabel.after(heroTransparencyControl);
  $('.admin-tabs [data-tab="config"]').addEventListener('click',()=>{
    const value=Math.min(100,Math.max(0,Number(business.heroTransparency)||0));
    heroTransparencyPreview=null;
    $('#heroTransparency').value=String(value);
    $('#heroTransparencyValue').textContent=`${value}%`;
    updateHeroPhoto(heroImageDraft||business.heroImage,Number($('#heroPositionX').value),Number($('#heroPosition').value),Number($('#heroZoom').value));
    updateHeroEditPreview();
  });
  configViews.hero.append($('#removeHeroImage'));
  configViews.hero.append($('#removeVisualBackground'));
  configViews.integrations.append(legacyOgControls);
  const driveAccountsPanel=document.createElement('section');
  driveAccountsPanel.className='drive-accounts wide';
  driveAccountsPanel.innerHTML='<h3>Contas Google Drive</h3><p>As novas fotos usam a conta preferida. Quando ela fica sem espaço, o sistema tenta a próxima conta ativa. Fotos antigas continuam na conta original.</p><div id="driveAccountsList" aria-live="polite"></div><label>Chave de gerenciamento<input id="driveManagerKey" type="password" autocomplete="off"></label><label>Nome da conta adicional<input id="driveAccountName" maxlength="60" placeholder="Ex.: Drive 2"></label><label>URL do aplicativo da Web da conta adicional<input id="driveAccountUrl" type="url" placeholder="https://script.google.com/macros/s/.../exec"></label><label>Chave de conexão da conta adicional<input id="driveWorkerKey" type="password" autocomplete="off"></label><button type="button" class="text-button" id="addDriveAccount">Conectar conta Google Drive</button><p id="driveAccountsNotice" role="status" aria-live="polite" hidden></p><details><summary>Como conectar outra conta</summary><ol><li>Na conta principal, atualize e publique o script.txt. Execute initializeDriveManager e copie a chave do registro.</li><li>Na conta adicional, crie um projeto Apps Script e cole o conteúdo de <a href="drive-conta-adicional.txt" target="_blank" rel="noopener">drive-conta-adicional.txt</a>.</li><li>Execute initializeDriveWorker e copie a chave do registro. Publique como aplicativo da Web executado como você.</li><li>Copie a URL publicada terminada em /exec. Preencha os campos acima e clique em Conectar conta Google Drive.</li></ol></details>';
  configViews.storage.append(driveAccountsPanel);
  function formatDriveBytes(bytes){
    if(bytes==null)return 'indisponível';
    return (bytes/1073741824).toLocaleString('pt-BR',{maximumFractionDigits:2})+' GB';
  }
  async function refreshDriveAccounts(){
    const list=driveAccountsPanel.querySelector('#driveAccountsList');
    const notice=driveAccountsPanel.querySelector('#driveAccountsNotice');
    notice.hidden=true;notice.textContent='';
    list.textContent='Consultando contas...';
    try{
      const response=await fetch(catalogEndpoint('driveAccounts'),{cache:'no-store'});
      const data=await response.json();
      if(!response.ok||!Array.isArray(data.accounts))throw new Error('Publique o script.txt atualizado no Apps Script.');
      list.replaceChildren();
      for(const account of data.accounts){
        const row=document.createElement('div');row.className='drive-account-row';
        const title=document.createElement('strong');title.textContent=account.name+(account.enabled&&data.preferred===account.id?' · Preferida':'');
        const info=document.createElement('small');
        info.textContent=!account.available?'Indisponível':(account.enabled?'Ativa':'Pausada')+' · '+formatDriveBytes(account.used)+' usados de '+formatDriveBytes(account.limit);
        row.append(title,info);
        const accountActions=[...(account.enabled?[['Usar primeiro','prefer']]:[]),[account.enabled?'Pausar novos envios':'Pausada · ativar envios','toggle']];
        for(const [label,operation] of accountActions){
          const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent=label;
          if(operation==='toggle'){button.classList.add('drive-account-toggle',account.enabled?'is-active':'is-paused');button.setAttribute('aria-pressed',String(account.enabled));}
          button.addEventListener('click',()=>changeDriveAccount(operation,{accountId:account.id}));
          row.append(button);
        }
        list.append(row);
      }
    }catch(error){list.textContent='';notice.hidden=false;notice.textContent=error.message||'Falha ao consultar contas.';}
  }
  async function changeDriveAccount(operation,fields={}){
    const notice=driveAccountsPanel.querySelector('#driveAccountsNotice');
    const managerKeyInput=driveAccountsPanel.querySelector('#driveManagerKey');
    let managerKey=managerKeyInput.value.trim();
    notice.hidden=false;
    if(!managerKey){managerKey=window.prompt('Digite a chave de gerenciamento do Google Drive criada no Apps Script principal.');if(managerKey===null){notice.textContent='Ação cancelada.';return;}managerKey=managerKey.trim();}
    if(!managerKey){notice.textContent='A chave de gerenciamento não pode ficar vazia.';return;}
    managerKeyInput.value=managerKey;
    notice.textContent='Salvando conexão...';
    try{
      const revision='drive_'+Date.now()+'_'+Math.random().toString(36).slice(2);
      await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({action:'manageDriveAccount',operation,revision,managerKey,...fields})});
      let result;
      for(let i=0;i<60;i++){
        const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});
        result=await response.json();
        if(result.status!=='pending')break;
        await new Promise(resolve=>setTimeout(resolve,1500));
      }
      if(result?.status!=='ok')throw new Error(result?.message||'Não foi possível confirmar a conexão.');
      driveAccountsPanel.querySelector('#driveWorkerKey').value='';
      notice.textContent='Configuração salva.';
      await refreshDriveAccounts();
    }catch(error){notice.textContent=error.message||'Falha ao conectar conta.';}
  }
  driveAccountsPanel.querySelector('#addDriveAccount').addEventListener('click',()=>changeDriveAccount('add',{
    name:driveAccountsPanel.querySelector('#driveAccountName').value,
    url:driveAccountsPanel.querySelector('#driveAccountUrl').value,
    workerKey:driveAccountsPanel.querySelector('#driveWorkerKey').value
  }));
  configPanel.querySelector('.form-actions').before(...Object.values(configViews));
  let protectedConfigOpen=false;
  const configLockTab=configSubnav.querySelector('[data-config-unlock]');
  function closeProtectedConfig(){
    protectedConfigOpen=false;
    configSubnav.querySelectorAll('[data-config-view]').forEach(tab=>{tab.hidden=protectedConfigViews.has(tab.dataset.configView);});
    configLockTab.textContent='🔒 Cadeado';
    configLockTab.setAttribute('aria-pressed','false');
    $('#informationForm').reset();$('#ownerSecrets').type='password';$('#toggleOwnerSecrets').textContent='Mostrar senhas';$('#toggleOwnerSecrets').setAttribute('aria-pressed','false');
    const activeView=configSubnav.querySelector('[data-config-view].active')?.dataset.configView;
    if(protectedConfigViews.has(activeView))configSubnav.querySelector('[data-config-view="brand"]').click();
  }
  configLockTab.addEventListener('click',()=>{
    if(protectedConfigOpen){closeProtectedConfig();return;}
    const enteredPassword=window.prompt('Digite a senha para abrir as configurações protegidas.');
    if(enteredPassword===null)return;
    if(enteredPassword!=='A5515'&&enteredPassword!=='*5515'){toast('Senha incorreta.');return;}
    protectedConfigOpen=true;
    configSubnav.querySelectorAll('[data-config-view]').forEach(tab=>{tab.hidden=false;});
    configLockTab.textContent='🔒 Bloquear';
    configLockTab.setAttribute('aria-pressed','true');
    configSubnav.querySelector('[data-config-view="hero"]').click();
  });
  adminDialog.addEventListener('close',closeProtectedConfig);
  const configMainActions=configPanel.querySelector('#configForm > .form-actions')||configPanel.querySelector('.form-actions');
  if(configMainActions){configMainActions.classList.add('config-main-actions');configMainActions.hidden=true;}
  configSubnav.addEventListener('click',async event=>{
    const button=event.target.closest('[data-config-view]');if(!button)return;
    if(configMainActions)configMainActions.hidden=button.dataset.configView==='brand';
    if(button.dataset.configView==='information'){let saved={};try{saved=JSON.parse(localStorage.getItem('assisOwnerInformation')||'{}');}catch(error){}if(!hasPendingSheetWrite('saveOwnerInformation'))try{const response=await fetch(catalogEndpoint('ownerInformation',{code:'*1410*'}),{cache:'no-store'});if(response.ok){const result=await response.json();if(result.available&&result.information){saved={...saved,...result.information,secrets:saved.secrets||''};localStorage.setItem('assisOwnerInformation',JSON.stringify(saved));}}}catch(error){console.error('Não foi possível carregar as informações da planilha:',error);}$('#ownerNotes').value=saved.notes||'';$('#ownerEmail').value=saved.email||'';$('#ownerGithub').value=saved.github||'';$('#ownerScriptUrl').value=saved.scriptUrl||'';$('#ownerSecrets').value=saved.secrets||'';}
    else if(!configViews.information.hidden){$('#informationForm').reset();$('#ownerSecrets').type='password';$('#toggleOwnerSecrets').textContent='Mostrar senhas';$('#toggleOwnerSecrets').setAttribute('aria-pressed','false');}
    if(button.dataset.configView==='more'||button.dataset.configView==='categories')updateCategoryActionOptions();
    if(button.dataset.configView==='storage')void refreshDriveAccounts();
    configSubnav.querySelectorAll('[data-config-view]').forEach(tab=>{const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));});
    configPanel.querySelectorAll('[data-config-view-panel]').forEach(panel=>{panel.hidden=panel.dataset.configViewPanel!==button.dataset.configView;});
  });
  $('#toggleOwnerSecrets').addEventListener('click',event=>{const input=$('#ownerSecrets');const visible=input.type==='text';input.type=visible?'password':'text';event.currentTarget.textContent=visible?'Mostrar senhas':'Ocultar senhas';event.currentTarget.setAttribute('aria-pressed',String(!visible));});
  $('#connectMaintenanceSystem').addEventListener('click',async()=>{const input=$('#maintenanceScriptUrl');const status=$('#maintenanceSystemStatus');const url=input.value.trim();if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)){status.textContent='Cole a URL publicada do Apps Script, terminada em /exec.';input.focus();return;}if(url===FIXED_API_URL){status.textContent='Essa é a URL do seu sistema principal. Use “Voltar ao meu sistema”.';return;}if(catalogSyncBusy){status.textContent='Aguarde a sincronização atual do seu sistema terminar antes de trocar.';return;}status.textContent='Verificando acesso ao sistema…';try{const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error('O Apps Script não respondeu.');const data=await response.json();if(typeof data.initialized!=='boolean')throw new Error('Essa URL não parece ser um Apps Script compatível com este catálogo.');localStorage.setItem(MAINTENANCE_API_KEY,url);localStorage.removeItem('saborNordesteCatalogPending');location.reload();}catch(error){status.textContent=error.message||'Não foi possível conectar. Confira a URL e a permissão de acesso.';}});
  $('#returnOwnSystem').addEventListener('click',()=>{localStorage.removeItem(MAINTENANCE_API_KEY);localStorage.setItem('AssisServiçoDigitaisApiUrl',FIXED_API_URL);localStorage.removeItem('saborNordesteCatalogPending');location.reload();});
  $('#informationForm').addEventListener('submit',async event=>{event.preventDefault();const information={notes:$('#ownerNotes').value,email:$('#ownerEmail').value.trim(),github:$('#ownerGithub').value.trim(),scriptUrl:$('#ownerScriptUrl').value.trim(),secrets:$('#ownerSecrets').value};try{localStorage.setItem('assisOwnerInformation',JSON.stringify(information));const saved=await syncToSheet({action:'saveOwnerInformation',information:{notes:information.notes,email:information.email,github:information.github,scriptUrl:information.scriptUrl}});if(saved)toast('Informações salvas na planilha e neste aparelho. As senhas ficam só neste aparelho.');closeOwnerPanelAfterSave();}catch(error){console.error('Não foi possível salvar as informações privadas:',error);toast('Não foi possível salvar as informações.');}});
  function fillConfigForm(){
    $('#configInstagram').value=business.socialLinks?.instagram||'';
    $('#configFacebook').value=business.socialLinks?.facebook||'';
    $('#configYoutube').value=business.socialLinks?.youtube||'';
    if(!$('#configFooterAddressEnabled'))$('#configFooterSloganHidden').closest('label').insertAdjacentHTML('afterend','<label class="wide"><input id="configFooterAddressEnabled" type="checkbox"> Exibir endereço no rodapé</label><label class="wide"><input id="configFooterPhoneEnabled" type="checkbox"> Exibir telefone no rodapé</label>');
    const footerPhoneLabel=$('#configFooterPhoneEnabled').closest('label');
    const hideReadDescriptionLabel=$('#configHideReadDescription').closest('label');
    if(footerPhoneLabel.parentElement!==configViews.more)configViews.more.append(footerPhoneLabel,hideReadDescriptionLabel);
    footerPhoneLabel.after(hideReadDescriptionLabel);
    $('#configInstallAppName').value=installAppName;
    
    $('#configMenuTitle').value=visualSettings.menuTitle??visualDefaults.menuTitle;
    $('#configMenuTitleHidden').checked=Boolean(visualSettings.menuTitleHidden);
    $('#configMenuEyebrow').value=visualSettings.menuEyebrow??visualDefaults.menuEyebrow;
    $('#configMenuEyebrowHidden').checked=Boolean(visualSettings.menuEyebrowHidden);
    $('#configFooterSloganHidden').checked=Boolean(visualSettings.footerSloganHidden);
    $('#configFooterAddressEnabled').checked=visualSettings.footerAddressEnabled!==false;
    $('#configFooterPhoneEnabled').checked=visualSettings.footerPhoneEnabled!==false;
    $('#configHeroEyebrowHidden').checked=Boolean(visualSettings.heroEyebrowHidden);
    $('#configSpecificationsTitle').value=visualSettings.specificationsTitle||visualDefaults.specificationsTitle;
    $('#configHideReadDescription').checked=Boolean(visualSettings.hideReadDescription);
    $('#configPreferenceButtonLabel').value=visualSettings.preferenceButtonLabel||'Personalizar este produto ou serviço';
    $('#configPageColor').value=visualSettings.page||visualDefaults.page;
    $('#configPageColor').style.backgroundColor=$('#configPageColor').value;
  }
  $('#configForm').addEventListener('submit',event=>{const nextAppName=$('#configInstallAppName').value.trim();if(!nextAppName){event.preventDefault();event.stopImmediatePropagation();toast('Informe o nome do aplicativo.');return;}installAppName=nextAppName;localStorage.setItem('assisInstallAppName',JSON.stringify(installAppName));applyInstallAppName();business={...business,installAppName,ogTitle:business.name,mapsUrl:$('#editMapsUrl').value.trim()};localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));applyOgPreview();renderSocialLinks();});
  $('.admin-tabs [data-tab="config"]').addEventListener('click',()=>{fillConfigForm();$('#editBusinessName').value=business.name||'';$('#editTagline').value=business.tagline||'';$('#editMapsUrl').value=business.mapsUrl||'';$('#editHeroImage').value='';heroImageDraft='';heroOverlayDraft='';heroOverlayRemoved=false;$('#visualBackgroundImage').value='';$('#heroPositionX').value=business.heroPositionX??50;$('#heroPosition').value=business.heroPosition??50;$('#heroZoom').value=business.heroZoom??100;$('#heroPositionValue').textContent=`Horizontal ${$('#heroPositionX').value}% · vertical ${$('#heroPosition').value}% · zoom ${$('#heroZoom').value}%`;updateHeroPhoto();updateHeroEditPreview();applyOgPreview();});
  visualPanel.querySelector('#visualBackgroundImage').closest('label').insertAdjacentHTML('beforebegin','<label>Fonte dos títulos<select id="visualHeadingFont"><option value="Georgia">Georgia (clássica)</option><option value="Arial">Arial (simples)</option><option value="Trebuchet MS">Trebuchet (moderna)</option><option value="Times New Roman">Times New Roman (elegante)</option></select></label><label>Fonte dos textos<select id="visualBodyFont"><option value="Arial">Arial (simples)</option><option value="Georgia">Georgia (clássica)</option><option value="Trebuchet MS">Trebuchet (moderna)</option><option value="Verdana">Verdana (ampla)</option></select></label><label class="wide">Fonte dos nomes dos produtos<select id="visualProductFont"><option value="Georgia">Georgia (clássica)</option><option value="Arial">Arial (simples)</option><option value="Trebuchet MS">Trebuchet (moderna)</option><option value="Times New Roman">Times New Roman (elegante)</option></select></label><label class="wide">Fonte 3D do endereço e telefone<select id="visualFooterContactFont"><option value="Georgia">Georgia (clássica)</option><option value="Arial Black">Arial Black (forte)</option><option value="Impact">Impact (marcante)</option><option value="Trebuchet MS">Trebuchet (moderna)</option><option value="Times New Roman">Times New Roman (elegante)</option></select></label>');
  function applyVisualSettings(){const root=document.documentElement;root.style.setProperty('--price-badge-background',visualSettings.priceBadgeBackground||'#244637');root.style.setProperty('--price-badge-text',visualSettings.priceBadgeText||'#ffffff');root.style.setProperty('--visual-hero-text-border',visualSettings.heroTextBorder||visualDefaults.heroTextBorder);root.style.setProperty('--visual-hero-text-border-width',Math.min(6,Math.max(0,Number(visualSettings.heroTextBorderWidth??1)))+'px');root.style.setProperty('--hero-text-x',String(Math.min(100,Math.max(0,Number(visualSettings.heroTextX??0)))/100));root.style.setProperty('--hero-text-y',String(Math.min(100,Math.max(0,Number(visualSettings.heroTextY??100)))/100));$('#cartLaunch').hidden=visualSettings.cartEnabled===false;root.style.setProperty('--visual-page',visualSettings.page);root.style.setProperty('--visual-hero-text',visualSettings.heroText);root.style.setProperty('--visual-section-text',visualSettings.sectionText);root.style.setProperty('--visual-product-text',visualSettings.productText);root.style.setProperty('--visual-footer-text',visualSettings.footerText);root.style.setProperty('--footer-contact-text-color',visualSettings.footerContactTextColor||visualDefaults.footerContactTextColor);root.style.setProperty('--footer-shadow-color',visualSettings.footerShadowColor||visualDefaults.footerShadowColor);root.style.setProperty('--footer-contact-font',`"${visualSettings.footerContactFont||visualDefaults.footerContactFont}"`);root.style.setProperty('--visual-button',visualSettings.button);root.style.setProperty('--visual-heading-font',`"${visualSettings.headingFont||visualDefaults.headingFont}",serif`);root.style.setProperty('--visual-body-font',`"${visualSettings.bodyFont||visualDefaults.bodyFont}",sans-serif`);root.style.setProperty('--visual-product-font',`"${visualSettings.productFont||visualDefaults.productFont}",serif`);root.style.setProperty('--visual-background',visualSettings.backgroundImage?`url("${visualSettings.backgroundImage}")`:'none');root.style.setProperty('--visual-opacity',String(Number(visualSettings.opacity)/100));root.style.setProperty('--visual-bg-x',`${visualSettings.bgX}%`);root.style.setProperty('--visual-bg-y',`${visualSettings.bgY}%`);root.style.setProperty('--visual-bg-size',`${visualSettings.bgSize}%`);const menuTitleEl=$('.section-heading h2');if(menuTitleEl){menuTitleEl.textContent=String(visualSettings.menuTitle??visualDefaults.menuTitle).trim()||visualDefaults.menuTitle;menuTitleEl.hidden=Boolean(visualSettings.menuTitleHidden);}const menuEyebrowEl=$('.section-heading .eyebrow.dark');if(menuEyebrowEl){menuEyebrowEl.textContent=String(visualSettings.menuEyebrow??visualDefaults.menuEyebrow).trim()||visualDefaults.menuEyebrow;menuEyebrowEl.hidden=Boolean(visualSettings.menuEyebrowHidden);}const title=String(visualSettings.specificationsTitle||visualDefaults.specificationsTitle).trim()||visualDefaults.specificationsTitle;$('#detailIngredients').closest('.ingredients').querySelector('span').textContent=title.toLocaleUpperCase('pt-BR');$('#dishIngredients').closest('label').firstChild.textContent=title;const prefButton=$('#preferenceToggle');if(prefButton.getAttribute('aria-expanded')!=='true')prefButton.textContent=`＋ ${String(visualSettings.preferenceButtonLabel||'Personalizar este produto ou serviço').trim()||'Personalizar este produto ou serviço'}`;}
  function applyFooterSloganSetting(){const slogan=$('#footerSlogan');if(slogan)slogan.hidden=Boolean(visualSettings.footerSloganHidden);const heroEyebrow=$('.hero .eyebrow');if(heroEyebrow)heroEyebrow.hidden=Boolean(visualSettings.heroEyebrowHidden);}
  function updateVisualPreview(){applyVisualSettings();applyFooterSloganSetting();}
  function fillVisualForm(){const priceText=$('#visualPriceBadgeText');if(priceText){priceText.value=visualSettings.priceBadgeText||'#ffffff';priceText.style.backgroundColor=priceText.value;}const priceInput=$('#visualPriceBadgeBackground');if(priceInput){priceInput.value=visualSettings.priceBadgeBackground||'#244637';priceInput.style.backgroundColor=priceInput.value;}fillHeroTextPositions();fillHeroBorderWidth();const border=$('#heroTextBorder');border.value=visualSettings.heroTextBorder||visualDefaults.heroTextBorder;border.style.backgroundColor=border.value;for(const [id,key] of [['visualPageColor','page'],['visualHeroText','heroText'],['visualSectionText','sectionText'],['visualProductText','productText'],['visualFooterText','footerText'],['visualFooterContactTextColor','footerContactTextColor'],['visualFooterShadowColor','footerShadowColor'],['visualButtonColor','button']]){const input=$(`#${id}`);input.value=visualSettings[key]||visualDefaults[key];input.style.backgroundColor=input.value;}$('#visualFooterContactFont').value=visualSettings.footerContactFont||visualDefaults.footerContactFont;$('#visualCartEnabled').checked=visualSettings.cartEnabled!==false;$('#visualBackgroundOpacity').value=visualSettings.opacity;$('#visualOpacityValue').textContent=`${visualSettings.opacity}%`;$('#visualBackgroundImage').value='';updateVisualPreview();}
  fillConfigForm();
  $('#configPageColor').addEventListener('input',event=>{event.target.style.backgroundColor=event.target.value;});
  const pageColorOptions=[['Creme','#f4ead8'],['Areia','#e9dfca'],['Baunilha','#fff4dc'],['Pêssego','#f7dfd0'],['Rosa claro','#f4dfe3'],['Lavanda','#e8e0f2'],['Azul céu','#dcebf3'],['Azul petróleo','#d6e5e3'],['Menta','#dcebdd'],['Sálvia','#dfe5d5'],['Verde oliva','#e7e5cf'],['Cinza claro','#e8e8e5'],['Carvão','#343a3d'],['Vinho','#4a2632']];
  const pageColorPalette=pageColorOptions.map(([name,color])=>`<button type="button" class="page-color-swatch" data-page-color="${color}" title="${name}" aria-label="${name}" style="--swatch:${color}"></button>`).join('');
  for(const id of ['visualPageColor','configPageColor']){$(`#${id}`).insertAdjacentHTML('afterend',`<span class="page-color-options-label">Opções de cor</span><div class="page-color-options" aria-label="Cores prontas">${pageColorPalette}</div>`);}
  document.addEventListener('click',event=>{const swatch=event.target.closest('.page-color-swatch');if(!swatch)return;const color=swatch.dataset.pageColor;const panel=swatch.closest('.admin-panel');const input=panel.querySelector('#visualPageColor, #configPageColor');input.value=color;input.style.backgroundColor=color;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});
  const updateConfigPreview = () => {
    visualSettings.menuTitle=$('#configMenuTitle').value.trim()||visualDefaults.menuTitle;
    visualSettings.menuTitleHidden=$('#configMenuTitleHidden').checked;
    visualSettings.menuEyebrow=$('#configMenuEyebrow').value.trim()||visualDefaults.menuEyebrow;
    visualSettings.menuEyebrowHidden=$('#configMenuEyebrowHidden').checked;
    visualSettings.footerSloganHidden=$('#configFooterSloganHidden').checked;
    visualSettings.footerAddressEnabled=$('#configFooterAddressEnabled').checked;
    visualSettings.footerPhoneEnabled=$('#configFooterPhoneEnabled').checked;
    visualSettings.heroEyebrowHidden=$('#configHeroEyebrowHidden').checked;
    visualSettings.specificationsTitle=$('#configSpecificationsTitle').value.trim()||visualDefaults.specificationsTitle;
    visualSettings.preferenceButtonLabel=$('#configPreferenceButtonLabel').value.trim()||'Personalizar este produto ou serviço';
    visualSettings.hideReadDescription=$('#configHideReadDescription').checked;
    $('#readDescription').hidden=visualSettings.hideReadDescription||!($('#detailDescription').textContent.trim()||$('#detailIngredients').textContent.trim());
    visualSettings.page=$('#configPageColor').value||visualDefaults.page;
    applyVisualSettings(); applyFooterSloganSetting(); render(); persistVisualSettings();
  };
  configPanel.querySelectorAll('#configMenuTitle,#configMenuTitleHidden,#configMenuEyebrow,#configMenuEyebrowHidden,#configFooterSloganHidden,#configFooterAddressEnabled,#configFooterPhoneEnabled,#configHeroEyebrowHidden,#configSpecificationsTitle,#configHideReadDescription,#configPreferenceButtonLabel,#configPageColor').forEach(input=>input.addEventListener(input.type==='checkbox'||input.type==='color'?'change':'input',updateConfigPreview));
  $('#configForm').addEventListener('submit',()=>{visualSettings.footerSloganHidden=$('#configFooterSloganHidden').checked;visualSettings.heroEyebrowHidden=$('#configHeroEyebrowHidden').checked;});
  $('#configForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const returnToHero=heroImageEditPending||$('#editBusinessName').value.trim()!==business.name||$('#editTagline').value.trim()!==business.tagline;
    visualSettings.menuTitle=$('#configMenuTitle').value.trim()||visualDefaults.menuTitle;
    visualSettings.menuTitleHidden=$('#configMenuTitleHidden').checked;
    visualSettings.menuEyebrow=$('#configMenuEyebrow').value.trim()||visualDefaults.menuEyebrow;
    visualSettings.menuEyebrowHidden=$('#configMenuEyebrowHidden').checked;
    visualSettings.specificationsTitle=$('#configSpecificationsTitle').value.trim()||visualDefaults.specificationsTitle;
    visualSettings.preferenceButtonLabel=$('#configPreferenceButtonLabel').value.trim()||'Personalizar este produto ou serviço';
    visualSettings.page=$('#configPageColor').value||visualDefaults.page;
    const heroFile=$('#editHeroImage').files[0],backgroundFile=$('#visualBackgroundImage').files[0];
    try{
      if(backgroundFile){if(backgroundFile.size>8*1024*1024){toast('A imagem deve ter até 8 MB.');return;}visualSettings.backgroundImage=await compactImage(backgroundFile);}
      if(heroFile){if(heroFile.size>8*1024*1024){toast('A imagem deve ter até 8 MB.');return;}business={...business,heroImage:heroImageDraft||await compactImage(heroFile,1600,0.86)};heroImageDraft=business.heroImage;visualSettings.backgroundImage=business.heroImage;}
      business={...business,name:$('#editBusinessName').value.trim(),tagline:$('#editTagline').value.trim(),ogTitle:$('#editBusinessName').value.trim(),socialLinks:{instagram:$('#configInstagram').value.trim(),facebook:$('#configFacebook').value.trim(),youtube:$('#configYoutube').value.trim()},installAppName,heroPositionX:Number($('#heroPositionX').value),heroPosition:Number($('#heroPosition').value),heroZoom:Number($('#heroZoom').value),heroFit:business.heroFit||'cover',heroTransparency:Number($('#heroTransparency').value),heroOverlayImage:'',visualSettings:{...visualSettings}};
      heroOverlayDraft='';heroOverlayRemoved=false;
      localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));
      localStorage.setItem('assisVisualSettings',JSON.stringify(visualSettings));
        heroImageEditPending=false;
       applyVisualSettings();applyFooterSloganSetting();fillVisualForm();render();renderSocialLinks();
       if(returnToHero){$('#adminDialog').close();window.scrollTo({top:0,behavior:'smooth'});}
       await syncToSheet({action:'saveBusiness',business});
       closeOwnerPanelAfterSave();
    }catch(error){console.error('Não foi possível salvar as configurações:',error);toast(error.message||'Não foi possível salvar as configurações.');}
  });
  document.querySelectorAll('#panel-visual input[type="color"]').forEach(input=>input.addEventListener('input',()=>{input.style.backgroundColor=input.value;}));
  $('#panel-visual').querySelectorAll('input[type="color"],input[type="range"],select').forEach(input=>input.addEventListener('input',()=>{
    const keys={visualPageColor:'page',visualHeroText:'heroText',visualSectionText:'sectionText',visualProductText:'productText',visualFooterText:'footerText',visualFooterContactTextColor:'footerContactTextColor',visualFooterShadowColor:'footerShadowColor',visualButtonColor:'button',visualBackgroundOpacity:'opacity',visualHeadingFont:'headingFont',visualBodyFont:'bodyFont',visualProductFont:'productFont',visualFooterContactFont:'footerContactFont'};
    const key=keys[input.id]; if(!key)return;
    visualSettings[key]=key==='opacity'?Number(input.value):input.value;
    if(input.type==='color')input.style.backgroundColor=input.value;
    $('#visualOpacityValue').textContent=`${visualSettings.opacity}%`;
    updateVisualPreview(); persistVisualSettings();
    updateHeroEditPreview();
  }));
  const heroTextLabel=$('#visualHeroText').closest('label');
  heroImageLabel.after(heroTextLabel);
  const heroTextBorderLabel=document.createElement('label');
  heroTextBorderLabel.textContent='Cor da borda dos textos do topo';
  const heroTextBorderInput=document.createElement('input');
  heroTextBorderInput.type='color';
  heroTextBorderInput.id='heroTextBorder';
  heroTextBorderLabel.append(heroTextBorderInput);
  heroTextLabel.after(heroTextBorderLabel);
  heroTextBorderInput.value=visualSettings.heroTextBorder||visualDefaults.heroTextBorder;
  heroTextBorderInput.style.backgroundColor=heroTextBorderInput.value;
  heroTextBorderInput.addEventListener('input',()=>{
    visualSettings.heroTextBorder=heroTextBorderInput.value;
    heroTextBorderInput.style.backgroundColor=heroTextBorderInput.value;
    updateVisualPreview();
    persistVisualSettings();
    updateHeroEditPreview();
  });
  const heroBorderWidthLabel=document.createElement('label');
  heroBorderWidthLabel.className='hero-position-control wide';
  heroBorderWidthLabel.innerHTML='Espessura da borda dos textos do topo <span class="position-labels"><span>0 px</span><span id="heroBorderWidthValue"></span><span>6 px</span></span><input id="heroBorderWidth" type="range" min="0" max="6" step="0.5"><small>Em 0 px a borda fica invisível.</small>';
  heroTextBorderLabel.after(heroBorderWidthLabel);
  const heroBorderWidthInput=$('#heroBorderWidth');
  function fillHeroBorderWidth(){
    const width=Math.min(6,Math.max(0,Number(visualSettings.heroTextBorderWidth??visualDefaults.heroTextBorderWidth)));
    heroBorderWidthInput.value=String(width);
    $('#heroBorderWidthValue').textContent=`${width} px`;
  }
  fillHeroBorderWidth();
  heroBorderWidthInput.addEventListener('input',()=>{
    visualSettings.heroTextBorderWidth=Number(heroBorderWidthInput.value);
    $('#heroBorderWidthValue').textContent=`${heroBorderWidthInput.value} px`;
    updateVisualPreview();
    persistVisualSettings();
    updateHeroEditPreview();
  });
  const heroTextPositionControls=document.createElement('div');
  heroTextPositionControls.className='hero-text-position-controls wide';
  heroBorderWidthLabel.after(heroTextPositionControls);
  for(const [key,title,start,end] of [
    ['heroTextX','Posição horizontal dos textos','Esquerda','Direita'],
    ['heroTextY','Posição vertical dos textos','Topo','Base']
  ]){
    const label=document.createElement('label');
    label.className='hero-position-control wide';
    label.innerHTML=`${title} <span class="position-labels"><span>${start}</span><span class="text-position-value"></span><span>${end}</span></span><input type="range" min="0" max="100" step="1">`;
    heroTextPositionControls.append(label);
    const input=label.querySelector('input');
    const value=label.querySelector('.text-position-value');
    input.dataset.positionKey=key;
    const width=Math.min(100,Math.max(0,Number(visualSettings[key]??visualDefaults[key])));
    input.value=String(width);
    value.textContent=`${width}%`;
    input.addEventListener('input',()=>{
      visualSettings[key]=Number(input.value);
      value.textContent=`${input.value}%`;
      updateVisualPreview();
      persistVisualSettings();
      updateHeroEditPreview();
    });
  }
  function fillHeroTextPositions(){
    heroTextPositionControls.querySelectorAll('input').forEach(input=>{
      const key=input.dataset.positionKey;
      const value=Math.min(100,Math.max(0,Number(visualSettings[key]??visualDefaults[key])));
      input.value=String(value);
      input.closest('label').querySelector('.text-position-value').textContent=`${value}%`;
    });
  }
  applyVisualSettings();applyFooterSloganSetting();fillVisualForm();
  $('#visualCartEnabled').addEventListener('change',event=>{visualSettings.cartEnabled=event.target.checked;persistVisualSettings(true);applyVisualSettings();});
  $('#visualBackgroundOpacity').addEventListener('input',event=>{visualSettings.opacity=Number(event.target.value);$('#visualOpacityValue').textContent=`${visualSettings.opacity}%`;updateVisualPreview();persistVisualSettings();});
  $('#resetVisual').addEventListener('click',()=>queueMicrotask(fillVisualForm));
  $('#visualBackgroundImage').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>8*1024*1024){toast('A imagem deve ter até 8 MB.');event.target.value='';return;}visualSettings.backgroundImage=await compactImage(file);updateVisualPreview();}catch(error){console.error('Não foi possível carregar a imagem de fundo:',error);toast('Não foi possível carregar a imagem.');}});
  $('#visualForm').addEventListener('submit',async event=>{event.preventDefault();try{visualSettings={...visualSettings,page:$('#visualPageColor').value,heroText:$('#visualHeroText').value,sectionText:$('#visualSectionText').value,productText:$('#visualProductText').value,footerText:$('#visualFooterText').value,footerContactTextColor:$('#visualFooterContactTextColor').value,footerShadowColor:$('#visualFooterShadowColor').value,footerContactFont:$('#visualFooterContactFont').value,button:$('#visualButtonColor').value,priceBadgeBackground:$('#visualPriceBadgeBackground')?.value||visualSettings.priceBadgeBackground||'#244637',priceBadgeText:$('#visualPriceBadgeText')?.value||visualSettings.priceBadgeText||'#ffffff',opacity:Number($('#visualBackgroundOpacity').value)};localStorage.setItem('assisVisualSettings',JSON.stringify(visualSettings));business={...business,visualSettings:{...visualSettings}};applyVisualSettings();render();fillVisualForm();await syncToSheet({action:'saveBusiness',business});closeOwnerPanelAfterSave();}catch(error){console.error('Não foi possível salvar a aparência:',error);toast('Não foi possível salvar.');}});
  $('#removeVisualBackground').addEventListener('click',()=>{visualSettings.backgroundImage='';applyVisualSettings();localStorage.setItem('assisVisualSettings',JSON.stringify(visualSettings));fillVisualForm();persistVisualSettings(true);toast('Imagem de fundo removida.');});
  $('#resetVisual').addEventListener('click',()=>{visualSettings={...visualDefaults,backgroundImage:business.heroImage||''};applyVisualSettings();applyFooterSloganSetting();localStorage.setItem('assisVisualSettings',JSON.stringify(visualSettings));fillVisualForm();persistVisualSettings(true);toast('Aparência original restaurada.');});
  document.querySelectorAll('.tab').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.tab==='config'){pendingConfigAccess=true;$('#loginError').textContent='';$('#ownerPassword').value='';$('#loginDialog').showModal();setTimeout(()=>$('#ownerPassword').focus(),50);return;}document.querySelectorAll('.tab').forEach(tab=>tab.classList.toggle('active',tab===button));document.querySelectorAll('.admin-panel').forEach(panel=>{if(panel.id!=='panel-affiliates')panel.hidden=panel.id!==`panel-${button.dataset.tab}`;});if(button.dataset.tab==='visual')fillVisualForm();if(button.dataset.tab==='identity'){ $('#editBusinessName').value=business.name;$('#editTagline').value=business.tagline;$('#editAddress').value=business.address||'';$('#editMapsUrl').value=business.mapsUrl||'';$('#editWhatsapp').value=business.whatsapp||'';$('#editDeliveryImageEnabled').checked=business.deliveryImageEnabled===true;deliveryImageDraft='';$('#editDeliveryImage').value='';$('#editDeliveryImagePreview').src=business.deliveryImage||'entrega.png';$('#editDeliveryFee').value=business.deliveryFee??0;$('#editHeroImage').value='';$('#heroPositionX').value=business.heroPositionX??50;$('#heroPosition').value=business.heroPosition??50;$('#heroZoom').value=business.heroZoom??100;$('#heroPositionValue').textContent=`Horizontal ${$('#heroPositionX').value}% · vertical ${$('#heroPosition').value}% · zoom ${$('#heroZoom').value}%`;updateHeroEditPreview();}if(button.dataset.tab==='hours'){renderWeeklyHours();renderSpecialHours();}}));
  $('#ogImagePreview')?.addEventListener('error', () => {
    $('#ogPreviewEmpty').hidden = false;
    $('#ogPreviewEmpty').textContent = 'Não foi possível carregar esta imagem. Confira o endereço público.';
    $('#ogImagePreview').hidden = true;
  });
  $('#ogImagePreview')?.addEventListener('load', () => {
    $('#ogImagePreview').hidden = false;
    $('#ogPreviewEmpty').hidden = true;
  });
  $('#dishForm').addEventListener('invalid',event=>{const field=event.target;const message=field.validationMessage||'Confira os campos obrigatórios do produto.';showDishNotice(message);toast(message);},true);
  function showDishNotice(message,kind="error"){
    const notice=$('#dishSaveNotice');
    notice.textContent=message;notice.dataset.kind=kind;notice.hidden=false;
  }
  $('#generateDishAd').addEventListener('click',async()=>{
    const button=$('#generateDishAd');
    const name=$('#dishName').value.trim();
    if(!name){showDishNotice('Informe o nome do produto ou serviço antes de criar a propaganda.');$('#dishName').focus();return;}
    const revision='ad_'+Date.now()+'_'+Math.random().toString(36).slice(2);
    button.disabled=true;button.textContent='Criando propaganda…';
    showDishNotice('O Gemini está criando uma propaganda curta…','progress');
    try{
      await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'generateDishAd',revision,name,category:$('#dishCategory').value,description:$('#dishDescription').value.trim(),specifications:$('#dishIngredients').value.trim()})});
      let status;
      for(let attempt=0;attempt<60;attempt++){
        const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});
        if(!response.ok)throw new Error('Não foi possível consultar a resposta do Gemini.');
        status=await response.json();
        if(status.status==='ok')break;
        if(status.status==='error'||status.status==='invalid')throw new Error(status.message||'O Gemini não conseguiu criar a propaganda.');
        await new Promise(resolve=>setTimeout(resolve,1000));
      }
      if(status?.status!=='ok'||!status.ad)throw new Error('A criação demorou demais. Tente novamente.');
      const previous=$('#dishDescription').value.split(/\r?\n/).filter(line=>!/^propaganda:\s*/i.test(line)).join('\n').trim();
      $('#dishDescription').value=[previous,status.ad].filter(Boolean).join('\n\n');
      $('#dishDescription').dispatchEvent(new Event('input',{bubbles:true}));
      showDishNotice('Propaganda criada e adicionada à descrição.','progress');
      $('#dishDescription').focus();
    }catch(error){showDishNotice(error.message||'Não foi possível criar a propaganda.');}
    finally{button.disabled=false;button.textContent='Criar propaganda com Gemini ✨';}
  });
  async function requestDishTextCorrection(){
    const revision='text_'+Date.now()+'_'+Math.random().toString(36).slice(2);
    const original={name:$('#dishName').value.trim(),description:$('#dishDescription').value.trim(),specifications:$('#dishIngredients').value.trim()};
    await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'correctDishText',revision,...original})});
    for(let attempt=0;attempt<90;attempt++){
      const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});
      if(!response.ok)throw new Error('Não foi possível consultar a correção do Gemini.');
      const status=await response.json();
      if(status.status==='ok'&&status.corrected)return status.corrected;
      if(status.status==='error'||status.status==='invalid')throw new Error(status.message||'O Gemini não conseguiu corrigir o texto.');
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    throw new Error('A correção do Gemini demorou demais. Tente salvar novamente.');
  }
  let dishTextCorrectionInProgress=false,skipDishTextCorrectionOnce=false;
  $('#dishForm').addEventListener('submit',async event=>{
    if(skipDishTextCorrectionOnce){skipDishTextCorrectionOnce=false;return;}
    if(dishTextCorrectionInProgress){event.preventDefault();event.stopImmediatePropagation();return;}
    dishTextCorrectionInProgress=true;event.preventDefault();event.stopImmediatePropagation();
    showDishNotice('O Gemini está revisando o nome, a descrição e as especificações…','progress');
    try{
      const corrected=await requestDishTextCorrection();
      for(const [id,key] of [['dishName','name'],['dishDescription','description'],['dishIngredients','specifications']]){
        const field=$(`#${id}`);if(typeof corrected[key]==='string'){field.value=corrected[key];field.dispatchEvent(new Event('input',{bubbles:true}));}
      }
      showDishNotice('Texto corrigido. Salvando o produto…','progress');
      skipDishTextCorrectionOnce=true;
      $('#dishForm').requestSubmit(event.submitter||$('#saveDish'));
    }catch(error){showDishNotice(error.message||'Não foi possível corrigir o texto. Tente novamente.');}
    finally{dishTextCorrectionInProgress=false;}
  },true);
  let dishSaveInProgress=false;
  $('#dishForm').addEventListener('submit',async event=>{event.preventDefault();if(dishSaveInProgress)return;const id=$('#dishId').value;const existing=dishes.find(dish=>dish.id===id);const name=$('#dishName').value.trim();const ingredients=$('#dishIngredients').value.trim();if(existing&&(name!==existing.name||ingredients!==existing.ingredients)){const password=window.prompt('Digite a senha da área restrita para alterar o nome ou as especificações.');if(password===null)return;if(password!==ownerPassword){showDishNotice('Senha incorreta. O nome e as especificações não foram alterados.');return;}}dishSaveInProgress=true;const form=$('#dishForm'),button=$('#saveDish'),previousLabel=button.innerHTML;let completed=false;form.inert=true;button.disabled=true;button.textContent='Salvando...';showDishNotice('Processando fotos e salvando o produto...','progress');try{let images=dishImages(existing||{}).filter((_,index)=>!removedDishPhotoIndexes.has(index));try{const files=selectedDishPhotos;if(files.length+images.length>5){showDishNotice(`Este produto aceita até 5 fotos. Já existem ${images.length}; remova algumas ou escolha menos fotos.`);return;}for(const file of files){if(file.size>30*1024*1024){showDishNotice('Cada foto deve ter até 30 MB.');return;}}for(const file of files)images.push(await compactImage(file));}catch(error){console.error('Não foi possível carregar as fotos:',error);showDishNotice('Não foi possível carregar as fotos.');return;}const image=images[0]||PHOTO('photo-1547592180-85f173990554');const selectedCategory=$('#dishCategory').value;let affiliateUrl='';if(isAffiliateCategory(selectedCategory)){try{const parsed=new URL($('#dishAffiliateUrl').value.trim());if(!['http:','https:'].includes(parsed.protocol))throw new Error('URL inválida');affiliateUrl=parsed.href;}catch(error){showDishNotice('Informe um link de afiliado válido começando com http:// ou https://.');$('#dishAffiliateUrl').focus();return;}}const specialStart=selectedCategory==='Especial do dia'?getSplitDateTime('dishSpecialStart'):'';const specialEnd=selectedCategory==='Especial do dia'?getSplitDateTime('dishSpecialEnd'):'';const specialSchedule=specialStart&&specialEnd?{start:specialStart,end:specialEnd}:undefined;const dish={id:id||`dish-${Date.now()}`,code:existing?.code||generateDishCode(selectedCategory),name,category:selectedCategory,price:Number($('#dishPrice').value),description:$('#dishDescription').value.trim(),ingredients,image,images,affiliateUrl,featured:Boolean(document.querySelector('#dishFeatured').checked),hidden:Boolean(document.querySelector('#dishHidden').checked),outOfStock:Boolean(existing?.outOfStock),...(specialSchedule?{specialSchedule}:{})};const previousDishes=dishes;dishes=existing?dishes.map(item=>item.id===id?dish:item):[...dishes,dish];try{await save();}catch(error){dishes=previousDishes;console.error('Não foi possível salvar a vitrine:',error);showDishNotice('Não foi possível gravar no armazenamento do navegador. Verifique o espaço disponível no aparelho.');return;}const cloudSynced=await dishSyncQueue;completed=true;if(existing&&dishEditDialog.open){dishEditDialog.close();}else{closeOwnerPanelAfterSave();}resetDishForm();updateAffiliateField();render();renderAdmin();if(cloudSynced){toast(existing?'Produto atualizado!':'Produto adicionado à vitrine!');}else{showDishNotice('Produto salvo neste aparelho. A sincronizacao com o Drive esta pendente. Use o botao de sincronizar fotos.');}}catch(error){console.error('Falha ao salvar produto:',error);showDishNotice('Não foi possível concluir o salvamento. Tente novamente.');}finally{dishSaveInProgress=false;form.inert=false;button.disabled=false;if(!completed)button.innerHTML=previousLabel;}});
  customCategories.forEach(name=>{if(![...$('#dishCategory').options].some(option=>option.value===name))$('#dishCategory').add(new Option(name,name));});
  const dishSchedule=document.createElement('div');dishSchedule.id='dishSpecialSchedule';dishSchedule.className='dish-special-schedule wide';dishSchedule.hidden=true;dishSchedule.innerHTML='<p>O período é opcional. Se informar início e fim, o item ficará indisponível fora desse intervalo.</p><fieldset class="schedule-point"><legend>Disponível a partir de</legend><label>Data<input id="dishSpecialStartDate" type="date"></label><label>Hora<input id="dishSpecialStartTime" type="time"></label></fieldset><fieldset class="schedule-point"><legend>Disponível até</legend><label>Data<input id="dishSpecialEndDate" type="date"></label><label>Hora<input id="dishSpecialEndTime" type="time"></label></fieldset>';$('#dishCategory').closest('label').after(dishSchedule);
  $('#dishForm').addEventListener('submit',event=>{if($('#dishCategory').value!=='Especial do dia')return;const start=getSplitDateTime('dishSpecialStart'),end=getSplitDateTime('dishSpecialEnd');if(!start&&!end)return;if(!start||!end||new Date(end)<=new Date(start)){event.preventDefault();event.stopImmediatePropagation();toast('Preencha o início e o fim do período, com o fim depois do início.');}},true);
  const categoryTools=document.createElement('div');categoryTools.className='category-tools';categoryTools.innerHTML='<form id="categoryForm"><label for="newCategory">Criar categoria</label><div><input id="newCategory" maxlength="30" placeholder="Ex.: Combos" required><button class="primary-button" type="submit">Adicionar</button></div><div id="categoryManager" class="category-manager"></div></form><section class="special-category-settings" hidden><label for="scheduleCategory">Configurar período da categoria</label><select id="scheduleCategory"></select><div id="specialCategoryFields" hidden><p>Defina quando “Especial do dia” ficará visível na vitrine.</p><fieldset class="schedule-point"><legend>Início</legend><label>Data<input id="specialCategoryStartDate" type="date"></label><label>Hora<input id="specialCategoryStartTime" type="time"></label></fieldset><fieldset class="schedule-point"><legend>Fim</legend><label>Data<input id="specialCategoryEndDate" type="date"></label><label>Hora<input id="specialCategoryEndTime" type="time"></label></fieldset><button id="saveCategorySchedule" class="primary-button" type="button">Salvar período</button><button id="clearCategorySchedule" class="text-button" type="button">Remover período</button></div></section>';
  configViews.categories.append(categoryTools);
  const platformReset=document.createElement('section');
  platformReset.className='platform-reset';
  platformReset.innerHTML='<h3>Zerar plataforma</h3><p>Apaga os produtos, as configurações e as fotos das pastas Fotos do catalogo conectadas. Desconecta as contas adicionais e desativa o Drive principal. Os arquivos estáticos do site, como a capa de compartilhamento e icon.ico, ficam no projeto.</p><button id="resetPlatform" class="danger-button" type="button">Zerar sistema e contas do Google Drive</button>';
  configViews.more.append(platformReset);
  $('#resetPlatform').addEventListener('click',async()=>{
    const password=await requestPassword('Digite sua senha para apagar os dados do sistema e limpar as pastas de fotos do Google Drive.');
    if(password===null)return;
    if(!window.confirm('Isso apagará produtos, configurações e fotos de todas as pastas Fotos do catalogo conectadas. As contas adicionais serão desconectadas e o Drive principal será desativado no catálogo. Esta ação não pode ser desfeita. Continuar?'))return;
    let managerKey=driveAccountsPanel.querySelector('#driveManagerKey').value.trim();
    if(!managerKey){managerKey=window.prompt('Digite a chave de gerenciamento do Google Drive para autorizar a limpeza.');if(managerKey===null)return;managerKey=managerKey.trim();}
    if(!managerKey){toast('Informe a chave de gerenciamento do Google Drive.');return;}
    const button=$('#resetPlatform');button.disabled=true;button.textContent='Limpando sistema e Google Drive…';
    try{
      const revision=Date.now()+'_'+Math.random().toString(36).slice(2);
      await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'resetPlatform',revision,managerKey})});
      let status;
      for(let attempt=0;attempt<120;attempt++){
        const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});
        if(!response.ok)throw new Error('Não foi possível consultar a limpeza.');
        status=await response.json();
        if(status.status==='ok'||status.status==='error'||status.status==='invalid')break;
        await new Promise(resolve=>setTimeout(resolve,1000));
      }
      if(status?.status!=='ok')throw new Error(status?.message||'A limpeza não foi confirmada.');
      ['saborNordesteDishes','saborNordesteBusiness','saborNordesteCategoriesV2','saborNordesteCategorySchedules','saborNordesteCatalogPending','saborNordestePendingSheetWritesV1','saborNordesteOwnerPassword','assisVisualSettings','assisInstallAppName','assisHideInstallPrompt','assisTheme'].forEach(key=>localStorage.removeItem(key));
      if(status.resetAt)localStorage.setItem('saborNordesteResetAt',String(status.resetAt));
      try{sessionStorage.removeItem('assisCoverManagerKey');}catch(error){}
      for(const database of ['saborNordesteCatalog','saborNordesteDrivePhotos'])try{indexedDB.deleteDatabase(database);}catch(error){}
      location.reload();
    }catch(error){
      console.error('Não foi possível zerar o sistema:',error);toast(error.message||'Não foi possível limpar o sistema.');
      button.disabled=false;button.textContent='Zerar sistema e contas do Google Drive';
    }
  });
  function isCategoryActionHidden(categoryName,action){
    return Boolean(visualSettings.allCategoriesHiddenActions?.[action]||visualSettings.categoryHiddenActions?.[normalizeCategory(categoryName)]?.[action]);
  }
  const categoryActionSettings=document.createElement('section');
  categoryActionSettings.className='category-action-settings';
  categoryActionSettings.innerHTML='<h3>Botões por categoria</h3><p>As opções gerais valem para todas as categorias, inclusive as criadas depois. Ao desmarcar, voltam a valer as escolhas individuais.</p><h4>Ocultar em todas as categorias</h4><div class="category-action-toggles global-category-action-toggles"></div><label>Configuração individual por categoria<select id="actionCategory"></select></label><div class="category-action-toggles"></div>';
  categoryTools.append(categoryActionSettings);
  const actionCategorySelect=categoryActionSettings.querySelector('select');
  const actionToggles=categoryActionSettings.querySelector('.category-action-toggles:not(.global-category-action-toggles)');
  const globalActionToggles=categoryActionSettings.querySelector('.global-category-action-toggles');
  const categoryActions=[
    ['add','Enviar para o carrinho'],
    ['whatsapp','Perguntar pelo WhatsApp'],
    ['buy','Comprar agora'],
    ['preference','Preferência']
  ];
  for(const [key,title] of categoryActions){
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='checkbox';
    input.dataset.globalAction=key;
    input.checked=Boolean(visualSettings.allCategoriesHiddenActions?.[key]);
    label.append(input,document.createTextNode(`Ocultar ${title} em todas as categorias`));
    globalActionToggles.append(label);
    input.addEventListener('change',()=>{
      visualSettings.allCategoriesHiddenActions={...visualSettings.allCategoriesHiddenActions,[key]:input.checked};
      persistVisualSettings();
      updateCategoryActionToggles();
    });
  }
  for(const [key,title] of categoryActions){
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='checkbox';
    input.dataset.action=key;
    label.append(input,document.createTextNode(`Ocultar ${title}`));
    actionToggles.append(label);
    input.addEventListener('change',()=>{
      if(!actionCategorySelect.value)return;
      const categoryKey=normalizeCategory(actionCategorySelect.value);
      const settings={...visualSettings.categoryHiddenActions};
      settings[categoryKey]={...settings[categoryKey],[key]:input.checked};
      visualSettings.categoryHiddenActions=settings;
      persistVisualSettings();
    });
  }
  function updateCategoryActionToggles(){
    actionToggles.querySelectorAll('input').forEach(input=>{
      input.checked=Boolean(visualSettings.categoryHiddenActions?.[normalizeCategory(actionCategorySelect.value)]?.[input.dataset.action]);
    });
  }
  function updateCategoryActionOptions(){
    const selected=actionCategorySelect.value;
    actionCategorySelect.replaceChildren(...customCategories.map(name=>new Option(name,name)));
    if(customCategories.includes(selected))actionCategorySelect.value=selected;
    updateCategoryActionToggles();
  }
  actionCategorySelect.addEventListener('change',updateCategoryActionToggles);
  function makeHeroSettingsGroup(title,...controls){
    const group=document.createElement('section');
    group.className='hero-settings-group wide';
    const heading=document.createElement('h3');
    heading.textContent=title;
    const fields=document.createElement('div');
    fields.className='hero-settings-fields';
    fields.append(...controls);
    group.append(heading,fields);
    return group;
  }
  const heroPreviewSettingsRow=document.createElement('div');
  heroPreviewSettingsRow.className='hero-preview-settings-row';
  heroPreviewSettingsRow.append(heroEditPreview,heroTransparencyControl);
  const heroImageGroup=makeHeroSettingsGroup('Imagem do topo',
    heroImageLabel,heroPositionLabel,heroPreviewSettingsRow,$('#removeHeroImage'));
  const heroSettingsFields=heroImageGroup.querySelector('.hero-settings-fields');
  const heroTextGroup=makeHeroSettingsGroup('Textos do topo',
    heroTextLabel,heroTextBorderLabel,heroBorderWidthLabel,heroTextPositionControls,$('#editBusinessName').closest('label'),$('#editTagline').closest('label'));
  const menuTextGroup=makeHeroSettingsGroup('Textos do cardápio',
    menuTitleRow,menuEyebrowRow);
  $('#configPreferenceButtonLabel').closest('label').after($('#configSpecificationsTitle').closest('label'));
  const pageImageGroup=makeHeroSettingsGroup('Imagem de fundo da página',
    visualImageLabel,$('#visualBackgroundOpacity').closest('label'),$('#removeVisualBackground'));
  configViews.more.append(...configViews.hero.children);
  configViews.hero.replaceChildren(heroImageGroup,heroTextGroup,menuTextGroup,pageImageGroup);
  const scheduleCategory=$('#scheduleCategory');
  scheduleCategory.innerHTML=fixedCategories.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('');
  function updateCategoryScheduleFields(){const active=scheduleCategory.value==='Especial do dia';$('#specialCategoryFields').hidden=!active;const schedule=categorySchedules[scheduleCategory.value]||{};setSplitDateTime('specialCategoryStart',schedule.start);setSplitDateTime('specialCategoryEnd',schedule.end);}
  scheduleCategory.addEventListener('change',updateCategoryScheduleFields);
  $('#saveCategorySchedule').addEventListener('click',async()=>{const start=getSplitDateTime('specialCategoryStart');const end=getSplitDateTime('specialCategoryEnd');if(!start||!end){toast('Informe a data e a hora de início e fim.');return;}if(new Date(end)<=new Date(start)){toast('O fim precisa ser posterior ao início.');return;}categorySchedules['Especial do dia']={start,end};localStorage.setItem('saborNordesteCategorySchedules',JSON.stringify(categorySchedules));business={...business,categorySchedules};render();await syncToSheet({action:'saveBusiness',business});closeOwnerPanelAfterSave();});
  $('#clearCategorySchedule').addEventListener('click',async()=>{delete categorySchedules['Especial do dia'];localStorage.setItem('saborNordesteCategorySchedules',JSON.stringify(categorySchedules));business={...business,categorySchedules};updateCategoryScheduleFields();render();if(await syncToSheet({action:'saveBusiness',business}))toast('Período removido da planilha.');});
  updateCategoryScheduleFields();
  function renderCategoryManager(){updateCategoryActionOptions();categoryTools.querySelector('#categoryManager').innerHTML=customCategories.map(name=>fixedCategories.includes(name)?`<span class="managed-category">${esc(name)} <small>Fixo</small></span>`:`<span class="managed-category">${esc(name)} <button type="button" data-remove-category="${esc(name)}">×</button></span>`).join('');}
  renderCategoryManager();
  $('#categoryForm').addEventListener('submit',async event=>{event.preventDefault();const input=$('#newCategory');const name=input.value.trim();if(!name)return;if(customCategories.some(item=>item.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))){toast('Essa categoria já existe.');return;}customCategories.push(name);localStorage.setItem('saborNordesteCategoriesV2',JSON.stringify(customCategories));business={...business,categories:customCategories};$('#dishCategory').add(new Option(name,name));renderCategoryManager();render();input.value='';await syncToSheet({action:'saveBusiness',business});closeOwnerPanelAfterSave();});
  $('#categoryManager').addEventListener('click',async event=>{const button=event.target.closest('[data-remove-category]');if(!button)return;const name=button.dataset.removeCategory;if(fixedCategories.includes(name)){toast('Essa categoria é fixa.');return;}const password=window.prompt(`Digite a senha da área restrita para remover a categoria “${name}”.`);if(password===null)return;if(password!==ownerPassword){toast('Senha incorreta. A categoria não foi removida.');return;}if(dishes.some(item=>item.category===name)){toast('Mova os produtos desta categoria antes de excluí-la.');return;}customCategories=customCategories.filter(item=>item!==name);localStorage.setItem('saborNordesteCategoriesV2',JSON.stringify(customCategories));business={...business,categories:customCategories};$('#dishCategory').querySelector(`option[value="${CSS.escape(name)}"]`)?.remove();renderCategoryManager();render();if(await syncToSheet({action:'saveBusiness',business}))toast('Categoria removida da planilha.');});
  $('#cancelEdit').addEventListener('click',()=>{resetDishForm();if(dishEditDialog.open)dishEditDialog.close();});
  $('#adminList').addEventListener('click',async event=>{const stock=event.target.closest('[data-stock]');const edit=event.target.closest('[data-edit]');const remove=event.target.closest('[data-delete]');if(stock){const dish=dishes.find(item=>item.id===stock.dataset.stock);if(!dish)return;const password=window.prompt(`Digite a senha da área restrita para ${dish.outOfStock?'marcar como disponível':'marcar como em falta'} “${dish.name}”.`);if(password===null)return;if(password!==ownerPassword){toast('Senha incorreta. O estoque não foi alterado.');return;}dish.outOfStock=!dish.outOfStock;try{await save();render();renderAdmin();toast(dish.outOfStock?'Produto marcado como em falta.':'Produto marcado como disponível.');}catch(error){dish.outOfStock=!dish.outOfStock;console.error('Não foi possível salvar o estoque:',error);toast('Não foi possível salvar a alteração.');}return;}if(edit){openDishEditor(edit.dataset.edit);}if(remove){const dish=dishes.find(item=>item.id===remove.dataset.delete);if(dish&&confirm(`Excluir “${dish.name}” do cardápio?`)){const password=await requestPassword('Digite a senha da área restrita para excluir este produto.');if(password===null)return;const previousDishes=dishes;dishes=dishes.filter(item=>item.id!==dish.id);try{await save();render();renderAdmin();toast('Produto removido.');}catch(error){dishes=previousDishes;console.error(error);toast('Não foi possível remover o produto.');}}}});
  $('#editBusinessName').required = false;
  $('#editTagline').required = false;
  $('#hoursForm').addEventListener('submit',async event=>{event.preventDefault();business.weeklyHours={};document.querySelectorAll('#weeklyHours [data-day]').forEach(row=>{business.weeklyHours[row.dataset.day]={closed:row.querySelector('[data-closed]').checked,openTime:row.querySelector('[data-open]').value,closeTime:row.querySelector('[data-close-time]').value};});try{localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));renderBusinessHours();toast('Horário salvo!');await syncToSheet({action:'saveBusiness',business});closeOwnerPanelAfterSave();}catch(error){console.error('Não foi possível salvar o horário:',error);toast('Não foi possível salvar o horário.');}});
  $('#identityForm').addEventListener('submit', async event => {
    event.preventDefault();
    const whatsapp = $('#editWhatsapp').value.trim();
    const digits = whatsapp.replace(/\D/g, '');
    if (whatsapp && digits.length < 10) {
      $('#editWhatsapp').setCustomValidity('Informe um número com DDD.');
      $('#editWhatsapp').reportValidity();
      return;
    }
    $('#editWhatsapp').setCustomValidity('');
    const file = $('#editHeroImage').files[0];
    try {
      let newHeroImage = business.heroImage;
      if (file) {
        if (file.size > 8 * 1024 * 1024) {
          toast('A imagem deve ter até 8 MB.');
          return;
        }
        newHeroImage = heroImageDraft || await compactImage(file,1600,0.86);
      }
      const deliveryFile=$('#editDeliveryImage').files[0];
      let newDeliveryImage=deliveryImageDraft||business.deliveryImage||'entrega.png';
      if(deliveryFile||newDeliveryImage.startsWith('data:image/')){
        if(deliveryFile&&deliveryFile.size>8*1024*1024){toast('A imagem de entrega deve ter até 8 MB.');return;}
        const imageData=deliveryImageDraft.startsWith('data:image/')?deliveryImageDraft:deliveryFile?await compactDeliveryImage(deliveryFile):newDeliveryImage;
        newDeliveryImage=await uploadDeliveryImageToDrive(imageData);
      }
      const mapFile=$('#editMapImage').files[0];
      let newMapImage=mapImageDraft||business.mapImage||'mapa.png';
      if(mapFile||newMapImage.startsWith('data:image/')){
        if(mapFile&&mapFile.size>8*1024*1024){toast('A imagem do mapa deve ter até 8 MB.');return;}
        const imageData=mapImageDraft.startsWith('data:image/')?mapImageDraft:mapFile?await compactDeliveryImage(mapFile):newMapImage;
        newMapImage=await uploadDeliveryImageToDrive(imageData);
      }
      const identityImages={};
      for(const kind of ['address','phone']){
        const selected=$('#identityImage-'+kind).files[0];
        let source=identityImageRemoved[kind]?'':business[kind+'Image']||'';
        if(selected)source=await uploadDeliveryImageToDrive(await readIdentityPng(selected));
        identityImages[kind+'Image']=source;
      }
      business = {
        ...business,
        ...identityImages,
        name: $('#editBusinessName').value.trim(),
        tagline: $('#editTagline').value.trim(),
        shareText: $('#editShareText').value.trim() || 'Confira a vitrine de Assis Serviços Digitais',
        orderMessage: normalizeOrderMessage($('#editOrderMessage').value),
        address: $('#editAddress').value.trim(),
        mapsUrl: $('#editMapsUrl').value.trim(),
        mapUseCoordinates: mapUseCoordinatesDraft,
        mapLatitude: $('#editMapLatitude').value,
        mapLongitude: $('#editMapLongitude').value,
        mapImage: newMapImage,
        ogImage: business.ogImage || defaultOgImage,
        ogTitle: $('#editBusinessName').value.trim(),
        whatsapp,
        deliveryImageEnabled: $('#editDeliveryImageEnabled').checked,
        deliveryImage: newDeliveryImage,
        deliveryFee: Number($('#editDeliveryFee').value),
        heroPositionX: Number($('#heroPositionX').value),
        heroPosition: Number($('#heroPosition').value),
        heroZoom: Number($('#heroZoom').value),
        heroFit: business.heroFit||'cover',
        heroTransparency: Number($('#heroTransparency').value),
        heroImage: newHeroImage
      };
      heroImageDraft=newHeroImage;
      deliveryImageDraft=newDeliveryImage;
      mapImageDraft=newMapImage;
      heroTransparencyPreview=null;
      localStorage.setItem('saborNordesteBusiness', JSON.stringify(business));
      setIdentityEditing(false);
      applyOgPreview();
      render();
      toast('Configurações salvas!');
      await syncToSheet({ action: 'saveBusiness', business });
      closeOwnerPanelAfterSave();
    } catch (error) {
      console.error('Não foi possível salvar as configurações:', error);
      toast(error.message||'Não foi possível salvar as configurações.');
    }
  });
  $('#removeHeroImage').addEventListener('click', async () => {
    heroImageDraft='';
    business = { ...business, heroImage: '', heroPositionX:50, heroPosition:50, heroZoom:100, ogImage: business.ogImage || defaultOgImage };
    visualSettings.backgroundImage='';
    $('#editHeroImage').value = '';
    try {
      localStorage.setItem('saborNordesteBusiness', JSON.stringify(business));
      localStorage.setItem('assisVisualSettings',JSON.stringify(visualSettings));applyVisualSettings();
      render();
      toast('Imagem original restaurada.');
      await syncToSheet({ action: 'saveBusiness', business });
    } catch (error) {
      console.error('Não foi possível restaurar a imagem:', error);
    }
  });
  $('#passwordForm').addEventListener('submit',event=>{event.preventDefault();const error=$('#passwordError');error.textContent='';if($('#currentPassword').value!==ownerPassword){error.textContent='A senha atual não confere.';return;}if($('#newPassword').value!==$('#confirmPassword').value){error.textContent='As senhas novas não conferem.';return;}ownerPassword=$('#newPassword').value;localStorage.setItem('saborNordesteOwnerPassword',ownerPassword);event.target.reset();toast('Senha alterada com sucesso!');closeOwnerPanelAfterSave();});
  function renderCart(){const count=cart.reduce((sum,item)=>sum+item.quantity,0);$('#cartCount').textContent=count;$('#cartItems').innerHTML=cart.length?cart.map(item=>`<div class="cart-row"><div class="cart-row-copy"><b>${esc(item.name)}</b><small>${money(item.price)} cada${item.preference?`<br>Preferência: ${esc(item.preference)}`:''}</small></div><div class="quantity-control"><button type="button" data-cart-minus="${esc(item.id)}">−</button><span>${item.quantity}</span><button type="button" data-cart-plus="${esc(item.id)}">＋</button></div><strong>${money(item.price*item.quantity)}</strong></div>`).join(''):'<div class="cart-empty">Sua lista está vazia. Selecione produtos ou serviços da vitrine.</div>';const subtotal=cart.reduce((sum,item)=>sum+item.price*item.quantity,0);const isDelivery=$('#orderMode').value==='delivery';const hasDeliveryFee=business.deliveryFee!==null&&business.deliveryFee!==''&&Number.isFinite(Number(business.deliveryFee));const offersDelivery=!hasDeliveryFee||Number(business.deliveryFee)>0;$('#orderModeLabel').hidden=!offersDelivery;if(!offersDelivery)$('#orderMode').value='pickup';const fee=isDelivery&&hasDeliveryFee?Number(business.deliveryFee):0;const total=subtotal+fee;$('#deliveryRow').hidden=!isDelivery||!offersDelivery;$('#cartSubtotal').textContent=money(subtotal);$('#cartDelivery').textContent=hasDeliveryFee?money(fee):'A combinar';$('#cartTotal').textContent=money(total);const phone=String(business.whatsapp||'').replace(/\D/g,'');const checkout=$('#checkoutWhatsapp');checkout.hidden=cart.length===0||phone.length<10;$('#cartHint').textContent=cart.length&&!checkout.hidden?'Confira os itens, a modalidade e o total e envie sua solicitação pelo WhatsApp.':cart.length?'Cadastre o WhatsApp da loja nas configurações para receber solicitações.':'';if(!checkout.hidden){const number=phone.startsWith('55')?phone:`55${phone}`;const lines=cart.map(item=>`${item.quantity}x ${item.name} · Código ${item.code} — ${money(item.price*item.quantity)}${item.preference?`\n   Preferência: ${item.preference}`:''}`).join('\n');const mode=isDelivery&&offersDelivery?'Receber no endereço':'Retirar no Local';const orderHeader=`${normalizeOrderMessage(business.orderMessage)} (${mode}):`;checkout.href=`https://wa.me/${number}?text=${encodeURIComponent(`${orderHeader}\n${lines}\nSubtotal: ${money(subtotal)}\n${isDelivery&&offersDelivery?`Entrega: ${hasDeliveryFee?money(fee):'A combinar'}\n`:''}Total: ${money(total)}`)}`;}}
  $('#orderMode').addEventListener('change',renderCart);
  $('#checkoutWhatsapp').addEventListener('click',()=>{cart=[];renderCart();});
  $('#addToCart').addEventListener('click',()=>{const dish=dishes.find(item=>item.id===selectedDishId);if(!dish)return;if(!isSpecialCategory(dish.category)&&!isBusinessOpen()){renderBusinessHours();toast('A solicitação fica disponível durante o horário de funcionamento.');return;}if(!isDishAvailable(dish)){render();$('#foodDialog').close();toast('Este Especial do dia está fora do período programado.');return;}const preference=$('#productPreference').value.trim();const existing=cart.find(item=>item.id===dish.id&&item.preference===preference);if(existing)existing.quantity++;else cart.push({id:dish.id,name:dish.name,code:dish.code,price:Number(dish.price),quantity:1,preference});renderCart();$('#foodDialog').close();$('#cartDialog').showModal();});
  $('#shareLaunch').addEventListener('click',async()=>{
    const sharedUrl=new URL(location.href);
    const shareData={title:business.name||document.title,text:business.shareText||'Confira a vitrine de Assis Serviços Digitais',url:sharedUrl.href};
    if(navigator.share){
      try{
        const response=await fetch(defaultOgImage,{cache:'no-store'});
        if(response.ok){
          const coverFile=new File([await response.blob()],'capa-compartilhamento.jpg',{type:'image/jpeg'});
          const withCover={...shareData,files:[coverFile]};
          if(navigator.canShare?.(withCover)){await navigator.share(withCover);return;}
        }
      }catch(error){if(error.name==='AbortError')return;console.warn('Não foi possível anexar a capa JPEG; compartilhando o link da vitrine.',error);}
      if(!navigator.canShare||navigator.canShare(shareData)){
        try{await navigator.share(shareData);return;}catch(error){if(error.name==='AbortError')return;console.warn('O compartilhamento nativo não ficou disponível; oferecendo cópia do link.',error);}
      }
    }
    try{
      if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(shareData.url);toast('Link da vitrine copiado!');return;}
      const field=document.createElement('textarea');field.value=shareData.url;field.setAttribute('readonly','');field.style.position='fixed';field.style.left='-9999px';document.body.append(field);field.focus();field.select();field.setSelectionRange(0,field.value.length);
      const copied=document.execCommand('copy');field.remove();if(copied){toast('Link da vitrine copiado!');return;}
    }catch(error){console.warn('A cópia automática do link não ficou disponível.',error);}
    window.prompt('Copie o link da vitrine para compartilhar:',shareData.url);
  });
  $('#editDeliveryImage').addEventListener('change',async event=>{
    const file=event.currentTarget.files[0];
    deliveryImageDraft='';
    if(!file)return;
    if(file.size>8*1024*1024){toast('A imagem de entrega deve ter até 8 MB.');event.currentTarget.value='';return;}
    try{deliveryImageDraft=await compactDeliveryImage(file);$('#editDeliveryImagePreview').src=deliveryImageDraft;}
    catch(error){console.error('Não foi possível carregar a imagem de entrega:',error);toast('Não foi possível carregar a imagem de entrega.');event.currentTarget.value='';}
  });
  $('#resetDeliveryImage').addEventListener('click',()=>{deliveryImageDraft='entrega.png';$('#editDeliveryImage').value='';$('#editDeliveryImagePreview').src='entrega.png';});
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',()=>{const source=business.deliveryImage||'entrega.png';setDishImage($('#editDeliveryImagePreview'),source);});

  const themeMonths=[['dia-a-dia','Tema do dia a dia'],['janeiro','Janeiro'],['fevereiro','Fevereiro'],['marco','Março'],['abril','Abril'],['maio','Maio'],['junho','Junho'],['julho','Julho'],['agosto','Agosto'],['setembro','Setembro'],['outubro','Outubro'],['novembro','Novembro'],['dezembro','Dezembro']];
  function fitMonthlyFrame(data){
    const cache=fitMonthlyFrame.cache||(fitMonthlyFrame.cache=new Map());
    if(cache.has(data))return cache.get(data);
    const task=new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>{
        try{
          const w=image.naturalWidth,h=image.naturalHeight;
          const scale=Math.min(1,1200/Math.max(w,h));
          const scan=document.createElement('canvas');
          scan.width=Math.max(1,Math.round(w*scale));scan.height=Math.max(1,Math.round(h*scale));
          const ctx=scan.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,scan.width,scan.height);
          const pixels=ctx.getImageData(0,0,scan.width,scan.height).data;
          let left=scan.width,top=scan.height,right=-1,bottom=-1;
          for(let y=0;y<scan.height;y++)for(let x=0;x<scan.width;x++){
            if(pixels[(y*scan.width+x)*4+3]>=24){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
          }
          if(right<left||bottom<top){resolve(data);return;}
          // Recorta apenas a margem transparente, mantendo os pixels originais.
          const x=Math.max(0,Math.floor(left*w/scan.width)-2),y=Math.max(0,Math.floor(top*h/scan.height)-2);
          const endX=Math.min(w,Math.ceil((right+1)*w/scan.width)+2),endY=Math.min(h,Math.ceil((bottom+1)*h/scan.height)+2);
          if((x===0&&y===0&&endX===w&&endY===h)||w>16384||h>16384){resolve(data);return;}
          const crop=document.createElement('canvas');crop.width=endX-x;crop.height=endY-y;
          crop.getContext('2d').drawImage(image,x,y,crop.width,crop.height,0,0,crop.width,crop.height);
          resolve(crop.toDataURL('image/png'));
        }catch(error){resolve(data);}
      };
      image.onerror=()=>resolve(data);image.src=data;
    });
    cache.set(data,task);return task;
  }
  function monthlyFrameRatio(data){
    return new Promise(resolve=>{
      const image=new Image();image.onload=()=>resolve(image.naturalWidth+'/'+image.naturalHeight);
      image.onerror=()=>resolve('1/1');image.src=data;
    });
  }
  function applyMonthlyTheme(){
    const month=business.activeTheme,versions=business.themeVersions?.[month]||{};
    const hero=$('.hero'),banner=$('#specialFeature');
    let frame=$('#monthlyHeroFrame');
    if(!frame){frame=document.createElement('img');frame.id='monthlyHeroFrame';frame.className='monthly-hero-frame';frame.alt='';frame.hidden=true;frame.setAttribute('aria-hidden','true');hero.append(frame);}
    let fallback=$('#monthlyBannerFallback');
    if(!fallback){
      fallback=document.createElement('div');fallback.id='monthlyBannerFallback';fallback.className='monthly-banner-fallback';fallback.hidden=true;
      fallback.textContent='Confira nossos produtos e serviços';$('#specialFeatureRow').after(fallback);
    }
    const state=applyMonthlyTheme.state||(applyMonthlyTheme.state={});
    for(const slot of ['topo','banner','cartoes','cartoesinterno']){
      const key=month&&versions[slot]?month+':'+slot+':'+versions[slot]:'';
      if(state[slot]===key)continue;
      state[slot]=key;
      if(slot==='topo'){frame.hidden=true;frame.removeAttribute('src');}
      else if(slot==='banner'){
        banner.classList.remove('monthly-banner');banner.style.removeProperty('--monthly-banner');
        fallback.hidden=true;fallback.style.removeProperty('--monthly-banner');
      }else if(slot==='cartoes'){
        $('.menu-shell').classList.remove('monthly-cards');$('.menu-shell').style.removeProperty('--monthly-cards');
      }else{
        const dialog=$('#foodDialog');dialog.classList.remove('monthly-detail-theme');dialog.style.removeProperty('--detail-theme');
      }
      if(!key)continue;
      fetch(catalogEndpoint('themeImage',{month,slot,version:versions[slot]}),{cache:'no-store'})
        .then(response=>response.json()).then(async data=>{
          if(!data.data?.startsWith('data:image/png;base64,'))throw new Error('Imagem do tema indisponível.');
          const fitted=await fitMonthlyFrame(data.data);
          const ratio=await monthlyFrameRatio(fitted);
          if(state[slot]!==key)return;
          if(slot==='topo'){frame.src=fitted;frame.hidden=false;}
          else if(slot==='banner'){
            const value='url('+JSON.stringify(fitted)+')';
            banner.style.setProperty('--banner-ratio',ratio);fallback.style.setProperty('--banner-ratio',ratio);
            banner.style.setProperty('--monthly-banner',value);banner.classList.add('monthly-banner');
            fallback.style.setProperty('--monthly-banner',value);fallback.hidden=false;
          }else if(slot==='cartoes'){
            const shell=$('.menu-shell');shell.style.setProperty('--cards-ratio',ratio);shell.style.setProperty('--monthly-cards','url('+JSON.stringify(fitted)+')');shell.classList.add('monthly-cards');
          }else{
            const dialog=$('#foodDialog');
            let content=dialog.querySelector('.food-dialog-content');
            if(!content){
              content=document.createElement('div');content.className='food-dialog-content';
              for(const child of [...dialog.children])if(!child.classList.contains('close-button'))content.append(child);
              dialog.append(content);
            }
            const [w,h]=ratio.split('/').map(Number);
            dialog.style.setProperty('--detail-aspect',String(w/h||1));
            dialog.style.setProperty('--detail-theme','url('+JSON.stringify(fitted)+')');
            dialog.classList.add('monthly-detail-theme');
          }
        }).catch(error=>{console.warn('Não foi possível carregar a moldura do tema.',error);});
    }
  }

  const themePanel=document.createElement('section');
  themePanel.id='identityThemePanel';themePanel.className='monthly-theme-settings';themePanel.hidden=true;
  themePanel.innerHTML='<h3>Galeria de temas</h3><p>Toque em um card para ver todas as imagens do tema.</p>'+
    '<div class="theme-library-actions"><button type="button" class="primary-button" id="addDriveTheme">Adicionar ao Google Drive</button><button type="button" class="remove-theme-button" id="removeActiveTheme">Remover tema</button></div>'+
    '<input id="themeUploadFiles" type="file" accept="image/png,.png" multiple hidden>'+
    '<small>Selecione os PNGs do mesmo tema. Use os nomes topo.png, banner.png, cartoes.png e cartoesinterno.png.</small>'+
    '<p id="themeLibraryStatus" role="status" aria-live="polite"></p><div id="themeLibraryGrid" class="theme-library-cards"></div>';
  $('#identityForm').after(themePanel);
  const identityTabs=document.createElement('div');
  identityTabs.className='identity-subtabs';identityTabs.setAttribute('role','tablist');identityTabs.setAttribute('aria-label','Identidade');
  identityTabs.innerHTML='<button type="button" role="tab" id="identityDataTab" aria-controls="identityForm" aria-selected="true">Dados da loja</button><button type="button" role="tab" id="identityThemeTab" aria-controls="identityThemePanel" aria-selected="false">Tema</button>';
  $('#identityForm').before(identityTabs);
  function selectIdentitySubtab(theme){
    $('#identityForm').hidden=theme;themePanel.hidden=!theme;
    $('#identityDataTab').setAttribute('aria-selected',String(!theme));
    $('#identityThemeTab').setAttribute('aria-selected',String(theme));
    if(theme)void loadThemeGallery();
  }
  $('#identityDataTab').addEventListener('click',()=>selectIdentitySubtab(false));
  $('#identityThemeTab').addEventListener('click',()=>selectIdentitySubtab(true));
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',()=>selectIdentitySubtab(false));
  const libraryThemes=new Map();
  let libraryLoaded=false,libraryBusy=false,selectedLibraryTheme='';
  const themeSlotNames={topo:'Topo',banner:'Banner',cartoes:'Cartões',cartoesinterno:'Janela dos cartões'};
  function themeStatus(message){$('#themeLibraryStatus').textContent=message;}
  async function checkThemeConnection(){
    if(!API_URL||navigator.onLine===false)throw new Error('Conecte-se à internet para acessar o Drive.');
    let response,data;
    try{response=await fetch(API_URL,{cache:'no-store'});data=await response.json();}
    catch(error){throw new Error('Não foi possível conectar ao Apps Script. Confira a conexão.');}
    if(!response.ok||data.monthlyThemes!=='v5')throw new Error('Atualize a implantação do Apps Script com o script.txt atual.');
  }
  async function themeDriveAction(action,values={}){
    const revision='theme_'+Date.now()+'_'+Math.random().toString(36).slice(2);
    await fetch(API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,revision,...values})});
    for(let i=0;i<90;i++){
      const response=await fetch(catalogEndpoint('catalogStatus',{revision}),{cache:'no-store'});
      const result=await response.json();
      if(result.status==='ok')return result;
      if(result.status==='error'||result.status==='invalid')throw new Error(result.message||'O Drive não confirmou a operação.');
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    throw new Error('O Drive demorou a confirmar a operação. Atualize a galeria antes de tentar novamente.');
  }
  function setThemeLibraryBusy(busy){
    libraryBusy=busy;themePanel.querySelectorAll('button').forEach(button=>button.disabled=busy);
  }
  async function loadThemeGallery(force=false){
    if(libraryBusy||libraryLoaded&&!force)return;
    setThemeLibraryBusy(true);themeStatus('Carregando temas do Drive…');
    try{
      await checkThemeConnection();
      await themeDriveAction('organizeThemes');
      const response=await fetch(catalogEndpoint('themeCatalog'),{cache:'no-store'}),data=await response.json();
      if(!Array.isArray(data.themes))throw new Error(data.error||'Não foi possível listar os temas.');
      libraryThemes.clear();for(const entry of data.themes)libraryThemes.set(entry.id,entry.slots);
      libraryLoaded=true;renderThemeGallery();
      themeStatus(data.themes.length?'Toque em um card para ver as imagens.':'Nenhum tema cadastrado. Adicione os PNGs ao Drive.');
    }catch(error){themeStatus(error.message||'Falha ao carregar os temas.');}
    finally{setThemeLibraryBusy(false);}
  }
  function fillThemeImage(image,id,slot,version){
    fetch(catalogEndpoint('themeImage',{month:id,slot,version}),{cache:'no-store'})
      .then(response=>response.json()).then(data=>{if(data.data)image.src=data.data;}).catch(()=>{});
  }
  function renderThemeGallery(){
    const grid=$('#themeLibraryGrid');grid.replaceChildren();
    for(const [id,slots] of libraryThemes){
      const card=document.createElement('article');card.className='theme-library-group';
      const pick=document.createElement('button');pick.type='button';pick.className='theme-library-card';
      const cover=document.createElement('img');cover.alt='';cover.loading='lazy';
      const label=document.createElement('span');label.textContent=business.themeLabels?.[id]||id.replace(/-/g,' ');
      const active=document.createElement('small');active.textContent=business.activeTheme===id?'Tema ativo':'';
      pick.append(cover,label,active);
      const details=document.createElement('div');details.className='theme-group-details';details.hidden=selectedLibraryTheme!==id;
      const first=['topo','banner','cartoes','cartoesinterno'].find(slot=>slots[slot]);
      if(first)fillThemeImage(cover,id,first,slots[first]);
      let loaded=false;
      function expand(){
        selectedLibraryTheme=selectedLibraryTheme===id?'':id;
        renderThemeGallery();
      }
      pick.addEventListener('click',expand);
      pick.setAttribute('aria-expanded',String(!details.hidden));
      if(!details.hidden&&!loaded){
        const previews=document.createElement('div');previews.className='theme-library-preview';
        for(const slot of Object.keys(themeSlotNames)){
          if(!slots[slot])continue;
          const figure=document.createElement('figure'),image=document.createElement('img'),caption=document.createElement('figcaption');
          caption.textContent=themeSlotNames[slot];image.alt=themeSlotNames[slot];
          figure.append(image,caption);previews.append(figure);fillThemeImage(image,id,slot,slots[slot]);
        }
        const actions=document.createElement('div');actions.className='theme-save-actions';
        const apply=document.createElement('button');apply.type='button';apply.className='primary-button';apply.textContent='Aplicar';
        const remove=document.createElement('button');remove.type='button';remove.className='remove-theme-button';remove.textContent='Deletar';
        apply.addEventListener('click',()=>void applyLibraryTheme(id));
        remove.addEventListener('click',()=>void deleteLibraryTheme(id));
        const back=document.createElement('button');back.type='button';back.className='theme-back-button';back.textContent='← Voltar';
        back.addEventListener('click',()=>{selectedLibraryTheme='';renderThemeGallery();});
        actions.append(apply,remove,back);details.append(previews,actions);loaded=true;
      }
      card.append(pick,details);grid.append(card);
    }
  }
  async function applyLibraryTheme(id){
    if(libraryBusy)return;
    setThemeLibraryBusy(true);themeStatus('Aplicando tema…');
    try{
      const versions=structuredClone(business.themeVersions||{});
      for(const [key,slots] of libraryThemes)versions[key]={...slots};
      const next={...business,themeVersions:versions,activeTheme:id};
      if(!await syncToSheet({action:'saveBusiness',business:next}))throw new Error('Não foi possível salvar o tema na planilha.');
      business=next;localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));render();
      closeOwnerPanelAfterSave();toast('Tema aplicado.');
    }catch(error){themeStatus(error.message);}
    finally{setThemeLibraryBusy(false);}
  }
  async function deleteLibraryTheme(id){
    if(libraryBusy)return;
    const password=window.prompt('Digite a senha do proprietário para deletar este tema.');
    if(password===null)return;
    if(password!==ownerPassword){themeStatus('Senha incorreta. O tema foi mantido.');return;}
    if(!window.confirm('Deletar este tema e seus PNGs do Google Drive?'))return;
    setThemeLibraryBusy(true);themeStatus('Deletando tema…');
    try{
      await themeDriveAction('deleteTheme',{id});
      const versions={...(business.themeVersions||{})};delete versions[id];
      const labels={...(business.themeLabels||{})};delete labels[id];
      business={...business,themeVersions:versions,themeLabels:labels,activeTheme:business.activeTheme===id?'':business.activeTheme};
      localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));render();
      libraryThemes.delete(id);selectedLibraryTheme='';renderThemeGallery();themeStatus('Tema deletado do Drive e removido da planilha.');
    }catch(error){themeStatus(error.message);}
    finally{setThemeLibraryBusy(false);}
  }
  $('#removeActiveTheme').addEventListener('click',async()=>{
    if(libraryBusy)return;
    if(!business.activeTheme){themeStatus('Não há tema ativo na vitrine.');return;}
    const password=window.prompt('Digite a senha do proprietário para remover o tema da vitrine.');
    if(password===null)return;
    if(password!==ownerPassword){themeStatus('Senha incorreta. O tema foi mantido.');return;}
    setThemeLibraryBusy(true);themeStatus('Removendo tema da vitrine…');
    try{
      const next={...business,activeTheme:''};
      if(!await syncToSheet({action:'saveBusiness',business:next}))throw new Error('Não foi possível confirmar a remoção na planilha.');
      business=next;localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));render();
      closeOwnerPanelAfterSave();toast('Tema removido da vitrine. Os PNGs continuam no Drive.');
    }catch(error){themeStatus(error.message);}
    finally{setThemeLibraryBusy(false);}
  });
  $('#addDriveTheme').addEventListener('click',()=>$('#themeUploadFiles').click());
  $('#themeUploadFiles').addEventListener('change',async event=>{
    const input=event.target,files=[...input.files];input.value='';if(!files.length)return;
    const selected=new Map();
    try{
      for(const file of files){
        const name=file.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\.png$/,'');
        const slot=Object.keys(themeSlotNames).find(key=>name===key||name.endsWith('--'+key)||name.endsWith('-'+key));
        if(!slot||!file.name.toLowerCase().endsWith('.png'))throw new Error('Use os nomes topo.png, banner.png, cartoes.png ou cartoesinterno.png.');
        if(selected.has(slot))throw new Error('Selecione apenas um PNG de cada tipo.');
        if(file.size>8*1024*1024)throw new Error('Cada PNG deve ter até 8 MB.');
        selected.set(slot,file);
      }
      const entered=window.prompt('Digite o nome do tema:', '');
      if(entered===null)return;
      const label=entered.trim().slice(0,60);
      const id=label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
      if(!id)throw new Error('Informe um nome válido para o tema.');
      if(libraryThemes.has(id))throw new Error('Já existe um tema com esse nome. Escolha outro nome.');
      await checkThemeConnection();
      setThemeLibraryBusy(true);themeStatus('Enviando PNGs ao Drive…');
      const slots={};
      for(const [slot,file] of selected){
        const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:image/png;base64,'+String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);});
        await themeDriveAction('saveThemeImage',{month:id,slot,image:data});slots[slot]=Date.now();
      }
      const versions={...(business.themeVersions||{}),[id]:slots},labels={...(business.themeLabels||{}),[id]:label},next={...business,themeVersions:versions,themeLabels:labels};
      if(!await syncToSheet({action:'saveBusiness',business:next}))throw new Error('PNG enviado. Não foi possível confirmar o registro na planilha.');
      business=next;localStorage.setItem('saborNordesteBusiness',JSON.stringify(business));
      libraryThemes.set(id,slots);selectedLibraryTheme=id;renderThemeGallery();themeStatus('Tema adicionado ao Drive e registrado na planilha.');
    }catch(error){themeStatus(error.message||'Não foi possível enviar os PNGs.');}
    finally{setThemeLibraryBusy(false);}
  });

  const identityImageRemoved={address:false,phone:false};
  async function readIdentityPng(file){
    if(!file||file.size>8*1024*1024)throw new Error('Escolha um PNG de até 8 MB.');
    const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
    if(![137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value))throw new Error('O arquivo precisa ser um PNG.');
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve('data:image/png;base64,'+String(reader.result).split(',')[1]);
      reader.onerror=()=>reject(new Error('Não foi possível ler o PNG.'));reader.readAsDataURL(file);
    });
  }
  for(const [kind,field,label] of [['address','editAddress','endereço'],['phone','editWhatsapp','telefone']]){
    const section=document.createElement('div');section.className='identity-image-control';
    section.innerHTML='<strong>Imagem do '+label+'</strong><div class="identity-image-actions"><button type="button" class="text-button" data-pick-identity-image="'+kind+'">Escolher PNG</button><button type="button" class="text-button" data-remove-identity-image="'+kind+'">Remover imagem</button></div>'+
      '<input type="file" id="identityImage-'+kind+'" accept="image/*,.png" hidden><img id="identityPreview-'+kind+'" class="identity-image-preview" alt="Prévia do '+label+'" hidden><small>PNG transparente de até 8 MB. Salve para enviar ao Drive.</small>';
    $('#'+field).closest('label').after(section);
    const input=$('#identityImage-'+kind),preview=$('#identityPreview-'+kind);
    section.querySelector('[data-pick-identity-image]').addEventListener('click',()=>input.click());
    section.querySelector('[data-remove-identity-image]').addEventListener('click',()=>{
      identityImageRemoved[kind]=true;input.value='';preview.hidden=true;preview.removeAttribute('src');
    });
    input.addEventListener('change',async()=>{
      if(!input.files[0])return;
      try{preview.src=await readIdentityPng(input.files[0]);preview.hidden=false;identityImageRemoved[kind]=false;}
      catch(error){input.value='';toast(error.message);}
    });
  }
  function fillIdentityImages(){
    for(const kind of ['address','phone']){
      identityImageRemoved[kind]=false;
      $('#identityImage-'+kind).value='';
      const preview=$('#identityPreview-'+kind),source=business[kind+'Image']||'';
      preview.hidden=!source;
      if(source)setDishImage(preview,source);else preview.removeAttribute('src');
    }
  }
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',fillIdentityImages);
  function renderIdentityImages(address,phone,formattedPhone){
    let addressLink=$('#footerAddressMapLink');
    if(!addressLink){
      addressLink=document.createElement('a');addressLink.id='footerAddressMapLink';
      addressLink.className='footer-address-map-link';addressLink.target='_blank';addressLink.rel='noopener noreferrer';
      address.before(addressLink);addressLink.append(address);
    }
    addressLink.href=$('#footerMapLink').href;
    addressLink.setAttribute('aria-label','Abrir endereço no Google Maps');
    addressLink.hidden=visualSettings.footerAddressEnabled===false||!(business.addressImage||business.address);
    for(const [kind,anchor,enabled,description] of [
      ['address',address,visualSettings.footerAddressEnabled!==false,business.address||'Endereço da loja'],
      ['phone',phone,visualSettings.footerPhoneEnabled!==false,formattedPhone||'Telefone da loja']
    ]){
      let image=$('#footerIdentityImage-'+kind);
      if(!image){image=document.createElement('img');image.id='footerIdentityImage-'+kind;image.className='footer-identity-image';anchor.after(image);}
      const source=business[kind+'Image']||'';
      image.hidden=!source||!enabled;image.alt=description;
      if(source){if(image.dataset.identitySource!==source){image.dataset.identitySource=source;setDishImage(image,source);}}
      else{delete image.dataset.identitySource;image.removeAttribute('src');}
      if(source)anchor.hidden=true;
    }
  }

  const retiredMapControls=document.createElement('div');retiredMapControls.hidden=true;retiredMapControls.className='retired-map-controls';
  const mapControls=[$('#editMapLatitude').closest('.map-coordinate-grid'),$('#captureMapCoordinates'),checkMapPoint,useAddressButton,$('#mapCoordinateStatus'),$('#editMapImage').closest('label'),$('#resetMapImage')];
  mapControls.forEach(control=>{if(control)retiredMapControls.append(control);});
  $('#identityForm').append(retiredMapControls);
  const identityEditFields=[...$('#identityForm').querySelectorAll('input:not([type="hidden"]),select,textarea')];
  const editShareTextField=$('#editShareText');
  const editShareTextToggle=$('#editShareTextToggle');
  let identityEditing=false;
  function setIdentityEditing(enabled){
    identityEditing=enabled;
    $('#resetDeliveryImage').disabled=!enabled;
    $('#identityForm').querySelectorAll('.identity-image-actions button').forEach(button=>button.disabled=!enabled);
    identityEditFields.forEach(field=>{
      if(field.type==='file'||field.tagName==='SELECT'||field.type==='checkbox'||field.type==='radio')field.disabled=!enabled;
      else field.readOnly=!enabled;
    });
    editShareTextToggle.setAttribute('aria-pressed',String(enabled));
    editShareTextToggle.textContent=enabled?'🔓 Bloquear campos':'🔒 Liberar todos os campos';
  }
  setIdentityEditing(false);
  editShareTextToggle.addEventListener('click',()=>{
    if(identityEditing){setIdentityEditing(false);return;}
    const enteredPassword=window.prompt('Digite a senha do painel do proprietário para liberar os campos da aba Identidade.');
    if(enteredPassword===null)return;
    if(enteredPassword!==ownerPassword){toast('Senha incorreta. Os campos continuam bloqueados.');return;}
    setIdentityEditing(true);
    identityEditFields.find(field=>!field.disabled)?.focus();
  });
  $('.admin-tabs [data-tab="identity"]').addEventListener('click',()=>{
    editShareTextField.value=business.shareText||'Confira a vitrine de Assis Serviços Digitais';
    $('#editOrderMessage').value=normalizeOrderMessage(business.orderMessage);
    setIdentityEditing(false);
  });
  document.querySelectorAll('.admin-tabs .tab:not([data-tab="identity"])').forEach(tab=>tab.addEventListener('click',()=>setIdentityEditing(false)));
  adminDialog.addEventListener('close',()=>setIdentityEditing(false));
  const backToTopButton=$('#backToTop');
  function updateBackToTopVisibility(){if(backToTopButton)backToTopButton.hidden=window.scrollY<320;}
  window.addEventListener('scroll',updateBackToTopVisibility,{passive:true});
  backToTopButton?.addEventListener('click',()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  updateBackToTopVisibility();
  $('#cartLaunch').addEventListener('click',()=>{renderCart();$('#cartDialog').showModal();});
  $('#cartItems').addEventListener('click',event=>{const plus=event.target.closest('[data-cart-plus]');const minus=event.target.closest('[data-cart-minus]');const id=plus?.dataset.cartPlus||minus?.dataset.cartMinus;if(!id)return;const item=cart.find(entry=>entry.id===id);if(!item)return;if(plus)item.quantity++;else if(item.quantity>1)item.quantity--;else cart=cart.filter(entry=>entry.id!==id);renderCart();});
  const visualForm=$('#visualForm');
  const brandAppearance=makeHeroSettingsGroup('Aparência da marca');
  const brandAppearanceFields=brandAppearance.querySelector('.hero-settings-fields');
  const visualPageLabel=$('#visualPageColor').closest('label');
  for(const control of [...visualForm.querySelector('.form-grid').children]){
    if(control!==visualPageLabel)brandAppearanceFields.append(control);
  }
  configViews.more.append(configPanel.querySelector('#visualCartEnabled').closest('label'));
  const visualSave=visualForm.querySelector('.form-actions .primary-button');
  const visualReset=$('#resetVisual');
  const brandActions=document.createElement('div');
  brandActions.className='brand-appearance-actions';
  visualSave.type='button';
  visualSave.addEventListener('click',()=>{
    $('#visualPageColor').value=$('#configPageColor').value;
    visualForm.requestSubmit();
  });
  brandActions.append(visualReset,visualSave);
  const priceBadgeLabel=document.createElement('label');
  priceBadgeLabel.textContent='Cor de fundo do selo de preço';
  const priceBadgeInput=document.createElement('input');priceBadgeInput.type='color';priceBadgeInput.id='visualPriceBadgeBackground';
  priceBadgeInput.value=visualSettings.priceBadgeBackground||'#244637';priceBadgeInput.style.backgroundColor=priceBadgeInput.value;
  priceBadgeLabel.append(priceBadgeInput);brandAppearanceFields.append(priceBadgeLabel);
  priceBadgeInput.addEventListener('input',()=>{
    visualSettings.priceBadgeBackground=priceBadgeInput.value;
    priceBadgeInput.style.backgroundColor=priceBadgeInput.value;updateVisualPreview();
  });
  const priceColorRow=document.createElement('div');priceColorRow.className='price-color-row';
  priceBadgeLabel.replaceWith(priceColorRow);priceColorRow.append(priceBadgeLabel);
  const priceTextLabel=document.createElement('label');priceTextLabel.textContent='Cor dos números do preço';
  const priceTextInput=document.createElement('input');priceTextInput.type='color';priceTextInput.id='visualPriceBadgeText';
  priceTextInput.value=visualSettings.priceBadgeText||'#ffffff';priceTextInput.style.backgroundColor=priceTextInput.value;
  priceTextLabel.append(priceTextInput);priceColorRow.append(priceTextLabel);
  priceTextInput.addEventListener('input',()=>{visualSettings.priceBadgeText=priceTextInput.value;priceTextInput.style.backgroundColor=priceTextInput.value;updateVisualPreview();});
  brandAppearanceFields.append(brandActions);
  configViews.brand.append(brandAppearance);
  $('#configPageColor').addEventListener('input',()=>{
    $('#visualPageColor').value=$('#configPageColor').value;
  });
  visualReset.addEventListener('click',()=>{
    $('#configPageColor').value=visualSettings.page||visualDefaults.page;
    $('#configPageColor').style.backgroundColor=$('#configPageColor').value;
  });
  updateAffiliateField();
  $('.admin-tabs [data-tab="visual"]')?.remove();
  $('#ownerButton').disabled=true;
  void initializeCatalog().then(async()=>{
    try{
      $('#ownerButton').disabled=false;
      render();
      const availabilitySignature=()=>dishes.map(dish=>dish.id+':'+Number(isDishAvailable(dish,Date.now()))).join('|');
      let lastAvailability=availabilitySignature();
      window.setInterval(()=>{
        if(document.hidden)return;
        renderBusinessHours();
        const next=availabilitySignature();
        if(next!==lastAvailability){lastAvailability=next;render();}
      },15000);
      await retryPendingSheetWrites();
      await loadFromSheet();
      void refreshAudioLibrary(true).catch(error=>console.error('Não foi possível carregar os áudios:',error));
      let liveRefreshTask=null;
      const refreshLiveData=()=>{
        if(document.hidden||adminDialog.open||$('#foodDialog').open||$('#cartDialog').open||catalogPending||catalogSyncBusy)return Promise.resolve();
        if(liveRefreshTask)return liveRefreshTask;
        liveRefreshTask=(async()=>{await retryPendingSheetWrites();await loadFromSheet();try{await refreshAudioLibrary(false);}catch(error){console.error('Não foi possível atualizar a lista de áudios:',error);}})().finally(()=>{liveRefreshTask=null;});
        return liveRefreshTask;
      };
      window.setInterval(()=>{void refreshLiveData();},30000);
      window.addEventListener('focus',()=>{void refreshLiveData();});
      window.addEventListener('online',()=>{void refreshLiveData();});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshLiveData();});
    }finally{document.body.classList.add('catalog-ready');}
  });
})();
