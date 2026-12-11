const productClient = window.supabase.createClient(
  window.SUPABASE_URL, window.SUPABASE_KEY
);
const id = new URLSearchParams(location.search).get('id');
const app = document.getElementById('productDetails');

function safe(v) {
  return String(v ?? '').replace(/[&<>"']/g,c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])
  );
}

async function loadProduct() {
  if (!id) {
    app.innerHTML = '<h2>المنتج غير موجود</h2><a href="index.html">العودة للمتجر</a>';
    return;
  }

  const {data:p,error} = await productClient.from('products')
    .select('*').eq('id',id).eq('published',true).maybeSingle();

  if (error || !p) {
    app.innerHTML = '<h2>المنتج غير موجود</h2><a href="index.html">العودة للمتجر</a>';
    return;
  }

  const available = p.available !== false;
  const sale = Number(p.original_price) > Number(p.price);
  const discount = sale && Number(p.original_price) > 0
    ? Math.round((1 - Number(p.price) / Number(p.original_price)) * 100)
    : 0;
  const img = p.image_url
    ? `<img src="${safe(p.image_url)}" alt="${safe(p.name)}">`
    : '<span class="product-placeholder">🎮</span>';

  const contactHref = document.querySelector('.whatsapp-float')?.href;
  let inquiryButton = '';

  if (contactHref) {
    const inquiryUrl = new URL(contactHref);
    inquiryUrl.searchParams.set(
      'text',
      `السلام عليكم، أريد الاستفسار عن المنتج: ${p.name}، السعر: ${p.price} دج.`
    );
    inquiryButton = `
      <a class="product-whatsapp-btn"
         href="${safe(inquiryUrl.toString())}"
         target="_blank" rel="noopener noreferrer">
         استفسر عن هذا المنتج عبر واتساب
      </a>`;
  }

  app.innerHTML = `
    <div class="detail-card">
      <div class="detail-image">${img}${sale ? `<span class="detail-sale-badge">خصم ${discount}%</span>` : ""}</div>
      <div class="detail-info">
        <small>SABERPLUS PRODUCT</small>
        <h1>${safe(p.name)}</h1>
        <p class="category">${safe(p.category)}</p>
        <p class="detail-description">${safe(p.description || 'لا يوجد وصف حالياً.')}</p>
        <p class="${available?'stock-in':'stock-out'}">${available?'متوفر':'غير متوفر حالياً'}</p>
        ${sale ? `<p class="old-price">${Number(p.original_price).toLocaleString('ar-DZ')} دج</p>`:''}
        <strong class="detail-price">${Number(p.price).toLocaleString('ar-DZ')} دج</strong>
        ${inquiryButton}
        <p><a class="back-link" href="index.html">العودة إلى المتجر</a></p>
      </div>
    </div>`;
}

loadProduct();
