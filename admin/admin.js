const $=id=>document.getElementById(id);
const ROOT='https://api.github.com/repos/sm75z697k8-droid/Impulse-Gaming';
const FILE='data/products.json';
const categories={'video-games':'Video Games','consoles':'Consoles','controllers':'Controllers','pc-hardware':'PC Hardware','gaming-peripherals':'Gaming Peripherals','collectibles':'Blind Boxes & Collectibles'};
const format=new Intl.NumberFormat('en-MY',{style:'currency',currency:'MYR'});
let token='',head='',tree='',records=[],selected=null,dirty=false,busy=false;
let cover=null,gallery=[];
const form=$('editor');
const report=(message,error=false)=>{for(const id of ['status','editor-status']){$(id).textContent=message;$(id).dataset.error=String(error)}};
const money=sen=>Number.isSafeInteger(sen)?(sen/100).toFixed(2):'';
function parseSen(value) {
  const text=value.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) throw new Error('Enter a valid RM amount with up to two decimal places.');
  const [ringgit, cents='']=text.split('.');
  return Number(ringgit)*100+Number(cents.padEnd(2,'0'));
}
function setBusy(value, publishing=false){
  busy=value;
  for(const el of document.querySelectorAll('button,input,select,textarea'))el.disabled=value;
  $('save').textContent=publishing?'Publishing…':'Publish changes';
  form.setAttribute('aria-busy',String(publishing));
}
async function api(path,method='GET',body){
  if(!token)throw new Error('Connect to GitHub first.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),45000);
  try{
    const response=await fetch(ROOT+path,{method,cache:'no-store',redirect:'error',signal:controller.signal,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(!response.ok){
      const step=path.startsWith('/git/blobs')?'upload file':path.startsWith('/git/trees')?'prepare changes':path.startsWith('/git/commits')?'create commit':path.startsWith('/git/refs/')?'publish commit':'read catalogue';
      const reason=response.status===401?'Your token is invalid or expired.':response.status===403?'GitHub denied access. Check Contents: Read and write, repository access, or branch rules.':response.status===404?'Repository or resource not accessible. Check the selected repository and token permissions.':response.status===409||response.status===422?'GitHub rejected the change. Reconnect to check the latest catalogue and branch rules.':response.status===429?'GitHub rate limit reached. Try again later.':'Unexpected GitHub response.';
      throw new Error('Could not '+step+' (HTTP '+response.status+'). '+reason);
    }
    return await response.json();
  }catch(e){
    if(e.name==='AbortError')throw new Error('GitHub request timed out. Reconnect to verify whether the change was saved.');
    if(e instanceof TypeError)throw new Error('Could not reach GitHub. Check your connection and try again.');
    throw e;
  }finally{clearTimeout(timer)}
}
function decode(content){return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g,'')),c=>c.charCodeAt(0)))}
async function load(){
  const commit=await api('/commits/main');
  const file=await api('/contents/'+FILE+'?ref='+commit.sha);
  const data=JSON.parse(decode(file.content));
  if(!Array.isArray(data))throw new Error('Invalid catalogue.');
  head=commit.sha;tree=commit.commit.tree.sha;records=data;
}
function safeImage(value){
  if(typeof value!=='string'||!value)return '';
  if(value.startsWith('./assets/images/'))return '../'+value.slice(2);
  if(value.startsWith('https://'))return value;
  return '';
}
function renderList(){
  const list=$('list');list.replaceChildren();
  const filter=$('filter').value.toLowerCase();
  for(const item of records.filter(p=>(p.name+' '+p.brand).toLowerCase().includes(filter))){
    const b=document.createElement('button');b.type='button';b.className='product-row';b.setAttribute('aria-current',String(selected===item.id));
    const src=safeImage(item.image);
    if(src){const image=document.createElement('img');image.src=src;image.alt='';b.append(image)}
    const text=document.createElement('span');text.textContent=item.name;
    const small=document.createElement('small');small.textContent=(Number.isSafeInteger(item.priceSen)?format.format(item.priceSen/100):'No price')+' · '+(item.published===false?'Hidden':'Visible');text.append(small);b.append(text);
    b.addEventListener('click',()=>{if(!busy&&(!dirty||confirm('Discard unsaved edits?')))edit(item.id)});
    list.append(b);
  }
}
function showCover(src){$('cover-preview').hidden=!src;$('cover-empty').hidden=!!src;if(src)$('cover-preview').src=src;else $('cover-preview').removeAttribute('src')}
function showGallery(p){
  const el=$('gallery-preview');el.replaceChildren();
  for(const src of [...(p?.gallery||[]).map(x=>safeImage(x.image)),...gallery.map(x=>x.url)].filter(Boolean)){
    const img=document.createElement('img');img.src=src;img.alt='Gallery image';el.append(img)
  }
}
function edit(id){
  selected=id;const p=records.find(x=>x.id===id);HTMLFormElement.prototype.reset.call(form);cover=null;gallery=[];
  $('editor-title').textContent=p?'Edit product':'Add product';
  $('name').value=p?.name||'';$('brand').value=p?.brand||'';$('category').value=p?.categoryId||'video-games';
  $('description').value=p?.description||'';$('price').value=money(p?.priceSen);$('original').value=money(p?.originalPriceSen);
  $('availability').value=p?.availability||'unknown';$('demo').checked=p?!!p.demoOffer:true;
  $('alt').value=p?.alt||'';$('published').checked=p?p.published!==false:true;
  for(const checkbox of form.querySelectorAll('[name=placement]'))checkbox.checked=(p?.placements||['new-arrivals']).includes(checkbox.value);
  showCover(safeImage(p?.image));showGallery(p);dirty=false;renderList()
}
async function photo(file){
  if(file.size>25*1024*1024)throw new Error('Choose a photo under 25 MB.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    if(!img.naturalWidth||!img.naturalHeight)throw new Error('Invalid image.');
    const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',.86);
    if(!data.startsWith('data:image/jpeg;base64,'))throw new Error('Photo conversion failed.');
    return {base64:data.split(',')[1],url:data}
  }catch(e){throw new Error('Unable to prepare '+file.name+'. Use a JPEG or PNG photo.')}finally{URL.revokeObjectURL(url)}
}
$('cover').addEventListener('change',async()=>{
  const file=$('cover').files[0];if(!file)return;
  setBusy(true);try{cover=await photo(file);showCover(cover.url);dirty=true;report('Cover ready to publish.')}catch(e){report(e.message,true);$('cover').value=''}finally{setBusy(false)}
});
$('gallery').addEventListener('change',async()=>{
  const files=Array.from($('gallery').files);if(!files.length)return;
  if(files.length>8){report('Choose no more than eight gallery photos per save.',true);$('gallery').value='';return}
  setBusy(true);try{const prepared=[];for(const file of files)prepared.push(await photo(file));gallery=prepared;showGallery(records.find(x=>x.id===selected));dirty=true;report(gallery.length+' gallery photos ready.')}catch(e){report(e.message,true);$('gallery').value=''}finally{setBusy(false)}
});
$('login').addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  token=$('token').value.trim();$('token').value='';
  setBusy(true);
  try{
    await load();
    edit(records[0]?.id||null);
    $('connect').hidden=true;$('workspace').hidden=false;$('logout').hidden=false;
    report('Catalogue loaded. Write permission is checked when publishing.');
  }catch(e){
    token='';$('connect').hidden=false;$('workspace').hidden=true;$('logout').hidden=true;
    report(e.message,true);
  }finally{setBusy(false)}
});
$('logout').addEventListener('click',()=>{
  if(busy||(dirty&&!confirm('Discard unsaved edits and lock?')))return;
  token='';records=[];cover=null;gallery=[];dirty=false;selected=null;HTMLFormElement.prototype.reset.call(form);$('list').replaceChildren();$('gallery-preview').replaceChildren();showCover('');
  $('workspace').hidden=true;$('connect').hidden=false;$('logout').hidden=true;report('Catalogue locked.');
});
$('add').addEventListener('click',()=>{if(!busy&&(!dirty||confirm('Discard unsaved edits?')))edit(null)});
$('discard-edits').addEventListener('click',()=>{if(!busy&&(!dirty||confirm('Discard unsaved edits?')))edit(selected)});
$('filter').addEventListener('input',renderList);
form.addEventListener('input',()=>{dirty=true});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
async function blobEntry(path,content,encoding){
  const result=await api('/git/blobs','POST',{content,encoding});
  return {path,mode:'100644',type:'blob',sha:result.sha};
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy){report('Another operation is still running.');return}
  if(!token){report('Connect to GitHub before publishing.',true);return}
  report('Checking product information…');
  const old=records.find(p=>p.id===selected);
  let priceSen,originalPriceSen;
  try{
    if(!$('name').value.trim())throw new Error('Enter the product name.');
    if(!$('brand').value.trim())throw new Error('Enter the brand.');
    if(!Object.prototype.hasOwnProperty.call(categories,$('category').value))throw new Error('Choose a product category.');
    if(!$('price').value.trim())throw new Error('Enter the selling price in RM.');
    priceSen=parseSen($('price').value);
    if($('original').value.trim()){originalPriceSen=parseSen($('original').value);if(originalPriceSen<=priceSen)throw new Error('Original price must exceed selling price.')}
    if(!cover&&!old?.image)throw new Error('Choose a cover image.');
  }catch(e){report(e.message,true);return}
  setBusy(true,true);
  try{
    report('Checking catalogue version…');
    const latest=await api('/git/ref/heads/main');if(latest.object.sha!==head)throw new Error('Repository changed since you connected. Your edits are still here. Copy them if needed, then reconnect to load the latest version.');
    const id=old?.id||'product-'+crypto.randomUUID();
    const p={...old,id,name:$('name').value.trim(),brand:$('brand').value.trim(),categoryId:$('category').value,category:categories[$('category').value],description:$('description').value.trim(),priceSen,availability:$('availability').value,demoOffer:$('demo').checked,published:$('published').checked,placements:Array.from(form.querySelectorAll('[name=placement]:checked'),c=>c.value),alt:$('alt').value.trim()||$('name').value.trim()};
    if(originalPriceSen===undefined)delete p.originalPriceSen;else p.originalPriceSen=originalPriceSen;
    const entries=[];
    async function upload(photo,kind){
      const path='assets/images/products/'+id+'/'+kind+'-'+crypto.randomUUID()+'.jpg';
      entries.push(await blobEntry(path,photo.base64,'base64'));return './'+path;
    }
    if(cover){
      report('Uploading cover…');
      p.image=await upload(cover,'cover');
      if(!p.credit)p.credit={author:'Store upload'};
      p.coverCredit='Store upload';
      if(Array.isArray(p.variants)){
        p.variants=p.variants.map(v=>{
          if(v.id!==p.defaultVariantId)return v;
          const rest=(v.gallery||[]).filter(entry=>entry.image!==v.image);
          return {...v,image:p.image,gallery:[{image:p.image,alt:p.alt},...rest]};
        });
      }
    }
    if(gallery.length){p.gallery=[...(p.gallery||[])];for(let i=0;i<gallery.length;i++){report('Uploading gallery '+(i+1)+' of '+gallery.length+'…');p.gallery.push({image:await upload(gallery[i],'gallery'),alt:p.name+' – gallery image '+(p.gallery.length+1)});}}
    const next=old?records.map(item=>item.id===id?p:item):[p,...records];
    report('Saving product information…');
    entries.push(await blobEntry(FILE,JSON.stringify(next,null,2)+'\n','utf-8'));
    report('Preparing catalogue update…');
    const updatedTree=await api('/git/trees','POST',{base_tree:tree,tree:entries});
    report('Creating GitHub commit…');
    const commit=await api('/git/commits','POST',{message:'Catalogue: '+(old?'update ':'add ')+p.name,tree:updatedTree.sha,parents:[head]});
    report('Publishing to store…');
    await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
    records=next;head=commit.sha;tree=updatedTree.sha;dirty=false;
    try{edit(id)}catch(e){
      report('Published to GitHub ('+head.slice(0,7)+'), but the editor could not refresh. Reconnect before editing again.',true);
      return;
    }
    report('Published to GitHub ('+head.slice(0,7)+'). Store updates after GitHub Pages deploys; reload the storefront to see changes.');
  }catch(e){report(e.message+' No catalogue update confirmed; reconnect to verify before retrying.',true)}finally{setBusy(false)}
});
