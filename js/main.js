// ===== BEESOUND — Web Audio Engine =====
const BeeSound = (function(){
  let ctx = null;
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Generic synth player
  function play(notes, masterVol) {
    try {
      const c = getCtx();
      const master = c.createGain();
      master.gain.value = masterVol || 0.35;
      master.connect(c.destination);
      notes.forEach(([freq, startT, dur, vol, type, detune]) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.value = freq;
        if (detune) osc.detune.value = detune;
        osc.connect(g); g.connect(master);
        const t = c.currentTime + (startT || 0);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol || 0.8, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + (dur || 0.2));
        osc.start(t); osc.stop(t + (dur || 0.2) + 0.01);
      });
    } catch(e) {}
  }

  return {
    // Subtle UI click — soft tick
    click() {
      play([
        [880, 0,    0.06, 0.4, 'sine'],
        [440, 0.01, 0.08, 0.15, 'triangle'],
      ], 0.25);
    },

    // Add to cart — cheerful pop
    addCart() {
      play([
        [523, 0,    0.1,  0.7, 'sine'],
        [659, 0.07, 0.1,  0.7, 'sine'],
        [784, 0.14, 0.18, 0.8, 'sine'],
      ], 0.3);
    },

    // Order placed — success fanfare
    orderSuccess() {
      play([
        [523, 0,    0.12, 0.8, 'sine'],
        [659, 0.1,  0.12, 0.8, 'sine'],
        [784, 0.2,  0.12, 0.8, 'sine'],
        [1047,0.3,  0.25, 0.9, 'sine'],
        [784, 0.45, 0.08, 0.5, 'sine'],
        [1047,0.52, 0.4,  0.7, 'sine'],
      ], 0.32);
    },

    // Kitchen confirmed — warm ding
    kitchenConfirm() {
      play([
        [880, 0,    0.15, 0.7, 'sine'],
        [1109,0.12, 0.2,  0.6, 'sine'],
      ], 0.28);
    },

    // Food ready — sizzle-style notification
    foodReady() {
      play([
        [698, 0,    0.08, 0.7, 'square', -20],
        [880, 0.06, 0.08, 0.6, 'square', -20],
        [1047,0.12, 0.15, 0.7, 'sine'],
        [1319,0.22, 0.25, 0.8, 'sine'],
      ], 0.22);
    },

    // Shipper picked up — vroom
    shipperPickup() {
      play([
        [200, 0,    0.08, 0.9, 'sawtooth'],
        [260, 0.06, 0.08, 0.8, 'sawtooth'],
        [320, 0.12, 0.1,  0.7, 'sawtooth'],
        [440, 0.2,  0.18, 0.8, 'sine'],
        [659, 0.3,  0.2,  0.7, 'sine'],
      ], 0.28);
    },

    // Shipper nearby — gentle alert ping
    shipperNearby() {
      play([
        [1047, 0,    0.12, 0.8, 'sine'],
        [1319, 0.13, 0.12, 0.7, 'sine'],
        [1047, 0.26, 0.12, 0.6, 'sine'],
        [1319, 0.39, 0.2,  0.8, 'sine'],
      ], 0.3);
    },

    // Delivery done — triumphant jingle
    deliveryDone() {
      play([
        [523, 0,    0.1, 0.7, 'sine'],
        [659, 0.08, 0.1, 0.7, 'sine'],
        [784, 0.16, 0.1, 0.7, 'sine'],
        [1047,0.24, 0.1, 0.8, 'sine'],
        [784, 0.34, 0.08,0.5, 'sine'],
        [880, 0.4,  0.08,0.5, 'sine'],
        [1047,0.46, 0.08,0.5, 'sine'],
        [1319,0.52, 0.35,0.9, 'sine'],
      ], 0.35);
    },

    // Rating star hover
    starHover() {
      play([[660, 0, 0.05, 0.5, 'sine']], 0.2);
    },

    // Error / warning
    warn() {
      play([
        [300, 0,    0.1, 0.7, 'square'],
        [250, 0.1,  0.15,0.6, 'square'],
      ], 0.22);
    },
  };
})();

// ===== LANGUAGE STATE =====
let currentLang = 'vi';

function setLang(lang) {
  currentLang = lang;
  document.documentElement.setAttribute('data-lang', lang);

  // Cập nhật tất cả elements có data-vi / data-en
  // NGOẠI TRỪ các nút langVI, langEN để tránh mất onclick
  document.querySelectorAll('[data-vi], [data-en]').forEach(el => {
    if (el.id === 'langVI' || el.id === 'langEN') return; // bỏ qua lang buttons
    const val = el.getAttribute('data-' + lang);
    if (val === null) return;
    el.innerHTML = val;
  });

  // Cập nhật placeholder
  document.querySelectorAll('[data-vi-placeholder]').forEach(el => {
    el.placeholder = el.getAttribute('data-' + lang + '-placeholder') || '';
  });

  // Highlight nút đang active
  const viEl = document.getElementById('langVI');
  const enEl = document.getElementById('langEN');
  if (viEl) viEl.classList.toggle('active', lang === 'vi');
  if (enEl) enEl.classList.toggle('active', lang === 'en');

  updateCartUI();
}

function toggleLang() {
  setLang(currentLang === 'vi' ? 'en' : 'vi');
}

// ===== CART STATE =====
let cart = [];

