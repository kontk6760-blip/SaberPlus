const KEY='saberplus_products';
const WHATSAPP_NUMBER=window.SABERPLUS_WHATSAPP || '';
let cart=[];
try {
 cart=JSON.parse(localStorage.getItem('saberplus_cart') || '[]');
 if(!Array.isArray(cart)) cart=[];
} catch(e) { cart=[]; }
let cachedProducts=[];
const $=id=>document.getElementById(id);

function safe(v){
 return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function validImage(value){
 if(typeof value==='string' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(value))return value;
 try{
  const u=new URL(value);
  return ['http:','https:'].includes(u.protocol)?u.href:'';
 }catch(e){return '';}
}

let activeCategory = 'الكل';
let productSearchQuery = '';

function renderProductCards(){
 const area = document.getElementById('dynamic-cards');
 if(!area) return;

 const q = productSearchQuery.trim().toLocaleLowerCase();

 const filtered = cachedProducts.filter(p=>{
  const matchesCategory = activeCategory === 'الكل' || p.category === activeCategory;
  const text = [p.name,p.category,p.description].join(' ').toLocaleLowerCase();
  return matchesCategory && (!q || text.includes(q));
 });

 if(!filtered.length){
  area.innerHTML = '<div class="empty-state">لا توجد منتجات تطابق بحثك. جرّب كلمة أخرى أو تصنيفاً مختلفاً.</div>';
  return;
 }

 area.innerHTML = filtered.map(p=>{
  const image = validImage(p.photo);
  return `<article class="store-product">
   <div class="picture blue">${image?`<img src="${safe(image)}" alt="${safe(p.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`:'🎮'}</div>
   <h3><a class="product-link" href="product.html?id=${encodeURIComponent(p.id)}">${safe(p.name)}</a></h3>
   <p>${safe(p.category)}</p>
   ${p.description?`<p>${safe(p.description)}</p>`:''}
   ${p.available===false?'<span class="stock-out">غير متوفر حالياً</span>':'<span class="stock-in">متوفر</span>'}
   ${Number(p.originalPrice)>Number(p.price)?`<p class="old-price">${Number(p.originalPrice).toLocaleString('ar-DZ')} دج</p><span class="sale-badge">عرض خاص</span>`:''}
   <strong>${Number(p.price).toLocaleString('ar-DZ')} دج</strong>
   <a class="mainbtn" href="product.html?id=${encodeURIComponent(p.id)}">تفاصيل المنتج</a>
   ${p.available===false?'':`<button class="mainbtn add-cart-btn" onclick="addToCart('${safe(p.id)}')">أضف إلى السلة 🛒</button>`}
   ${p.available===false?'<button class="mainbtn" disabled>غير متوفر</button>':`<button class="mainbtn whatsapp-btn" onclick="orderWhatsApp('${safe(p.id)}')">استفسر عبر WhatsApp</button>`}
  </article>`;
 }).join('');
}

function renderProductFilters(){
 const categories = ['الكل', ...new Set(
  cachedProducts.map(p=>String(p.category||'').trim()).filter(Boolean)
 )];

 const categoryArea = document.getElementById('product-categories');
 if(!categoryArea) return;

 categoryArea.innerHTML = categories.map(category=>
  `<button type="button" class="category-chip ${category===activeCategory?'active':''}" data-category="${safe(category)}">${safe(category)}</button>`
 ).join('');

 categoryArea.querySelectorAll('.category-chip').forEach(button=>{
  button.addEventListener('click',()=>{
   activeCategory = button.dataset.category;
   renderProductFilters();
   renderProductCards();
  });
 });
}

async function loadProducts(){
 const areaOld=document.getElementById('dynamic-products');
 if(areaOld) areaOld.remove();

 const section=document.createElement('section');
 section.id='dynamic-products';
 section.innerHTML=`
  <div class="products-tools">
   <label class="search-box">
    <span>⌕</span>
    <input id="product-search" type="search" placeholder="ابحث عن منتج..." aria-label="ابحث عن منتج">
   </label>
   <div class="category-heading">تصفح حسب التصنيف</div>
   <div class="category-list" id="product-categories"></div>
  </div>
  <div class="products-results-heading">
   <h2>منتجات المتجر</h2>
   <span id="products-result-count"></span>
  </div>
  <div class="cards" id="dynamic-cards"><p>جاري تحميل المنتجات...</p></div>`;
 $('products').appendChild(section);

 const area=document.getElementById('dynamic-cards');

 try{
  if(!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_KEY){
   throw new Error('إعدادات الاتصال غير مكتملة');
  }
  if(!window.saberClient){
   window.saberClient=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_KEY);
  }
  const {data,error}=await window.saberClient.from('products')
   .select('*').eq('published',true).order('created_at',{ascending:false});
  if(error) throw error;

  cachedProducts=(data||[]).map(p=>({
   id:p.id,name:p.name,category:p.category,description:p.description,
   price:p.price,originalPrice:p.original_price,
   photo:p.image_url,available:p.available
  }));

  syncCartWithProducts();

  const searchInput=document.getElementById('product-search');
  if(searchInput){
   searchInput.addEventListener('input',()=>{
    productSearchQuery=searchInput.value;
    renderProductCards();
   });
  }

  if(!cachedProducts.length){
   document.getElementById('product-categories').innerHTML='';
   area.innerHTML='<div class="empty-state">لا توجد منتجات منشورة حالياً.</div>';
   return;
  }

  activeCategory='الكل';
  productSearchQuery='';
  renderProductFilters();
  renderProductCards();

  const count=document.getElementById('products-result-count');
  if(count) count.textContent=`${cachedProducts.length} منتج`;
 }catch(e){
  console.error(e);
  area.innerHTML='<div class="empty-state">تعذر تحميل المنتجات. تحقق من الاتصال وإعدادات قاعدة البيانات.</div>';
 }
}

function orderWhatsApp(id){
 const p=cachedProducts.find(x=>String(x.id)===String(id));
 if(!p){alert('لم يتم العثور على المنتج. أعد تحميل الصفحة وانتظر ظهور المنتجات.');return;}
 if(p.available===false){alert('هذا المنتج غير متوفر حالياً.');return;}
 if(!WHATSAPP_NUMBER){alert('رقم التواصل غير مضبوط حالياً.');return;}
 const message=`السلام عليكم، أريد الاستفسار عن المنتج التالي من متجر SaberPlus:\nالمنتج: ${p.name}\nالتصنيف: ${p.category}\nالسعر: ${Number(p.price).toLocaleString('ar-DZ')} دج`;
 window.open('https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(message),'_blank');
}

function saveCart(){
 try { localStorage.setItem('saberplus_cart',JSON.stringify(cart)); }
 catch(e){ console.warn('تعذر حفظ السلة محلياً',e); }
}

function syncCartWithProducts(){
 cart=cart.filter(item=>
  item && cachedProducts.some(p=>p.id===item.id)
 ).map(item=>({
  id:item.id,
  qty:Math.max(1,Math.min(99,Number(item.qty)||1))
 }));
 saveCart();
 updateCart();
}

function addToCart(id){
 const p=cachedProducts.find(x=>String(x.id)===String(id));
 if(!p){alert('لم يتم العثور على المنتج. أعد تحميل الصفحة وانتظر ظهور المنتجات.');return;}
 if(p.available===false){
  alert('هذا المنتج غير متوفر حالياً.');
  return;
 }
 const existing=cart.find(item=>item.id===id);
 if(existing){
  existing.qty=Math.min(99,existing.qty+1);
 }else{
  cart.push({id,qty:1});
 }
 saveCart();
 updateCart();
 alert('تمت إضافة '+p.name+' إلى السلة.');
}

function updateCart(){
 const count=$('count');
 const total=cart.reduce((sum,item)=>sum+(Number(item.qty)||0),0);
 if(count)count.textContent=total;
}

function cartTotal(){
 return cart.reduce((sum,item)=>{
  const p=cachedProducts.find(x=>x.id===item.id);
  return sum+(p?Number(p.price||0)*item.qty:0);
 },0);
}

function showCart(){
 let modal=document.getElementById('cartModal');
 if(!modal){
  modal=document.createElement('div');
  modal.id='cartModal';
  modal.className='cart-modal';
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  modal.setAttribute('aria-label','سلة المنتجات');
  modal.onclick=e=>{if(e.target===modal)closeCart();};
  document.body.appendChild(modal);
 }
 renderCart();
 modal.classList.add('active');
 document.body.classList.add('cart-open');
}

function renderCart(){
 const modal=document.getElementById('cartModal');
 if(!modal)return;

 const rows=cart.map(item=>{
  const p=cachedProducts.find(x=>x.id===item.id);
  if(!p)return '';
  const image=validImage(p.photo);
  return `
   <article class="cart-item">
    <div class="cart-item-image">
     ${image?`<img src="${safe(image)}" alt="${safe(p.name)}">`:'🎮'}
    </div>
    <div class="cart-item-info">
     <h3>${safe(p.name)}</h3>
     <strong>${Number(p.price).toLocaleString('ar-DZ')} دج</strong>
     <div class="cart-quantity">
      <button onclick="changeCartQty('${safe(p.id)}',-1)" aria-label="تقليل الكمية">−</button>
      <span>${item.qty}</span>
      <button onclick="changeCartQty('${safe(p.id)}',1)" aria-label="زيادة الكمية">+</button>
     </div>
    </div>
    <button class="cart-remove" onclick="removeFromCart('${safe(p.id)}')" aria-label="حذف المنتج">حذف</button>
   </article>`;
 }).join('');

 modal.innerHTML=`
  <div class="cart-dialog">
   <div class="cart-heading">
    <h2>🛒 سلة مشترياتك</h2>
    <button class="cart-close" onclick="closeCart()" aria-label="إغلاق">×</button>
   </div>
   <div class="cart-content">
    ${rows || '<p class="cart-empty">السلة فارغة حالياً. أضف منتجاً للبدء.</p>'}
   </div>
   <div class="cart-summary">
    <div class="cart-total">
     <span>المجموع</span>
     <strong>${cartTotal().toLocaleString('ar-DZ')} دج</strong>
    </div>
    <div class="cart-payment">
     <h3>طريقة الدفع</h3>
     <label class="cart-payment-option">
      <input type="radio" name="cartPayment" value="ccp" checked disabled>
      <span>CCP - بريد الجزائر</span>
      <small>نسخة تجريبية، الدفع غير مفعّل حالياً</small>
     </label>
     <label class="cart-payment-option">
      <input type="radio" name="cartPayment" value="flexy" disabled>
      <span>Flexy - دفع رصيد الهاتف</span>
      <small>نسخة تجريبية، الدفع غير مفعّل حالياً</small>
     </label>
    </div>
    <p class="cart-disclaimer">هذه سلة تجريبية وليست عملية شراء أو دفع إلكتروني. لا تحوّل أي أموال.</p>
   </div>
  </div>`;
}

function changeCartQty(id,change){
 const item=cart.find(x=>x.id===id);
 if(!item)return;
 item.qty=Math.min(99,item.qty+change);
 if(item.qty<=0)cart=cart.filter(x=>x.id!==id);
 saveCart();
 updateCart();
 renderCart();
}

function removeFromCart(id){
 cart=cart.filter(x=>x.id!==id);
 saveCart();
 updateCart();
 renderCart();
}

function closeCart(){
 const modal=document.getElementById('cartModal');
 if(modal)modal.classList.remove('active');
 document.body.classList.remove('cart-open');
}

async function sendCartInquiry(){
 if(!cart.length)return;
 if(!WHATSAPP_NUMBER){
  alert('رقم التواصل غير مضبوط حالياً.');
  return;
 }
 const button=document.querySelector('.cart-whatsapp');
 if(button)button.disabled=true;
 const pendingTab=window.open('about:blank','_blank');
 try{
  if(!window.saberClient)throw new Error('الاتصال بقاعدة البيانات غير جاهز.');
  const {data:trackingCode,error}=await window.saberClient.rpc('submit_order',{
   p_items:cart.map(item=>({id:item.id,qty:item.qty}))
  });
  if(error)throw error;
  if(!trackingCode)throw new Error('لم يتم استلام رقم التتبع.');

  const lines=cart.map(item=>{
   const p=cachedProducts.find(x=>String(x.id)===String(item.id));
   return p?`- ${p.name} | الكمية: ${item.qty} | السعر: ${Number(p.price).toLocaleString('ar-DZ')} دج`:'';
  }).filter(Boolean);

  const message=`السلام عليكم، أريد الاستفسار عن المنتجات التالية من متجر SaberPlus:\n${lines.join('\n')}\nالمجموع التقريبي: ${cartTotal().toLocaleString('ar-DZ')} دج\nرقم تتبع الاستفسار: ${trackingCode}\nهذا طلب استفسار وليس عملية دفع.`;
  const whatsappUrl='https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(message);

  if(pendingTab){
   pendingTab.location.href=whatsappUrl;
  }else{
   alert('تم إنشاء طلب الاستفسار. رقم التتبع الخاص بك:\n'+trackingCode+'\nاحتفظ به لتتبع الحالة.');
   window.location.href=whatsappUrl;
  }
 }catch(error){
  if(pendingTab)pendingTab.close();
  console.error('تعذر إنشاء طلب الاستفسار:',error);
  alert('تعذر إنشاء طلب الاستفسار: '+(error.message||'خطأ غير معروف'));
 }finally{
  if(button)button.disabled=false;
 }
}

window.addToCart=addToCart;
window.showCart=showCart;
window.sendCartInquiry=sendCartInquiry;

window.addEventListener('DOMContentLoaded',()=>{
 loadProducts();
 updateCart();
});
