const adminClient = window.saberClient;
let products = [];
const $ = id => document.getElementById(id);

function safe(v) {
  return String(v ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])
  );
}

function render() {
  $('count').textContent = products.length;
  $('total').textContent = products.reduce((s,p) =>
    s + Number(p.price || 0), 0).toLocaleString('ar-DZ') + ' دج';
  $('empty').style.display = products.length ? 'none' : 'block';

  $('productList').innerHTML = products.map(p => `
    <tr>
      <td>
        <img class="product-image" src="${safe(p.image_url || '')}"
          onerror="this.style.display='none'">
        <span class="product-name">${safe(p.name)}</span>
      </td>
      <td>${safe(p.category)}</td>
      <td>${Number(p.price || 0).toLocaleString('ar-DZ')} دج</td>
      <td><span class="${p.available ? 'status-in':'status-out'}">
        ${p.available ? 'متوفر':'غير متوفر'}
      </span></td>
      <td>
        <button class="edit-btn" onclick="editProduct('${safe(p.id)}')">تعديل</button>
        <button class="delete-btn" onclick="deleteProduct('${safe(p.id)}')">حذف</button>
      </td>
    </tr>`).join('');
}

async function loadAdminProducts() {
  $('message').textContent = 'جارٍ تحميل المنتجات...';
  const {data,error} = await adminClient.from('products')
    .select('*').order('created_at', {ascending:false});

  if (error) {
    $('message').textContent = 'تعذر تحميل المنتجات: ' + error.message;
    return;
  }

  products = data || [];
  render();
  $('message').textContent = '';
}
window.loadAdminProducts = loadAdminProducts;

window.newProduct = newProduct;
function newProduct() {
  $('editId').value = '';
  $('name').value = '';
  $('category').value = 'أخرى';
  $('price').value = '';
  $('originalPrice').value = '';
  $('availability').value = 'true';
  $('description').value = '';
  $('photoFile').value = '';
  $('photoPreview').style.display = 'none';
  $('formTitle').textContent = 'إضافة منتج جديد';
  $('message').textContent = '';
  $('editor').style.display = 'block';
}

window.closeEditor = closeEditor;
function closeEditor() {
  $('editor').style.display = 'none';
}

function previewPhoto() {
  const file = $('photoFile').files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('اختر ملف صورة فقط');
    $('photoFile').value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    $('photoPreview').src = reader.result;
    $('photoPreview').style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function compressPhoto(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width,img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(
          new Error('تعذر ضغط الصورة')), 'image/jpeg', 0.75);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadPhoto(file) {
  const blob = await compressPhoto(file);
  const path = crypto.randomUUID() + '.jpg';
  const {error} = await adminClient.storage
    .from('product-images')
    .upload(path, blob, {
      contentType:'image/jpeg',
      cacheControl:'3600',
      upsert:false
    });
  if (error) throw error;

  const {data} = adminClient.storage
    .from('product-images').getPublicUrl(path);
  return data.publicUrl;
}

window.saveProduct = saveProduct;
async function saveProduct() {
  const name = $('name').value.trim();
  const price = Number($('price').value);
  const originalPrice = Number($('originalPrice').value || 0);
  const id = $('editId').value;

  if (!name || $('price').value === '' ||
      !Number.isFinite(price) || price < 0) {
    $('message').textContent = 'أدخل اسم المنتج وسعراً صحيحاً.';
    return;
  }
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    $('message').textContent = 'تحقق من السعر الأصلي.';
    return;
  }

  $('message').textContent = 'جارٍ الحفظ...';

  try {
    const old = products.find(p => p.id === id);
    let imageUrl = old?.image_url || '';
    const file = $('photoFile').files[0];

    if (file) imageUrl = await uploadPhoto(file);

    const item = {
      name,
      category:$('category').value,
      description:$('description').value.trim(),
      price,
      original_price:originalPrice,
      image_url:imageUrl,
      available:$('availability').value === 'true',
      published:$('published').value === 'true'
    };

    let result;
    if (id) {
      result = await adminClient.from('products')
        .update(item).eq('id',id).select().single();
    } else {
      result = await adminClient.from('products')
        .insert(item).select().single();
    }

    if (result.error) throw result.error;

    $('photoFile').value = '';
    $('photoPreview').style.display = 'none';
    closeEditor();
    await loadAdminProducts();
    $('message').textContent = 'تم حفظ المنتج بنجاح.';
  } catch (e) {
    console.error(e);
    $('message').textContent = 'تعذر الحفظ: ' + (e.message || 'خطأ غير معروف');
  }
}

window.editProduct = editProduct;
function editProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  $('editId').value = p.id;
  $('name').value = p.name || '';
  $('category').value = p.category || 'أخرى';
  $('price').value = p.price ?? '';
  $('originalPrice').value = p.original_price || '';
  $('availability').value = p.available === false ? 'false':'true';
  $('published').value = p.published === true ? 'true':'false';
  $('description').value = p.description || '';
  $('photoFile').value = '';
  $('photoPreview').style.display = p.image_url ? 'block':'none';
  if (p.image_url) $('photoPreview').src = p.image_url;

  $('formTitle').textContent = 'تعديل المنتج';
  $('message').textContent = '';
  $('editor').style.display = 'block';
}

