const KEY='saberplus_products';
const WHATSAPP_NUMBER=window.SABERPLUS_WHATSAPP || '';
let cart=[];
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
async function loadProducts(){
 const areaOld=document.getElementById('dynamic-products');
 if(areaOld)areaOld.remove();

 const section=document.createElement('section');
 section.id='dynamic-products';
 section.innerHTML='<small>SABERPLUS COLLECTION</small><h2>منتجات المتجر</h2><div class="cards" id="dynamic-cards"><p>جاري تحميل المنتجات...</p></div>';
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
  if(error)throw error;
  cachedProducts=(data||[]).map(p=>({
   id:p.id,name:p.name,category:p.category,description:p.description,
   price:p.price,originalPrice:p.original_price,
   photo:p.image_url,available:p.available
  }));
  if(!cachedProducts.length){
   area.innerHTML='<p>لا توجد منتجات منشورة حالياً.</p>';
   return;
  }
  area.innerHTML=cachedProducts.map(p=>{
   const image=validImage(p.photo);
   return `<article class="store-product">
    <div class="picture blue">${image?`<img src="${safe(image)}" alt="${safe(p.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`:'🎮'}</div>
    <h3><a class="product-link" href="product.html?id=${encodeURIComponent(p.id)}">${safe(p.name)}</a></h3>
    <p>${safe(p.category)}</p>
    ${p.description?`<p>${safe(p.description)}</p>`:''}
    ${p.available===false?'<span class="stock-out">غير متوفر حالياً</span>':'<span class="stock-in">متوفر</span>'}
    ${Number(p.originalPrice)>Number(p.price)?`<p class="old-price">${Number(p.originalPrice).toLocaleString('ar-DZ')} دج</p><span class="sale-badge">عرض خاص</span>`:''}
    <strong>${Number(p.price).toLocaleString('ar-DZ')} دج</strong>
    <a class="mainbtn" href="product.html?id=${encodeURIComponent(p.id)}">تفاصيل المنتج</a>
    ${p.available===false?'<button class="mainbtn" disabled>غير متوفر</button>':`<button class="mainbtn whatsapp-btn" onclick="orderWhatsApp('${safe(p.id)}')">اطلب الآن عبر WhatsApp</button>`}
   </article>`;
  }).join('');
 }catch(e){
  console.error(e);
  area.innerHTML='<p>تعذر تحميل المنتجات. تحقق من الاتصال وإعدادات قاعدة البيانات.</p>';
 }
}
function orderWhatsApp(id){
 const p=cachedProducts.find(x=>x.id===id);
 if(!p)return;
 if(p.available===false){alert('هذا المنتج غير متوفر حالياً.');return;}
 if(!WHATSAPP_NUMBER){alert('رقم التواصل غير مضبوط حالياً.');return;}
 const message=`السلام عليكم، أريد الاستفسار عن المنتج التالي من متجر SaberPlus:\nالمنتج: ${p.name}\nالتصنيف: ${p.category}\nالسعر: ${Number(p.price).toLocaleString('ar-DZ')} دج`;
 window.open('https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(message),'_blank');
}
function addToCart(id){
 const p=cachedProducts.find(x=>x.id===id);
 if(!p)return;
 cart.push(p);updateCart();
 alert('تمت إضافة '+p.name+' إلى سلة العرض.');
}
function updateCart(){
 const count=$('count');
 if(count)count.textContent=cart.length;
}
function showCart(){
 if(!cart.length){alert('سلة العرض فارغة حالياً.');return;}
 const total=cart.reduce((s,p)=>s+Number(p.price||0),0);
 alert('عدد المنتجات: '+cart.length+'\nالمجموع: '+total.toLocaleString('ar-DZ')+' دج\n\nهذه سلة تجريبية وليست طلب شراء حقيقياً.');
}
window.addEventListener('DOMContentLoaded',()=>{
 loadProducts();
 updateCart();
});