const foodImages = {
  'Bee Burger Classic': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=52&h=52&fit=crop',
  'Bee Burger Spicy': 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=52&h=52&fit=crop',
  'Bee Double Stack': 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=52&h=52&fit=crop',
  'Gà Rán Giòn Bee': 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=52&h=52&fit=crop',
  'Gà Cay Mật Ong': 'https://images.unsplash.com/photo-1598103442097-8b74394b95c3?w=52&h=52&fit=crop',
  'Cơm Gà Nướng': 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=52&h=52&fit=crop',
  'Khoai Tây Chiên': 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=52&h=52&fit=crop',
  'Hành Tây Chiên': 'https://images.unsplash.com/photo-1599494108937-9a5c8e87f5f9?w=52&h=52&fit=crop',
  'Salad Tươi BeeFood': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=52&h=52&fit=crop',
  'Pepsi / 7UP': 'https://images.unsplash.com/photo-1625938144755-652e08e359b7?w=52&h=52&fit=crop',
  'Kem Twist BeeFood': 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=52&h=52&fit=crop',
  'Trà Sữa Bee': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=52&h=52&fit=crop',
  'Bee Combo Cơ Bản': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=52&h=52&fit=crop',
  'Bee Combo Gia Đình': 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=52&h=52&fit=crop',
  'Combo Sinh Nhật': 'https://images.unsplash.com/photo-1611315764763-b26370e2cdf4?w=52&h=52&fit=crop',
};

// ===== MENU FILTER =====
function filterMenu(category, btn) {
  document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.menu-card').forEach(card => {
    if (category === 'all' || card.dataset.cat === category) {
      card.classList.remove('hidden');
      card.style.animation = 'none';
      card.offsetHeight; // force reflow
      card.style.animation = 'fadeCardIn .4s ease-out';
    } else {
      card.classList.add('hidden');
    }
  });
}

// ===== ADD TO CART =====
function addToCart(name, price) {
  const existing = cart.find(i => i.name === name);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ name, price, qty: 1 });
  }
  updateCartUI();
  BeeSound.addCart();
  // Animate cart button
  const cartBtn = document.querySelector('.cart-btn');
  if (cartBtn) {
    cartBtn.style.transform = 'scale(1.3)';
    setTimeout(() => { cartBtn.style.transform = ''; }, 200);
  }
  const msg = currentLang === 'vi'
    ? `✅ Đã thêm ${name} vào giỏ!`
    : `✅ Added ${name} to cart!`;
  showToast(msg);
}

function removeFromCart(name) {
  cart = cart.filter(i => i.name !== name);
  updateCartUI();
}

function changeQty(name, delta) {
  const item = cart.find(i => i.name === name);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(name);
  else updateCartUI();
}

