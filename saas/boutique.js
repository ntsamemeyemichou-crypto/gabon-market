(() => {
 const cfg=window.MARKET_CONFIG||{},root=document.getElementById('publicProducts'),intro=document.getElementById('storeIntro');
 const client=window.supabase&&cfg.supabaseUrl&&cfg.supabaseAnonKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const slug=new URLSearchParams(location.search).get('store');
 if(!client){root.innerHTML='<p class="public-status">La boutique ne peut pas être chargée pour le moment.</p>';return;}
 if(!slug){intro.innerHTML='<h1>Boutique introuvable</h1><p>Le lien de cette boutique est incomplet.</p>';root.innerHTML='';return;}
 async function load(){
  const {data:store,error}=await client.from('saas_stores').select('id,name,description,city').eq('slug',slug).eq('status','active').maybeSingle();
  if(error||!store){intro.innerHTML='<h1>Boutique introuvable</h1><p>Cette boutique n’existe pas ou n’est pas disponible.</p>';root.innerHTML='';return;}
  document.title=store.name+' — Nova SaaS';
  intro.innerHTML='<span class="eyebrow">BOUTIQUE EN LIGNE</span><h1>'+esc(store.name)+'</h1><p>'+esc(store.description||'Bienvenue dans notre boutique.')+'</p><small>'+esc(store.city)+' · Prix en FCFA</small>';
  const {data:products,error:productError}=await client.from('saas_products').select('id,name,description,price_xaf,image_url').eq('store_id',store.id).eq('is_active',true).order('created_at',{ascending:false});
  if(productError){root.innerHTML='<p class="public-status">Impossible de charger les produits.</p>';return;}
  if(!products.length){root.innerHTML='<p class="public-status">Cette boutique n’a pas encore ajouté de produits.</p>';return;}
  root.innerHTML=products.map(p=>'<article class="public-product">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="no-image">📦</div>')+'<div class="public-product-body"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||'')+'</p><div class="public-price">'+Number(p.price_xaf).toLocaleString('fr-FR')+' FCFA</div></div></article>').join('');
 }
 load();
})();