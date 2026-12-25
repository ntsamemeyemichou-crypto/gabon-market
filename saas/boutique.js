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
  root.innerHTML=products.map(p=>{
   const image=p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="no-image">📦</div>';
   return '<article class="public-product">'+image+'<div class="public-product-body"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||'')+'</p><div class="public-price">'+Number(p.price_xaf).toLocaleString('fr-FR')+' FCFA</div><button type="button" class="btn btn-primary order-open">Faire une demande</button><form class="customer-order" hidden><label>Ton nom<input name="customer_name" required minlength="2" maxlength="80"></label><label>Ton numéro de téléphone<input name="customer_phone" required minlength="6" maxlength="30" type="tel"></label><label>Quantité<input name="quantity" type="number" min="1" max="50" value="1" required></label><label>Message (facultatif)<textarea name="customer_message" maxlength="500"></textarea></label><button type="submit" class="btn btn-primary">Envoyer la demande</button><p class="order-feedback" role="status"></p></form></div></article>';
  }).join('');
  root.querySelectorAll('.public-product').forEach((card,i)=>{
   const product=products[i],form=card.querySelector('form'),open=card.querySelector('.order-open');
   open.onclick=()=>{form.hidden=!form.hidden;};
   form.onsubmit=async e=>{
    e.preventDefault();const fd=new FormData(form);
    const payload={store_id:store.id,product_id:product.id,product_name:'Produit',unit_price_xaf:1,quantity:Number(fd.get('quantity')),customer_name:fd.get('customer_name').trim(),customer_phone:fd.get('customer_phone').trim(),customer_message:fd.get('customer_message').trim()};
    const {error}=await client.from('saas_orders').insert(payload);
    const feedback=form.querySelector('.order-feedback');
    if(error){feedback.textContent='La demande n’a pas pu être envoyée. Réessaie plus tard.';return;}
    form.reset();form.hidden=true;open.hidden=true;
    const success=document.createElement('p');success.className='order-success';success.textContent='Demande envoyée ! Le commerçant pourra te recontacter.';
    card.querySelector('.public-product-body').appendChild(success);
   };
  });
 }
 load();
})();