// ===== UPDATE CART UI =====
function updateCartUI() {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const totalCount = cart.reduce((s, i) => s + i.qty, 0);

  const badge = document.getElementById('cartCount');
  if (badge) {
    badge.textContent = totalCount;
    badge.classList.toggle('show', totalCount > 0);
  }

  const itemsEl = document.getElementById('cartItems');
  const footerEl = document.getElementById('cartFooter');
  if (!itemsEl) return;

  if (cart.length === 0) {
    const emptyMsg = currentLang === 'vi' ? 'Giỏ hàng trống' : 'Cart is empty';
    const addMsg = currentLang === 'vi' ? 'Thêm món yêu thích nào!' : 'Add your favorite items!';
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <div style="font-size:3rem">🛒</div>
        <p>${emptyMsg}</p>
        <span>${addMsg}</span>
      </div>`;
    if (footerEl) footerEl.style.display = 'none';
    return;
  }

  itemsEl.innerHTML = cart.map(item => {
    const imgUrl = foodImages[item.name];
    const imgHtml = imgUrl
      ? `<div class="cart-item-img"><img src="${imgUrl}" alt="${item.name}" onerror="this.parentElement.innerHTML='<span style=font-size:2rem>${getEmoji(item.name)}</span>'"/></div>`
      : `<div class="cart-item-emoji">${getEmoji(item.name)}</div>`;
    return `
    <div class="cart-item">
      ${imgHtml}
      <div class="cart-item-info">
        <strong>${item.name}</strong>
        <span>${formatPrice(item.price * item.qty)}</span>
      </div>
      <div class="cart-item-qty">
        <button class="qty-btn" onclick="changeQty('${item.name.replace(/'/g,"\\'")}', -1)">−</button>
        <span class="qty-num">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty('${item.name.replace(/'/g,"\\'")}', 1)">+</button>
      </div>
    </div>`;
  }).join('');

  if (footerEl) {
    footerEl.style.display = 'block';
    const totalEl = document.getElementById('cartTotal');
    if (totalEl) totalEl.textContent = formatPrice(total);
  }
}

// ===== HELPERS =====
function formatPrice(p) {
  return p.toLocaleString('vi-VN') + 'đ';
}

function getEmoji(name) {
  if (name.includes('Burger')) return '🍔';
  if (name.includes('Gà') || name.includes('Cơm')) return '🍗';
  if (name.includes('Khoai')) return '🍟';
  if (name.includes('Hành')) return '🧅';
  if (name.includes('Nước') || name.includes('Pepsi')) return '🥤';
  if (name.includes('Kem')) return '🍦';
  if (name.includes('Trà')) return '🧋';
  if (name.includes('Salad')) return '🥗';
  if (name.includes('Combo')) return '🎁';
  return '🍽️';
}

// ===== TOGGLE CART =====
function toggleCart() {
  const sidebar = document.getElementById('cartSidebar');
  const overlay = document.getElementById('cartOverlay');
  if (!sidebar || !overlay) return;
  sidebar.classList.toggle('open');
  overlay.classList.toggle('open');
  document.body.style.overflow = sidebar.classList.contains('open') ? 'hidden' : '';
}

// ===== CHECKOUT =====
function checkout() {
  if (cart.length === 0) return;
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  cart = [];
  updateCartUI();
  toggleCart();
  const msg = currentLang === 'vi'
    ? `🎉 Đặt hàng thành công! Tổng: ${formatPrice(total)}`
    : `🎉 Order placed! Total: ${formatPrice(total)}`;
  showToast(msg);
}

// ===== TOAST =====
function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ===== FORM SUBMIT via EmailJS =====
function submitForm() {
  const nameEl = document.getElementById('fname');
  const emailEl = document.getElementById('femail');
  const msgEl = document.getElementById('fmsg');
  const name = nameEl.value.trim();
  const email = emailEl.value.trim();
  const msg = msgEl.value.trim();

  if (!name || !email || !msg) {
    const warn = currentLang === 'vi' ? '⚠️ Vui lòng điền đầy đủ thông tin!' : '⚠️ Please fill in all fields!';
    showToast(warn);
    return;
  }

  const sendingMsg = currentLang === 'vi' ? '📨 Đang gửi phản hồi...' : '📨 Sending feedback...';
  showToast(sendingMsg);

  // Use EmailJS to send the email
  emailjs.send('service_beefood', 'template_beefood', {
    from_name: name,
    from_email: email,
    message: msg,
    to_email: 'dh52301361@student.stu.edu.vn'
  }).then(() => {
    nameEl.value = '';
    emailEl.value = '';
    msgEl.value = '';
    const success = currentLang === 'vi' ? '✅ Gửi phản hồi thành công! Cảm ơn bạn 💛' : '✅ Feedback sent successfully! Thank you 💛';
    showToast(success);
  }).catch((err) => {
    console.error('EmailJS error:', err);
    // Fallback: open mailto
    const subject = encodeURIComponent(`[BeeFood] Phản hồi từ ${name}`);
    const body = encodeURIComponent(`Từ: ${name}\nEmail: ${email}\n\nNội dung:\n${msg}`);
    window.open(`mailto:dh52301361@student.stu.edu.vn?subject=${subject}&body=${body}`);
    nameEl.value = '';
    emailEl.value = '';
    msgEl.value = '';
    const fallback = currentLang === 'vi' ? '📧 Đã mở ứng dụng email để gửi!' : '📧 Email client opened to send!';
    showToast(fallback);
  });
}

// ===== MOBILE MENU DRAWER =====
function toggleMenu() {
  const drawer = document.getElementById('mobileDrawer');
  const overlay = document.getElementById('drawerOverlay');
  if (!drawer || !overlay) return;
  drawer.classList.toggle('open');
  overlay.classList.toggle('open');
  document.body.style.overflow = drawer.classList.contains('open') ? 'hidden' : '';
}

// ===== BACK TO TOP =====
const backToTopBtn = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    navbar.style.boxShadow = window.scrollY > 20
      ? '0 4px 30px rgba(0,0,0,0.15)'
      : '0 2px 20px rgba(0,0,0,0.08)';
  }
  if (backToTopBtn) {
    backToTopBtn.classList.toggle('visible', window.scrollY > 400);
  }
});

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== SCROLL REVEAL =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.menu-card, .combo-card, .review-card, .promo-card, .service-card, .news-card, .store-card, .recruit-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity .5s ease, transform .5s ease';
  observer.observe(el);
});

// ===== INIT =====
setLang('vi');
// ===== PAYMENT MODAL =====
let selectedPayMethod = 'cash';

function openPayment() {
  if (cart.length === 0) {
    const msg = currentLang === 'vi' ? '🛒 Giỏ hàng trống!' : '🛒 Cart is empty!';
    showToast(msg); return;
  }
  // Build summary
  const summaryEl = document.getElementById('paymentSummary');
  summaryEl.innerHTML = cart.map(item => `
    <div class="summary-item">
      <span class="summary-item-name">${getEmoji(item.name)} ${item.name} × ${item.qty}</span>
      <span class="summary-item-price">${formatPrice(item.price * item.qty)}</span>
    </div>
  `).join('');
  // Set total
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('paymentTotal').textContent = formatPrice(total);
  // Reset address
  deliveryInfo = null; selectedAddress = null;
  document.getElementById('customerAddress').value = '';
  document.getElementById('daResult').style.display = 'none';
  document.getElementById('daLoading').style.display = 'none';
  document.getElementById('noAddressWarn').style.display = 'none';
  hideSuggestions();
  updateGrandTotal();
  // Reset method
  selectPayMethod('cash');
  document.querySelectorAll('input[name="payMethod"]').forEach(r => r.checked = r.value === 'cash');
  // Open
  document.getElementById('paymentOverlay').classList.add('open');
  document.getElementById('paymentModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  // Sync lang for modal elements
  setLang(currentLang);
}

function closePayment() {
  document.getElementById('paymentOverlay').classList.remove('open');
  document.getElementById('paymentModal').classList.remove('open');
  document.body.style.overflow = '';
}

function selectPayMethod(method) {
  selectedPayMethod = method;
  document.getElementById('cardDetails').style.display = method === 'visa' ? 'block' : 'none';
  document.getElementById('momoQr').style.display = method === 'momo' ? 'block' : 'none';
  document.getElementById('paypalInfo').style.display = method === 'paypal' ? 'block' : 'none';
  // Update confirm button text
  const btn = document.getElementById('confirmBtnText');
  const labels = {
    cash: { vi: '🚀 Xác Nhận Đặt Hàng', en: '🚀 Confirm Order' },
    visa: { vi: '💳 Thanh Toán Thẻ', en: '💳 Pay by Card' },
    paypal: { vi: '🌐 Thanh Toán PayPal', en: '🌐 Pay with PayPal' },
    momo: { vi: '📱 Xác Nhận MoMo', en: '📱 Confirm MoMo' },
  };
  if (btn && labels[method]) {
    btn.setAttribute('data-vi', labels[method].vi);
    btn.setAttribute('data-en', labels[method].en);
    btn.textContent = labels[method][currentLang];
  }
}

function confirmPayment() {
  const foodTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  // Validate address
  if (!selectedAddress) {
    const w = document.getElementById('noAddressWarn');
    if (w) { w.style.display = 'flex'; setTimeout(() => w.style.display = 'none', 3000); }
    showToast(currentLang === 'vi' ? '📍 Vui lòng nhập địa chỉ giao hàng!' : '📍 Please enter your delivery address!');
    document.getElementById('customerAddress').focus();
    return;
  }
  if (selectedPayMethod === 'visa') {
    const num = (document.getElementById('cardNum').value || '').replace(/\s/g,'');
    const name = (document.getElementById('cardName').value || '').trim();
    const exp = (document.getElementById('cardExp').value || '').trim();
    const cvv = (document.getElementById('cardCvv').value || '').trim();
    if (num.length < 16 || !name || exp.length < 5 || cvv.length < 3) {
      const warn = currentLang === 'vi' ? '⚠️ Vui lòng điền đầy đủ thông tin thẻ!' : '⚠️ Please fill in all card details!';
      showToast(warn); return;
    }
  }
  if (selectedPayMethod === 'paypal') {
    const email = (document.getElementById('paypalEmail').value || '').trim();
    if (!email || !email.includes('@')) {
      const warn = currentLang === 'vi' ? '⚠️ Vui lòng nhập email PayPal hợp lệ!' : '⚠️ Please enter a valid PayPal email!';
      showToast(warn); return;
    }
  }
  const methodNames = {
    cash: { vi: '💵 Tiền mặt (COD)', en: '💵 Cash on Delivery' },
    visa: { vi: '💳 Thẻ Visa/Mastercard', en: '💳 Visa/Mastercard' },
    paypal: { vi: '🌐 PayPal', en: '🌐 PayPal' },
    momo: { vi: '📱 Ví MoMo', en: '📱 MoMo Wallet' },
  };
  const methodLabel = methodNames[selectedPayMethod][currentLang];
  const feeship = deliveryInfo ? deliveryInfo.feeship : 0;
  const grandTotal = foodTotal + feeship;
  closePayment();
  const cartSidebar = document.getElementById('cartSidebar');
  const cartOverlay = document.getElementById('cartOverlay');
  if (cartSidebar) cartSidebar.classList.remove('open');
  if (cartOverlay) cartOverlay.classList.remove('open');
  cart = [];
  updateCartUI();
  // Reset address state
  deliveryInfo = null; selectedAddress = null;
  startTracking(grandTotal, methodLabel, feeship);
}

function formatCardNum(el) {
  let v = el.value.replace(/\D/g,'').slice(0,16);
  el.value = v.match(/.{1,4}/g)?.join(' ') || v;
}
function formatCardExp(el) {
  let v = el.value.replace(/\D/g,'').slice(0,4);
  if (v.length >= 2) v = v.slice(0,2) + '/' + v.slice(2);
  el.value = v;
}

// ===== ORDER TRACKING SIMULATION =====
const SHIPPERS = [
  { name: 'Minh Tuấn', bike: 'Honda Wave – 51B1-234.56', rating: '4.9', phone: '0901234567', avatar: 'https://i.pravatar.cc/80?img=12' },
  { name: 'Quốc Huy', bike: 'Yamaha Exciter – 59P2-678.90', rating: '4.8', phone: '0912345678', avatar: 'https://i.pravatar.cc/80?img=15' },
  { name: 'Thanh Long', bike: 'Honda Air Blade – 51F3-112.23', rating: '5.0', phone: '0923456789', avatar: 'https://i.pravatar.cc/80?img=8' },
  { name: 'Bảo Nguyên', bike: 'Yamaha NVX – 59C4-445.56', rating: '4.7', phone: '0934567890', avatar: 'https://i.pravatar.cc/80?img=18' },
];

let trackingTimers = [];

function nowStr() {
  const d = new Date();
  return d.getHours().toString().padStart(2,'0') + ':' + d.getMinutes().toString().padStart(2,'0') + ':' + d.getSeconds().toString().padStart(2,'0');
}

function startTracking(total, methodLabel, feeship) {
  // Clear old timers
  trackingTimers.forEach(t => clearTimeout(t));
  trackingTimers = [];

  const orderId = 'BEE' + Math.floor(Math.random() * 90000 + 10000);
  const shipper = SHIPPERS[Math.floor(Math.random() * SHIPPERS.length)];
  // Use real routing duration if available
  const etaMin = (deliveryInfo && deliveryInfo.durationMin) ? deliveryInfo.durationMin : Math.floor(Math.random() * 10 + 28);

  // Init modal
  document.getElementById('trackOrderId').textContent = currentLang === 'vi' ? 'Mã đơn: ' + orderId : 'Order: ' + orderId;
  document.getElementById('trackTotal').textContent = formatPrice(total);
  document.getElementById('trackPayMethod').textContent = methodLabel;
  document.getElementById('tLabelTotal').textContent = currentLang === 'vi' ? 'Tổng tiền' : 'Total';
  document.getElementById('tLabelPay').textContent = currentLang === 'vi' ? 'Thanh toán' : 'Payment';
  document.getElementById('tLabelEta').textContent = currentLang === 'vi' ? 'Dự kiến' : 'ETA';
  document.getElementById('trackEta').textContent = '~' + etaMin + ' phút';
  document.getElementById('trackCloseBtn').style.display = 'none';
  document.getElementById('shipperCard').style.display = 'none';
  document.getElementById('trackRating').style.display = 'none';

  // Reset all timeline items
  for (let i = 0; i <= 5; i++) {
    const el = document.getElementById('tl' + i);
    el.className = 'tl-item';
    document.getElementById('tl' + i + '-time').textContent = '';
  }
  // Step 0 is instantly done
  document.getElementById('tl0').className = 'tl-item done';
  document.getElementById('tl0-time').textContent = nowStr();

  // Update title text
  document.getElementById('trackTitle').textContent = currentLang === 'vi' ? '🎉 Đặt Hàng Thành Công!' : '🎉 Order Placed!';

  // Localize timeline titles
  const tlTitles = {
    vi: [
      ['✅ Đơn hàng đã được xác nhận', 'BeeFood đã nhận đơn và đang xử lý'],
      ['👨‍🍳 Nhà bếp đang chuẩn bị món', 'Đầu bếp đang nấu những món ngon cho bạn'],
      ['🍔 Món đã nấu xong!', 'Đóng gói cẩn thận, chờ shipper đến lấy'],
      [`🛵 ${shipper.name} đã lấy hàng`, 'Shipper đang trên đường đến chỗ bạn'],
      ['📍 Shipper đang đến gần!', 'Khoảng 3–5 phút nữa sẽ đến nơi'],
      ['🎉 Giao hàng thành công!', 'Chúc bạn ngon miệng! Cảm ơn đã chọn BeeFood 🐝'],
    ],
    en: [
      ['✅ Order Confirmed', 'BeeFood received your order'],
      ['👨‍🍳 Kitchen is preparing your meal', 'Our chef is cooking your food'],
      ['🍔 Food is ready!', 'Packed carefully, waiting for shipper'],
      [`🛵 ${shipper.name} picked up your order`, 'Shipper is on the way to you'],
      ['📍 Shipper is nearby!', 'About 3–5 minutes away'],
      ['🎉 Delivered successfully!', 'Enjoy your meal! Thanks for choosing BeeFood 🐝'],
    ]
  };
  const titles = tlTitles[currentLang] || tlTitles['vi'];
  for (let i = 0; i <= 5; i++) {
    document.getElementById('tl' + i + '-title').textContent = titles[i][0];
    document.getElementById('tl' + i + '-sub').textContent = titles[i][1];
  }

  // Status badge steps config: [delay_ms, icon, text_vi, text_en, tl_index_to_activate]
  // Scale delivery step timings based on real distance
  const distKm = (deliveryInfo && deliveryInfo.distKm) ? deliveryInfo.distKm : 5;
  // Cooking: 8-15s sim, Pickup: 3s sim after cook, Driving: scaled ~3s/km sim
  const cookTime = Math.floor(Math.random() * 5000 + 9000); // 9-14s
  const pickupDelay = cookTime + 3500;
  const findShipperDelay = cookTime + 1500;
  const driveTime = Math.max(8000, Math.round(distKm * 3200)); // ~3.2s per km
  const nearbyDelay = pickupDelay + Math.round(driveTime * 0.65);
  const doneDelay = pickupDelay + driveTime;
  const steps = [
    [0,              '✅', 'Đơn hàng xác nhận! Đang chuyển bếp...', 'Order confirmed! Sending to kitchen...', 0],
    [2000,           '🔥', 'Nhà bếp đang nấu món...', 'Kitchen is cooking...', 1],
    [cookTime,       '🍔', 'Món đã xong! Đang đóng gói...', 'Food ready! Packing up...', 2],
    [findShipperDelay,'🔍', 'Đang tìm shipper gần nhất...', 'Finding nearest shipper...', -1],
    [pickupDelay,    '🛵', `${shipper.name} đang đến lấy hàng!`, `${shipper.name} is picking up!`, -2],
    [pickupDelay+2000,'🏃', 'Shipper đã lấy hàng, đang giao!', 'Shipper picked up, delivering!', 3],
    [nearbyDelay,    '📍', 'Shipper đang đến gần bạn!', 'Shipper is almost there!', 4],
    [doneDelay,      '🎉', 'Giao hàng thành công! Ngon miệng nhé!', 'Delivered! Enjoy your meal!', 5],
  ];

  // Open modal
  document.getElementById('trackOverlay').classList.add('open');
  document.getElementById('trackModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  BeeSound.orderSuccess();

  // Set initial badge
  setBadge('⏳', currentLang === 'vi' ? 'Đang xử lý đơn hàng...' : 'Processing your order...');

  steps.forEach(([delay, icon, textVi, textEn, tlIdx]) => {
    const t = setTimeout(() => {
      const text = currentLang === 'vi' ? textVi : textEn;
      setBadge(icon, text);

      if (tlIdx >= 0) {
        // Mark previous as done, current as active
        for (let i = 0; i < tlIdx; i++) {
          document.getElementById('tl' + i).className = 'tl-item done';
        }
        const el = document.getElementById('tl' + tlIdx);
        el.className = 'tl-item active';
        document.getElementById('tl' + tlIdx + '-time').textContent = nowStr();
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        // Sound per step
        if (tlIdx === 1) BeeSound.kitchenConfirm();
        else if (tlIdx === 2) BeeSound.foodReady();
        else if (tlIdx === 3) BeeSound.shipperPickup();
        else if (tlIdx === 4) BeeSound.shipperNearby();
        else if (tlIdx === 5) BeeSound.deliveryDone();
      }
      if (tlIdx === -2) {
        // Show shipper card
        document.getElementById('shipperAvatar').src = shipper.avatar;
        document.getElementById('shipperName').textContent = shipper.name;
        document.getElementById('shipperBike').textContent = shipper.bike;
        document.getElementById('shipperRating').textContent = shipper.rating;
        document.getElementById('shipperPhone').href = 'tel:' + shipper.phone;
        const card = document.getElementById('shipperCard');
        card.style.display = 'flex';
        card.style.animation = 'slideInShipper .5s ease';
        BeeSound.shipperPickup();
      }
      if (tlIdx === 5) {
        // All done
        for (let i = 0; i <= 5; i++) {
          document.getElementById('tl' + i).className = 'tl-item done';
        }
        document.getElementById('tl5-time').textContent = nowStr();
        // Show close btn + rating
        setTimeout(() => {
          document.getElementById('trackCloseBtn').style.display = 'flex';
          document.getElementById('trackRating').style.display = 'block';
          const rateLabel = document.getElementById('rateLabel');
          if (rateLabel) rateLabel.textContent = currentLang === 'vi'
            ? 'Bạn cảm thấy thế nào về đơn hàng này? ⭐'
            : 'How was your order? ⭐';
          const doneBtn = document.getElementById('doneBtn');
          if (doneBtn) doneBtn.textContent = currentLang === 'vi' ? 'Đóng 🐝' : 'Close 🐝';
        }, 800);
      }
    }, delay);
    trackingTimers.push(t);
  });
}

function setBadge(icon, text) {
  const badge = document.getElementById('trackStatusBadge');
  const iconEl = document.getElementById('tsbIcon');
  const textEl = document.getElementById('tsbText');
  badge.style.animation = 'none';
  badge.offsetHeight;
  badge.style.animation = 'badgePop .4s ease';
  iconEl.textContent = icon;
  textEl.textContent = text;
}

function closeTracking() {
  trackingTimers.forEach(t => clearTimeout(t));
  trackingTimers = [];
  document.getElementById('trackOverlay').classList.remove('open');
  document.getElementById('trackModal').classList.remove('open');
  document.body.style.overflow = '';
}

function rateStar(n) {
  BeeSound.starHover();
  const stars = document.querySelectorAll('.star');
  stars.forEach((s, i) => {
    s.classList.toggle('active', i < n);
  });
  setTimeout(() => {
    const msg = currentLang === 'vi'
      ? `⭐ Cảm ơn bạn đã đánh giá ${n} sao! 💛`
      : `⭐ Thanks for your ${n}-star rating! 💛`;
    showToast(msg);
  }, 300);
}


// ===== DELIVERY ADDRESS & DISTANCE CALC =====
// BeeFood store: 180 Cao Lỗ, Chánh Hưng, Q.8, TP.HCM
const STORE_LAT = 10.7395;
const STORE_LNG = 106.6826;

let deliveryInfo = null; // { distKm, durationMin, feeship }
let suggestTimer = null;
let selectedAddress = null; // { lat, lng, display }

function onAddressInput() {
  const val = document.getElementById('customerAddress').value.trim();
  clearTimeout(suggestTimer);
  hideDaResult();
  deliveryInfo = null;
  selectedAddress = null;
  updateGrandTotal();
  if (val.length < 3) { hideSuggestions(); return; }
  suggestTimer = setTimeout(() => fetchSuggestions(val), 500);
}

async function fetchSuggestions(query) {
  try {
    const q = encodeURIComponent(query + ', Hồ Chí Minh, Vietnam');
    const url = `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=5&countrycodes=vn&addressdetails=1`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'vi' } });
    const data = await res.json();
    showSuggestions(data);
  } catch(e) {
    hideSuggestions();
  }
}

function showSuggestions(results) {
  const box = document.getElementById('daSuggestions');
  if (!results || results.length === 0) {
    box.innerHTML = `<div class="da-suggest-empty"><i class="fas fa-search"></i> Không tìm thấy địa chỉ</div>`;
    box.style.display = 'block';
    return;
  }
  box.innerHTML = results.map((r, i) => {
    const name = r.display_name.replace(/, Việt Nam$/, '').replace(/, Vietnam$/, '');
    return `<div class="da-suggest-item" onclick="selectSuggestion(${i})" data-lat="${r.lat}" data-lng="${r.lon}" data-name="${encodeURIComponent(name)}">
      <i class="fas fa-map-marker-alt"></i>
      <span>${name}</span>
    </div>`;
  }).join('');
  box.style.display = 'block';
}

function selectSuggestion(idx) {
  const items = document.querySelectorAll('.da-suggest-item');
  const item = items[idx];
  if (!item) return;
  const lat = parseFloat(item.dataset.lat);
  const lng = parseFloat(item.dataset.lng);
  const name = decodeURIComponent(item.dataset.name);
  document.getElementById('customerAddress').value = name;
  hideSuggestions();
  selectedAddress = { lat, lng, display: name };
  calcRoute(lat, lng);
}

function hideSuggestions() {
  const box = document.getElementById('daSuggestions');
  box.style.display = 'none';
  box.innerHTML = '';
}

function hideDaResult() {
  document.getElementById('daResult').style.display = 'none';
  document.getElementById('daLoading').style.display = 'none';
}

async function calcRoute(destLat, destLng) {
  // Show loading
  document.getElementById('daLoading').style.display = 'flex';
  document.getElementById('daResult').style.display = 'none';
  document.getElementById('daLoadingText').textContent =
    currentLang === 'vi' ? 'Đang tính khoảng cách thực tế...' : 'Calculating real distance...';

  try {
    // OSRM public routing API (motorcycle profile)
    const url = `https://router.project-osrm.org/route/v1/driving/${STORE_LNG},${STORE_LAT};${destLng},${destLat}?overview=false`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) throw new Error('No route');

    const distM = data.routes[0].distance; // meters
    const durationS = data.routes[0].duration; // seconds
    const distKm = distM / 1000;

    // Add ~20% for traffic (motorcycle in HCMC)
    const drivingMin = Math.ceil((durationS / 60) * 1.35);
    // Add 5 min cooking + 3 min pickup buffer
    const totalMin = drivingMin + 8;

    // Fee calc: base 15k, +5k per km over 2km, max 50k
    let fee = 15000;
    if (distKm > 2) fee += Math.ceil((distKm - 2) * 5000);
    fee = Math.min(fee, 50000);
    fee = Math.round(fee / 1000) * 1000;

    document.getElementById('daLoading').style.display = 'none';
    document.getElementById('daResult').style.display = 'block';

    document.getElementById('drDist').textContent = distKm.toFixed(1) + ' km';
    document.getElementById('drTime').textContent = '~' + totalMin + ' phút';
    document.getElementById('drFee').textContent = formatPrice(fee);

    // Route bar fill (max 20km = 100%)
    const pct = Math.min((distKm / 20) * 100, 100);
    document.getElementById('daRouteFill').style.width = pct + '%';
    // Color: green < 5km, yellow < 10km, red > 10km
    const fillColor = distKm < 5 ? '#4caf50' : distKm < 10 ? '#ff9800' : '#e8001d';
    document.getElementById('daRouteFill').style.background = fillColor;

    deliveryInfo = { distKm, durationMin: totalMin, feeship: fee };
    updateGrandTotal();

    // Update ETA label in result
    document.getElementById('drLabelDist').textContent = currentLang === 'vi' ? 'Khoảng cách' : 'Distance';
    document.getElementById('drLabelTime').textContent = currentLang === 'vi' ? 'Thời gian giao' : 'Delivery time';
    document.getElementById('drLabelFee').textContent = currentLang === 'vi' ? 'Phí ship' : 'Ship fee';

  } catch(e) {
    // Fallback: haversine straight-line distance
    document.getElementById('daLoading').style.display = 'none';
    const distKm = haversine(STORE_LAT, STORE_LNG, destLat, destLng);
    const drivingMin = Math.ceil(distKm / 0.35); // ~21km/h avg
    const totalMin = drivingMin + 8;
    let fee = 15000;
    if (distKm > 2) fee += Math.ceil((distKm - 2) * 5000);
    fee = Math.min(fee, 50000);
    fee = Math.round(fee / 1000) * 1000;
    document.getElementById('daResult').style.display = 'block';
    document.getElementById('drDist').textContent = '~' + distKm.toFixed(1) + ' km';
    document.getElementById('drTime').textContent = '~' + totalMin + ' phút';
    document.getElementById('drFee').textContent = formatPrice(fee);
    const pct = Math.min((distKm / 20) * 100, 100);
    document.getElementById('daRouteFill').style.width = pct + '%';
    deliveryInfo = { distKm, durationMin: totalMin, feeship: fee };
    updateGrandTotal();
  }
}

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function updateGrandTotal() {
  const foodTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('paymentFoodAmt').textContent = formatPrice(foodTotal);
  const shipRow = document.getElementById('shipFeeRow');
  if (deliveryInfo) {
    shipRow.style.display = 'flex';
    document.getElementById('paymentShipAmt').textContent = formatPrice(deliveryInfo.feeship);
    document.getElementById('paymentTotal').textContent = formatPrice(foodTotal + deliveryInfo.feeship);
  } else {
    shipRow.style.display = 'none';
    document.getElementById('paymentTotal').textContent = formatPrice(foodTotal);
  }
}

