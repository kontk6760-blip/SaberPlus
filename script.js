const KEY='saberplus_products';
const WHATSAPP_NUMBER='213779382959';
let cart=[];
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

function loadProducts(){
 let products=[];
 try{products=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
 const old=document.getElementById('dynamic-products');
 if(old)old.remove();

 const section=document.createElement('section');
 section.id='dynamic-products';
 section.innerHTML=`
  <small>SABERPLUS COLLECTION</small>
  <h2>منتجات المتجر</h2>
  <div class="cards" id="dynamic-cards"></div>
 `;
 $('products').appendChild(section);

 const area=document.getElementById('dynamic-cards');

 if(!products.length){
  area.innerHTML='<p>المنتجات الجديدة ستظهر هنا بعد إضافتها من لوحة الإدارة.</p>';
  return;
 }

 area.innerHTML=products.map(p=>{
  const image=validImage(p.photo);
  return `
   <article class="store-product">
    <div class="picture blue">
     ${image?`<img src="${safe(image)}" alt="${safe(p.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`:'🎮'}
    </div>
    <h3><a class="product-link" href="product.html?id=${encodeURIComponent(p.id)}">${safe(p.name)}</a></h3>
    <p>${safe(p.category)}</p>
    ${p.description?`<p>${safe(p.description)}</p>`:''}
    ${p.available===false?'<span class="stock-out">غير متوفر حالياً</span>':'<span class="stock-in">متوفر</span>'}
    ${Number(p.originalPrice)>Number(p.price)?`<p class="old-price">${Number(p.originalPrice).toLocaleString('ar-DZ')} دج</p><span class="sale-badge">عرض خاص</span>`:''}
    <strong>${Number(p.price).toLocaleString('ar-DZ')} دج</strong>
    <a class="mainbtn" href="product.html?id=${encodeURIComponent(p.id)}">تفاصيل المنتج</a>
    ${p.available===false?'<button class="mainbtn" disabled>غير متوفر</button>':`<button class="mainbtn whatsapp-btn" onclick="orderWhatsApp('${safe(p.id)}')">اطلب الآن عبر WhatsApp</button>`}
   </article>
  `;
 }).join('');
}


function orderWhatsApp(id){
 let products=[];
 try{products=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
 const p=products.find(x=>x.id===id);
 if(!p)return;
 if(p.available===false){alert('هذا المنتج غير متوفر حالياً.');return;}
 const message=`السلام عليكم، أريد طلب المنتج التالي من متجر SaberPlus:\nالمنتج: ${p.name}\nالتصنيف: ${p.category}\nالسعر: ${Number(p.price).toLocaleString('ar-DZ')} دج`;
 const url='https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(message);
 window.open(url,'_blank');
}

function addToCart(id){
 let products=[];
 try{products=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
 const p=products.find(x=>x.id===id);
 if(!p)return;
 cart.push(p);
 updateCart();
 alert('تمت إضافة '+p.name+' إلى سلة العرض.');
}

function updateCart(){
 const count=$('count');
 if(count)count.textContent=cart.length;
}

function showCart(){
 if(!cart.length){
  alert('سلة العرض فارغة حالياً.');
  return;
 }
 const total=cart.reduce((s,p)=>s+Number(p.price||0),0);
 alert('عدد المنتجات: '+cart.length+'\nالمجموع: '+total.toLocaleString('ar-DZ')+' دج\n\nهذه سلة تجريبية وليست طلب شراء حقيقياً.');
}

window.addEventListener('storage',e=>{
 if(e.key===KEY)loadProducts();
});

window.addEventListener('DOMContentLoaded',()=>{
 loadProducts();
 updateCart();
});
