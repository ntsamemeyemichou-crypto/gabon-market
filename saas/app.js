(() => {
 const cfg=window.MARKET_CONFIG||{};
 const client=window.supabase&&cfg.supabaseUrl&&cfg.supabaseAnonKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 const $=id=>document.getElementById(id), notice=t=>{$('notice').textContent=t};
 $('openAuth').onclick=()=>{$('authModal').hidden=false};
 $('closeAuth').onclick=()=>{$('authModal').hidden=true};
 $('goWorkspace').onclick=()=>{$('authModal').hidden=true};
 if(!client){notice("La connexion à la base de données n'est pas configurée.");return;}
 let currentUser=null,currentStore=null,orderChannel=null,lastSeenOrderId=null;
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
  await loadOrders();
  subscribeToOrders();
 }

 function subscribeToOrders(){
  if(!currentStore||!client.channel)return;
  if(orderChannel){client.removeChannel(orderChannel);orderChannel=null;}
  orderChannel=client.channel('saas-orders-'+currentStore.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'saas_orders',filter:'store_id=eq.'+currentStore.id},payload=>{
    const order=payload.new||{};
    if(order.id!==lastSeenOrderId){
     notice('Nouvelle demande reçue : '+(order.product_name||'un produit')+'.');
     if('Notification' in window&&Notification.permission==='granted'){
      new Notification('Nouvelle demande sur Nova SaaS',{body:(order.product_name||'Produit')+' · '+(order.customer_name||'Client')});
     }
    }
    lastSeenOrderId=order.id||lastSeenOrderId;
    loadOrders();
   }).subscribe();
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
 async function loadOrders(){
  const {data,error}=await client.from('saas_orders').select('*').eq('store_id',currentStore.id).order('created_at',{ascending:false}).limit(100);
  if(error){notice('Commandes : '+error.message);return;}
  const all=data||[];if(all.length)lastSeenOrderId=all[0].id;const pending=all.filter(o=>o.status==='new').length, done=all.filter(o=>o.status==='completed').length;
  $('orderStats').innerHTML='<div><small>Total demandes</small><b>'+all.length+'</b></div><div><small>Nouvelles</small><b>'+pending+'</b></div><div><small>Terminées</small><b>'+done+'</b></div>';
  $('orderList').innerHTML='';
  if(!all.length){$('orderList').innerHTML='<p class="empty-state">Aucune demande reçue pour le moment.</p>';return;}
  const labels={new:'Nouvelle',processing:'En cours',completed:'Terminée',cancelled:'Annulée'};
  all.forEach(o=>{
   const card=document.createElement('article');card.className='order-card';
   card.innerHTML='<div class="order-top"><b>'+escapeHtml(o.product_name)+'</b><span class="order-status">'+labels[o.status]+'</span></div><p><b>'+escapeHtml(o.customer_name)+'</b> · '+escapeHtml(o.customer_phone)+'</p><p>'+o.quantity+' × '+Number(o.unit_price_xaf).toLocaleString('fr-FR')+' FCFA = <strong>'+Number(o.quantity*o.unit_price_xaf).toLocaleString('fr-FR')+' FCFA</strong></p>'+(o.customer_message?'<p class="order-message">'+escapeHtml(o.customer_message)+'</p>':'')+'<small>'+new Date(o.created_at).toLocaleString('fr-FR')+'</small><label>État de la demande<select class="order-state"><option value="new">Nouvelle</option><option value="processing">En cours</option><option value="completed">Terminée</option><option value="cancelled">Annulée</option></select></label>';
   const select=card.querySelector('select');select.value=o.status;
   select.onchange=async()=>{const {error}=await client.from('saas_orders').update({status:select.value}).eq('id',o.id).eq('store_id',currentStore.id);if(error){notice(error.message);select.value=o.status;}else{notice('Statut mis à jour.');await loadOrders();}};
   $('orderList').appendChild(card);
  });
 }
 $('enableAlerts').onclick=async()=>{
  if(!('Notification' in window)){notice('Les notifications ne sont pas disponibles sur ce navigateur.');return;}
  const permission=await Notification.requestPermission();
  notice(permission==='granted'?'Les alertes sont activées sur cet appareil.':'Les alertes ne sont pas autorisées.');
  $('enableAlerts').textContent=permission==='granted'?'Alertes activées':'Activer les alertes';
 };
 $('signUp').onclick=async()=>{const email=$('email').value.trim(),password=$('password').value;if(password.length<8){notice('Choisis un mot de passe de 8 caractères minimum.');return;}const {data,error}=await client.auth.signUp({email,password});notice(error?error.message:(data.session?'Compte créé et connecté.':'Compte créé. Vérifie ton e-mail si une confirmation est demandée.'));await refresh();};
 $('signIn').onclick=async()=>{const {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});notice(error?error.message:'Connexion réussie.');await refresh();};
 $('signOut').onclick=async()=>{if(orderChannel){await client.removeChannel(orderChannel);orderChannel=null;}lastSeenOrderId=null;await client.auth.signOut();notice('Déconnecté.');await refresh();};
 $('storeForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={owner_id:currentUser.id,name:f.get('name').trim(),slug:f.get('slug').trim().toLowerCase(),city:f.get('city').trim(),description:f.get('description').trim()};const {error}=await client.from('saas_stores').insert(payload);if(error){notice(error.message);return;}notice('Ta boutique est créée !');await loadStore();};
 $('productForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={store_id:currentStore.id,name:f.get('name').trim(),price_xaf:Number(f.get('price')),image_url:f.get('image_url').trim()||null,description:f.get('description').trim()};const {error}=await client.from('saas_products').insert(payload);if(error){notice(error.message);return;}e.currentTarget.reset();notice('Produit ajouté à ta boutique.');await loadProducts();};
 client.auth.onAuthStateChange(()=>setTimeout(refresh,0));refresh();
})();