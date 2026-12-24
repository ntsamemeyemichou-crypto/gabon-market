const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("fr-FR").format(n)+" FCFA";
const config=window.MARKET_CONFIG||{};
const hasConfig=Boolean(config.supabaseUrl&&config.supabaseAnonKey&&window.supabase);
const db=hasConfig?window.supabase.createClient(config.supabaseUrl,config.supabaseAnonKey):null;
let products=[],cart=read("mg_cart",[]),activeCategory="Tous",currentUser=null;

function read(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch{return fallback}}
function saveCart(){localStorage.setItem("mg_cart",JSON.stringify(cart))}
function showToast(message){$("toast").textContent=message;$("toast").classList.remove("hidden");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>$("toast").classList.add("hidden"),3000)}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escapeAttr(s=""){return escapeHtml(s)}
function openModal(id){$(id).classList.remove("hidden")}
function closeModal(id){$(id).classList.add("hidden")}
function normalizePhone(phone=""){let d=String(phone).replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);if(d.startsWith("0"))d="241"+d.slice(1);return d}

function render(){
 const query=$("searchInput").value.trim().toLocaleLowerCase("fr");
 const filtered=products.filter(p=>(activeCategory==="Tous"||p.category===activeCategory)&&[p.name,p.category,p.location,p.description].join(" ").toLocaleLowerCase("fr").includes(query));
 $("resultCount").textContent=filtered.length+" annonce(s)";
 $("productGrid").innerHTML=filtered.map(p=>`<article class="product-card"><div class="product-image">${p.image?'<img src="'+escapeAttr(p.image)+'" alt="'+escapeAttr(p.name)+'" loading="lazy">':'<span class="product-placeholder">🛍️</span>'}</div><div class="product-info"><span class="product-category">${escapeHtml(p.category)}</span><h3 title="${escapeAttr(p.name)}">${escapeHtml(p.name)}</h3><div class="product-price">${money(Number(p.price))}</div><div class="product-location">📍 ${escapeHtml(p.location)}</div><button class="add-button" data-add="${escapeAttr(p.id)}">Ajouter au panier +</button></div></article>`).join("");
 $("emptyState").classList.toggle("hidden",filtered.length!==0);
 $("productGrid").classList.toggle("hidden",filtered.length===0);
 $("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
}
async function loadListings(){
 if(!db){products=[];render();$("authMessage").textContent="La connexion au service est momentanément indisponible.";return}
 const {data,error}=await db.from("listings").select("id,title,description,category,price_xaf,city,image_url,contact_phone,created_at").eq("status","active").order("created_at",{ascending:false});
 if(error){console.error(error);showToast("Impossible de charger les annonces pour le moment.");return}
 products=(data||[]).map(p=>({id:p.id,name:p.title,price:p.price_xaf,category:p.category,location:p.city,description:p.description||"",image:p.image_url||"",phone:p.contact_phone||""}));
 render();
}
function updateAuthUI(user){
 currentUser=user;
 $("authPanel").classList.toggle("hidden",Boolean(user));
 $("sellForm").classList.toggle("hidden",!user);
 $("signOutBtn").classList.toggle("hidden",!user);
 $("authMessage").textContent=user?"Connecté : "+(user.email||"compte vendeur"):"Crée un compte ou connecte-toi pour publier tes produits.";
 if(user)showToast("Tu es connecté.");
}
async function startAuth(){
 if(!db){showToast("Le service de connexion n'est pas configuré.");return}
 const {data:{session}}=await db.auth.getSession();
 updateAuthUI(session?.user||null);
 db.auth.onAuthStateChange((_event,session)=>updateAuthUI(session?.user||null));
}
async function signIn(){
 const email=$("authEmail").value.trim(),password=$("authPassword").value;
 if(!email||!password){showToast("Entre ton e-mail et ton mot de passe.");return}
 const {error}=await db.auth.signInWithPassword({email,password});
 if(error){showToast(error.message);return}
 closeModal("sellModal");
}
async function signUp(){
 const email=$("authEmail").value.trim(),password=$("authPassword").value;
 if(!email||password.length<8){showToast("Entre un e-mail et un mot de passe de 8 caractères minimum.");return}
 const {data,error}=await db.auth.signUp({email,password});
 if(error){showToast(error.message);return}
 if(data.session){updateAuthUI(data.user);showToast("Compte créé. Tu peux publier ton annonce.");}
 else showToast("Compte créé. Vérifie ta boîte e-mail pour confirmer ton adresse.");
}
["sellTop","sellHero","sellBottom"].forEach(id=>$(id).addEventListener("click",()=>openModal("sellModal")));
$("openCart").addEventListener("click",()=>{renderCart();openModal("cartModal")});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id)}));
$("exploreBtn").addEventListener("click",()=>$("catalogue").scrollIntoView({behavior:"smooth"}));
$("searchInput").addEventListener("input",render);
$("categories").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x===b));render()});
$("resetSearch").addEventListener("click",()=>{$("searchInput").value="";activeCategory="Tous";document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x.dataset.category==="Tous"));render()});
$("productGrid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=products.find(x=>x.id===b.dataset.add);if(!p)return;const item=cart.find(x=>x.id===p.id);if(item)item.qty++;else cart.push({id:p.id,qty:1});saveCart();render();showToast("Produit ajouté au panier.")});
$("signInBtn").addEventListener("click",signIn);
$("signUpBtn").addEventListener("click",signUp);
$("signOutBtn").addEventListener("click",async()=>{await db.auth.signOut();updateAuthUI(null);showToast("Tu es déconnecté.")});

$("sellForm").addEventListener("submit",async e=>{
 e.preventDefault();
 if(!db||!currentUser){showToast("Connecte-toi avant de publier.");return}
 const f=new FormData(e.currentTarget),name=String(f.get("name")).trim(),phone=String(f.get("phone")).trim(),price=Number(f.get("price"));
 if(!name||!phone||!Number.isFinite(price)||price<=0){showToast("Vérifie les informations.");return}
 const payload={seller_id:currentUser.id,title:name,description:String(f.get("description")).trim(),category:String(f.get("category")),price_xaf:Math.round(price),city:String(f.get("location")).trim(),contact_phone:phone,image_url:String(f.get("image")).trim()||null,status:"active"};
 const {error}=await db.from("listings").insert(payload);
 if(error){console.error(error);showToast("Publication impossible : "+error.message);return}
 e.currentTarget.reset();closeModal("sellModal");activeCategory="Tous";$("searchInput").value="";document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x.dataset.category==="Tous"));await loadListings();showToast("Ton annonce est publiée en ligne !");
});