async function useMyLocation() {
  if (!navigator.geolocation) {
    showToast(currentLang === 'vi' ? '⚠️ Trình duyệt không hỗ trợ định vị!' : '⚠️ Browser does not support geolocation!');
    return;
  }
  const btn = document.querySelector('.da-locate-btn');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
  document.getElementById('daLoadingText').textContent = currentLang === 'vi' ? 'Đang lấy vị trí...' : 'Getting your location...';
  document.getElementById('daLoading').style.display = 'flex';

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude: lat, longitude: lng } = pos.coords;
    btn.innerHTML = '<i class="fas fa-crosshairs"></i>';
    // Reverse geocode
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, { headers: { 'Accept-Language': 'vi' } });
      const d = await res.json();
      const name = (d.display_name || '').replace(/, Việt Nam$/, '').replace(/, Vietnam$/, '');
      document.getElementById('customerAddress').value = name;
      selectedAddress = { lat, lng, display: name };
    } catch(e) {
      document.getElementById('customerAddress').value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      selectedAddress = { lat, lng, display: 'Vị trí của bạn' };
    }
    hideSuggestions();
    calcRoute(lat, lng);
  }, () => {
    btn.innerHTML = '<i class="fas fa-crosshairs"></i>';
    document.getElementById('daLoading').style.display = 'none';
    showToast(currentLang === 'vi' ? '⚠️ Không thể lấy vị trí. Hãy nhập tay!' : '⚠️ Cannot get location. Please type manually!');
  }, { timeout: 8000 });
}