async function deleteProduct(id) {
  if (!confirm('هل تريد حذف هذا المنتج؟')) return;

  $('message').textContent = 'جارٍ الحذف...';
  const {error} = await adminClient.from('products').delete().eq('id',id);

  if (error) {
    $('message').textContent = 'تعذر الحذف: ' + error.message;
    return;
  }
  await loadAdminProducts();
  $('message').textContent = 'تم حذف المنتج.';
}



const orderStatusNames = {
  new: 'جديد',
  reviewing: 'قيد المراجعة',
  confirmed: 'تم التأكيد',
  completed: 'مكتمل',
  cancelled: 'ملغى'
};

const paymentStatusNames = {
  pending: 'قيد الانتظار',
  confirmed: 'تم التحقق من الدفع',
  rejected: 'مرفوض'
};

function showAdminSection(section) {
  const sections = ['dashboard', 'products', 'orders'];
  sections.forEach(id => {
    const element = $(id);
    if (element) element.style.display = id === section ? 'block' : 'none';
  });

  document.querySelectorAll('.sidebar a[data-section]').forEach(link => {
    link.classList.toggle('active', link.dataset.section === section);
  });

  if (section === 'orders') loadAdminOrders();
  window.location.hash = section;
}

async function loadAdminOrders() {
  const message = $('ordersMessage');
  const list = $('orderList');
  const empty = $('ordersEmpty');

  message.textContent = 'جارٍ تحميل الاستفسارات...';
  list.innerHTML = '';
  empty.style.display = 'none';

  try {
    const { data, error } = await adminClient
      .from('orders')
      .select('id,tracking_code,items,total,status,payment_status,created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const orders = data || [];

    if (!orders.length) {
      empty.style.display = 'block';
      message.textContent = 'تم تحميل القائمة.';
      return;
    }

    list.innerHTML = orders.map(order => {
      const items = Array.isArray(order.items) ? order.items : [];
      const itemsHtml = items.map(item => {
        const name = safe(item.name || item.product_name || item.id || 'منتج');
        const qty = Math.max(0, Number(item.qty || item.quantity || 0));
        return `<li>${name} × ${qty}</li>`;
      }).join('');

      const date = order.created_at
        ? new Date(order.created_at).toLocaleString('ar-DZ')
        : '—';

      const status = orderStatusNames[order.status] ? order.status : 'new';
      const paymentStatus = paymentStatusNames[order.payment_status] ? order.payment_status : 'pending';

      return `
        <tr>
          <td class="tracking-cell">
            <code>${safe(order.tracking_code)}</code>
          </td>
          <td><ul class="order-items">${itemsHtml || '<li>لا توجد تفاصيل</li>'}</ul></td>
          <td>${Number(order.total || 0).toLocaleString('ar-DZ')} دج</td>
          <td>${safe(date)}</td>
          <td>
            <select class="order-status-select"
              aria-label="تغيير حالة الاستفسار"
              onchange="updateOrderStatus('${safe(order.id)}',this.value)">
              ${Object.entries(orderStatusNames).map(([value,label]) =>
                `<option value="${value}" ${status === value ? 'selected' : ''}>${label}</option>`
              ).join('')}
            </select>
          </td>
          <td>
            <select class="order-status-select"
              aria-label="تغيير حالة الدفع"
              onchange="updatePaymentStatus('${safe(order.id)}',this.value)">
              ${Object.entries(paymentStatusNames).map(([value,label]) =>
                `<option value="${value}" ${paymentStatus === value ? 'selected' : ''}>${label}</option>`
              ).join('')}
            </select>
          </td>
        </tr>`;
    }).join('');

    message.textContent = `عدد الاستفسارات: ${orders.length}`;
  } catch (error) {
    console.error(error);
    message.textContent = 'تعذر تحميل الاستفسارات: ' + (error.message || 'خطأ غير معروف');
  }
}

async function updateOrderStatus(id, status) {
  const allowed = ['new', 'reviewing', 'confirmed', 'completed', 'cancelled'];

  if (!allowed.includes(status)) {
    alert('الحالة المختارة غير صحيحة.');
    return;
  }

  const message = $('ordersMessage');
  message.textContent = 'جارٍ تحديث الحالة...';

  try {
    const { error } = await adminClient
      .from('orders')
      .update({ status })
      .eq('id', id);

    if (error) throw error;

    message.textContent = 'تم تحديث حالة الاستفسار.';
    await loadAdminOrders();
  } catch (error) {
    console.error(error);
    message.textContent = 'تعذر تحديث الحالة: ' + (error.message || 'خطأ غير معروف');
    await loadAdminOrders();
  }
}

async function updatePaymentStatus(id, paymentStatus) {
  if (!Object.prototype.hasOwnProperty.call(paymentStatusNames, paymentStatus)) {
    alert('حالة الدفع المختارة غير صحيحة.');
    return;
  }

  const message = $('ordersMessage');
  message.textContent = 'جارٍ تحديث حالة الدفع...';

  try {
    const { error } = await adminClient
      .from('orders')
      .update({ payment_status: paymentStatus })
      .eq('id', id);

    if (error) throw error;

    message.textContent = 'تم تحديث حالة الدفع.';
    await loadAdminOrders();
  } catch (error) {
    console.error(error);
    message.textContent = 'تعذر تحديث حالة الدفع: ' + (error.message || 'خطأ غير معروف');
    await loadAdminOrders();
  }
}

window.loadAdminOrders = loadAdminOrders;
window.showAdminSection = showAdminSection;
window.updateOrderStatus = updateOrderStatus;
window.updatePaymentStatus = updatePaymentStatus;


render();
