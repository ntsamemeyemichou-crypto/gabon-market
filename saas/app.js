(() => {
 const cfg=window.MARKET_CONFIG||{};
 const client=window.supabase&&cfg.supabaseUrl&&cfg.supabaseAnonKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 const $=id=>document.getElementById(id), notice=t=>{$('notice').textContent=t};
 $('openAuth').onclick=()=>{$('authModal').hidden=false};
 $('closeAuth').onclick=()=>{$('authModal').hidden=true};
 $('goWorkspace').onclick=()=>{$('authModal').hidden=true};
 if(!client){notice("La connexion à la base de données n'est pas configurée.");return;}
 let currentUser=null,currentStore=null;
 const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shopUrl=slug=>new URL('boutique.html?store='+encodeURIComponent(slug),location.href).href;
 async function refresh(){
  const {data:{user}}=await client.auth.getUser();currentUser=user;
  $('authBox').hidden=!!user;$('storeBox').hidden=!user;$('openAuth').textContent=user?'Mon espace':'Connexion';
  if(user){$('userEmail').textContent=user.email||'Compte connecté';await loadStore();}
 }
 async function loadStore(){
  const {data,error}=await client.from('saas_stores').select('*').eq('owner_id',currentUser.id).maybeSingle();
  if(error){notice(error.message);return;}
  currentStore=data;
  $('storeForm').hidden=!!data;$('storeTools').hidden=!data;
  if(!data){$('myStore').innerHTML='';$('productList').innerHTML='';return;}
  const url=shopUrl(data.slug);
  $('myStore').innerHTML='<div class="store-link"><b>'+escapeHtml(data.name)+'</b><br><span>'+escapeHtml(data.city)+'</span><br><a href="'+escapeHtml(url)+'" target="_blank" rel="noopener">Ouvrir ma boutique ↗</a><button type="button" id="copyShopLink" class="link-btn">Copier le lien</button><br><small>Forfait : '+escapeHtml(data.plan.toUpperCase())+'</small></div>';
  $('copyShopLink').onclick=async()=>{try{await navigator.clipboard.writeText(url);notice('Lien copié.');}catch{notice(url);}};
  await loadProducts();
 }
 async function loadProducts(){
  const {data,error}=await client.from('saas_products').select('*').eq('store_id',currentStore.id).order('created_at',{ascending:false});
  if(error){notice(error.message);return;}
  $('productList').innerHTML='';
  if(!data.length){$('productList').innerHTML='<p class="empty-state">Aucun produit pour le moment. Ajoute ton premier article.</p>';return;}
  for(const p of data){
   const item=document.createElement('article');item.className='managed-product';
   const img=p.image_url?'<img src="'+escapeHtml(p.image_url)+'" alt="" loading="lazy">':'<div class="product-placeholder">📦</div>';
   item.innerHTML=img+'<div class="managed-info"><b>'+escapeHtml(p.name)+'</b><small>'+Number(p.price_xaf).toLocaleString('fr-FR')+' FCFA</small><p>'+escapeHtml(p.description)+'</p></div><button class="link-btn delete-product" type="button">Supprimer</button>';
   item.querySelector('button').onclick=async()=>{if(!confirm('Supprimer ce produit ?'))return;const {error}=await client.from('saas_products').delete().eq('id',p.id).eq('store_id',currentStore.id);if(error)notice(error.message);else{notice('Produit supprimé.');await loadProducts();}};
   $('productList').appendChild(item);
  }
 }
 $('signUp').onclick=async()=>{const email=$('email').value.trim(),password=$('password').value;if(password.length<8){notice('Choisis un mot de passe de 8 caractères minimum.');return;}const {data,error}=await client.auth.signUp({email,password});notice(error?error.message:(data.session?'Compte créé et connecté.':'Compte créé. Vérifie ton e-mail si une confirmation est demandée.'));await refresh();};
 $('signIn').onclick=async()=>{const {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});notice(error?error.message:'Connexion réussie.');await refresh();};
 $('signOut').onclick=async()=>{await client.auth.signOut();notice('Déconnecté.');await refresh();};
 $('storeForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={owner_id:currentUser.id,name:f.get('name').trim(),slug:f.get('slug').trim().toLowerCase(),city:f.get('city').trim(),description:f.get('description').trim()};const {error}=await client.from('saas_stores').insert(payload);if(error){notice(error.message);return;}notice('Ta boutique est créée !');await loadStore();};
 $('productForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={store_id:currentStore.id,name:f.get('name').trim(),price_xaf:Number(f.get('price')),image_url:f.get('image_url').trim()||null,description:f.get('description').trim()};const {error}=await client.from('saas_products').insert(payload);if(error){notice(error.message);return;}e.currentTarget.reset();notice('Produit ajouté à ta boutique.');await loadProducts();};
 client.auth.onAuthStateChange(()=>setTimeout(refresh,0));refresh();
})();