function renderCart(){
 const lines=cart.map(c=>{const p=products.find(x=>x.id===c.id);return p?{...p,qty:c.qty}:null}).filter(Boolean);
 $("cartItems").innerHTML=lines.length?lines.map(p=>`<div class="cart-line"><span>${escapeHtml(p.name)} × ${p.qty}<br><small>${money(p.price*p.qty)}</small></span><button data-remove="${escapeAttr(p.id)}">Retirer</button></div>`).join(""):"<p class='modal-intro'>Ton panier est vide pour le moment.</p>";
 $("cartTotal").textContent=money(lines.reduce((s,p)=>s+p.price*p.qty,0));
 $("contactSellers").disabled=!lines.length;
 $("contactSellers").style.opacity=lines.length?1:.5;
}
$("cartItems").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(!b)return;cart=cart.filter(x=>x.id!==b.dataset.remove);saveCart();render();renderCart()});
$("contactSellers").addEventListener("click",()=>{
 const lines=cart.map(c=>{const p=products.find(x=>x.id===c.id);return p?`• ${p.name} × ${c.qty} — ${money(p.price*c.qty)} (vendeur : ${p.phone||"contact non disponible"})`:null}).filter(Boolean);
 if(!lines.length)return;
 const message="Bonjour, je souhaite me renseigner sur ces produits sur Marché du Gabon :\n"+lines.join("\n")+"\nMerci.";
 const phone=lines.length===1?normalizePhone(products.find(p=>p.id===cart[0].id)?.phone):"";
 const url=phone?"https://wa.me/"+phone+"?text="+encodeURIComponent(message):"https://wa.me/?text="+encodeURIComponent(message);
 window.open(url,"_blank","noopener");
});
$("year").textContent=new Date().getFullYear();
render();
if(db){startAuth();loadListings()}else{products=[];render();$("authMessage").textContent="Le site attend sa configuration Supabase."}
