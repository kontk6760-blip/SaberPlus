const KEY='saberplus_products';
const PHONE='213779382959';
const id=new URLSearchParams(location.search).get('id');
let products=[];
try{products=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
const p=products.find(x=>String(x.id)===id);
const app=document.getElementById('productDetails');

function safe(v){
 return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function imageUrl(v){
 if(typeof v==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v))return v;
 try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:''}catch(e){return ''}
}
if(!p){
 app.innerHTML='<h2>المنتج غير موجود</h2><a class="mainbtn" href="index.html">العودة للمتجر</a>';
}else{
 const img=imageUrl(p.photo);
 const available=p.available!==false;
 const sale=Number(p.originalPrice)>Number(p.price);
 app.innerHTML=`
 <div class="detail-card">
  <div class="detail-image">${img?`<img src="${safe(img)}" alt="${safe(p.name)}">`:'🎮'}</div>
  <div class="detail-info">
   <small>SABERPLUS PRODUCT</small>
   <h1>${safe(p.name)}</h1>
   <p class="category">${safe(p.category)}</p>
   ${p.description?`<p class="detail-description">${safe(p.description)}</p>`:'<p class="detail-description">لا يوجد وصف لهذا المنتج حالياً.</p>'}
   <p class="${available?'stock-in':'stock-out'}">${available?'متوفر':'غير متوفر حالياً'}</p>
   ${sale?`<p class="old-price">${Number(p.originalPrice).toLocaleString('ar-DZ')} دج <span class="sale-badge">عرض خاص</span></p>`:''}
   <strong class="detail-price">${Number(p.price).toLocaleString('ar-DZ')} دج</strong>
   ${available?'<button class="mainbtn" onclick="orderProduct()">اطلب الآن عبر WhatsApp</button>':'<button class="mainbtn" disabled>غير متوفر حالياً</button>'}
   <p><a class="back-link" href="index.html">← العودة إلى المتجر</a></p>
  </div>
 </div>`;
}
function orderProduct(){
 if(!p||p.available===false)return;
 const msg=`السلام عليكم، أريد طلب المنتج من متجر SaberPlus:\nالمنتج: ${p.name}\nالتصنيف: ${p.category}\nالسعر: ${Number(p.price).toLocaleString('ar-DZ')} دج`;
 location.href='https://wa.me/'+PHONE+'?text='+encodeURIComponent(msg);
}
