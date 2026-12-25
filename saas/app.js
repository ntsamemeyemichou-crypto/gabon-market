(() => {
 const cfg=window.MARKET_CONFIG||{};
 const client=window.supabase&&cfg.supabaseUrl&&cfg.supabaseAnonKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 const $=id=>document.getElementById(id), notice=t=>{$('notice').textContent=t};
 $('openAuth').onclick=()=>{$('authModal').hidden=false};
 $('closeAuth').onclick=()=>{$('authModal').hidden=true};
 $('goWorkspace').onclick=()=>{$('authModal').hidden=true};
 if(!client){notice("La connexion à la base de données n'est pas configurée. Vérifie la configuration Supabase du site.");return;}
 let currentUser=null;
 async function refresh(){const {data:{user}}=await client.auth.getUser();currentUser=user;$('authBox').hidden=!!user;$('storeBox').hidden=!user;$('openAuth').textContent=user?'Mon espace':'Connexion';if(user){$('userEmail').textContent=user.email||'Compte connecté';await loadStore();}}
 async function loadStore(){const {data,error}=await client.from('saas_stores').select('*').eq('owner_id',currentUser.id).maybeSingle();if(error){notice(error.message);return;}if(data){$('storeForm').hidden=true;$('myStore').innerHTML='<div class="store-link"><b>'+escapeHtml(data.name)+'</b><br>Adresse : '+location.origin+location.pathname.replace(/index\.html$/,'')+'boutique.html?store='+encodeURIComponent(data.slug)+'<br>Offre : '+escapeHtml(data.plan.toUpperCase())+'</div>';}else{$('storeForm').hidden=false;$('myStore').textContent='';}}
 function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 $('signUp').onclick=async()=>{const {error}=await client.auth.signUp({email:$('email').value,password:$('password').value});notice(error?error.message:'Compte créé. Vérifie ton e-mail si une confirmation est demandée.');await refresh();};
 $('signIn').onclick=async()=>{const {error}=await client.auth.signInWithPassword({email:$('email').value,password:$('password').value});notice(error?error.message:'Connexion réussie.');await refresh();};
 $('signOut').onclick=async()=>{await client.auth.signOut();notice('Déconnecté.');await refresh();};
 $('storeForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={owner_id:currentUser.id,name:f.get('name').trim(),slug:f.get('slug').trim().toLowerCase(),city:f.get('city').trim(),description:f.get('description').trim()};const {error}=await client.from('saas_stores').insert(payload);if(error){notice(error.message);return;}notice('Ta boutique est créée !');await loadStore();};
 client.auth.onAuthStateChange(()=>setTimeout(refresh,0));refresh();
})();