// Close suggestions when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('#daInputWrap') && !e.target.closest('#daSuggestions')) {
    hideSuggestions();
  }
});
// ===== PURCHASE NOTIFICATION TOAST =====
(function(){
  const names = [
    'Minh Tuấn', 'Thu Hương', 'Quang Huy', 'Ngọc Lan', 'Văn Đức',
    'Bảo Châu', 'Hoàng Sơn', 'Kim Anh', 'Thành Nam', 'Diễm My',
    'Trí Dũng', 'Phương Linh', 'Việt Anh', 'Thanh Tâm', 'Duy Khang',
    'Hồng Nhung', 'Quốc Bảo', 'Mỹ Duyên', 'Tuấn Kiệt', 'Ánh Tuyết'
  ];

  const locations = [
    'Quận 1', 'Quận 3', 'Quận 7', 'Quận Bình Thạnh', 'Quận Gò Vấp',
    'Quận Tân Bình', 'TP. Thủ Đức', 'Quận 10', 'Quận 12', 'Hóc Môn'
  ];

  const products = [
    { name: 'BeeCombo Gà Giòn', icon: '🍗', price: '85.000đ' },
    { name: 'Burger Double Beef', icon: '🍔', price: '75.000đ' },
    { name: 'Gà Rán Sốt Chanh Dây', icon: '🍋', price: '65.000đ' },
    { name: 'Burger Xoài Cay', icon: '🌶️', price: '70.000đ' },
    { name: 'Combo Gia Đình 4 người', icon: '👨‍👩‍👧‍👦', price: '295.000đ' },
    { name: 'Kem Mochi Bee', icon: '🍦', price: '35.000đ' },
    { name: 'Trà Sữa BeeFood', icon: '🧋', price: '45.000đ' },
    { name: 'Wrap Rau Củ Nướng', icon: '🌮', price: '55.000đ' },
    { name: 'Cánh Gà Chiên Mắm', icon: '🍗', price: '60.000đ' },
    { name: 'Phần Khoai Tây Lớn', icon: '🍟', price: '30.000đ' },
    { name: 'Bộ Đôi Bee Classic', icon: '🍔', price: '120.000đ' },
    { name: 'Set Sáng BeeFood', icon: '🥞', price: '49.000đ' },
  ];

  function getRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getTimeAgo() {
    const mins = Math.floor(Math.random() * 12) + 1;
    return mins === 1 ? 'vừa xong' : `${mins} phút trước`;
  }

  function createToast() {
    const name = getRandom(names);
    const loc  = getRandom(locations);
    const prod = getRandom(products);
    const time = getTimeAgo();

    // Container
    const toast = document.createElement('div');
    toast.className = 'purchase-toast';
    toast.innerHTML = `
      <div class="pt-icon">${prod.icon}</div>
      <div class="pt-body">
        <div class="pt-name">${name} <span class="pt-loc">(${loc})</span></div>
        <div class="pt-product">vừa đặt <strong>${prod.name}</strong></div>
        <div class="pt-footer"><span class="pt-price">${prod.price}</span><span class="pt-time">${time}</span></div>
      </div>
      <button class="pt-close" aria-label="Đóng">✕</button>
    `;

    // Close button
    toast.querySelector('.pt-close').addEventListener('click', function(){
      dismissToast(toast);
    });

    document.body.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { toast.classList.add('pt-show'); });
    });

    // Auto dismiss after 4.5s
    const timer = setTimeout(() => dismissToast(toast), 4500);
    toast._timer = timer;
  }

  function dismissToast(toast) {
    clearTimeout(toast._timer);
    toast.classList.remove('pt-show');
    toast.classList.add('pt-hide');
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 500);
  }

  // First notification after 5–10s, then every 25–55s (random)
  function scheduleNext() {
    const delay = (Math.random() * 30 + 25) * 1000; // 25–55 giây
    setTimeout(function(){
      createToast();
      scheduleNext();
    }, delay);
  }

  // First one fires sooner so user sees it
  const firstDelay = (Math.random() * 5 + 5) * 1000; // 5–10 giây
  setTimeout(function(){
    createToast();
    scheduleNext();
  }, firstDelay);
})();