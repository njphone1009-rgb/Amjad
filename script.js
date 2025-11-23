
// Appearance loader - will apply saved theme settings from Supabase
async function loadAppearanceSettings(supa){
  try{
    const { data } = await supa.from('settings').select('*').limit(1).single();
    if(!data) return;
    document.documentElement.style.setProperty('--logo-header-height', (data.logo_height||200)+'px');
    document.documentElement.style.setProperty('--thumb-height', (data.thumb_height||320)+'px');
    document.documentElement.style.setProperty('--title-size', (data.title_size||18)+'px');
    document.documentElement.style.setProperty('--price-size', (data.price_size||20)+'px');
    document.documentElement.style.setProperty('--bg-color', data.bg_color||'#1a1a1a');
    document.documentElement.style.setProperty('--accent', data.accent_color||'#a88940');
    document.documentElement.style.setProperty('--text', data.text_color||'#f5f5f5');
    document.documentElement.style.setProperty('--panel-bg', data.card_color||'#0f0f0f');
    document.documentElement.style.setProperty('--font-family', data.font_family||"'Cairo',sans-serif");
    if(data.logo_url && document.querySelector('.header-full img')) document.querySelector('.header-full img').src = data.logo_url;
    if(data.slider_urls && data.slider_urls.length && document.querySelector('.slider')){
      document.querySelector('.slider').style.background = 'url('+data.slider_urls[0]+') center/cover no-repeat';
    }
  }catch(e){ console.warn('Appearance load failed',e); }
}
// ================================
//      MENU + CART SYSTEM
// ================================

function initMenu(supa) {
  loadAppearanceSettings(supa);

  window.supa = supa;

  let currentCategory = null;
  const cart = [];

  // ================================
  //      LOAD CATEGORIES
  // ================================
  async function loadCategories() {
    const { data } = await supa.from("categories").select("*").order("created_at", { ascending: false });

    const container = document.getElementById("categories");
    container.innerHTML = `<button class="tab active" data-id="">الكل</button>`;

    data.forEach((c) => {
      container.innerHTML += `<button class="tab" data-id="${c.id}">${c.name}</button>`;
    });

    container.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        container.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentCategory = btn.getAttribute("data-id") || null;
        loadMenu();
      });
    });
  }

  // ================================
  //      LOAD MENU PRODUCTS
  // ================================
  async function loadMenu() {
    let query = supa.from("products").select("*").order("created_at", { ascending: false });

    if (currentCategory) query = query.eq("category_id", currentCategory);

    const { data } = await query;
    const menu = document.getElementById("menu");

    menu.innerHTML = "";

    data.forEach((p) => {
      menu.innerHTML += `
        <div class="card">
          <div class="thumb">
            <img src="${p.img_url || ""}" alt="">
          </div>
          <div class="card-body">
            <h3>${p.name}</h3>
            <p class="price">${p.price} د.ع</p>
            <button onclick="addToCart('${p.id}', '${p.name}', '${p.price}')">إضافة</button>
          </div>
        </div>
      `;
    });
  }

  // ================================
  //      CART FUNCTIONS
  // ================================
  window.addToCart = function (id, name, price) {
    const found = cart.find((i) => i.id === id);
    if (found) found.qty++;
    else cart.push({ id, name, price: Number(price), qty: 1 });

    renderCart();
  };

  function renderCart() {
    const items = document.getElementById("cartItems");
    const total = document.getElementById("cartTotal");
    const count = document.getElementById("cartCount");

    let sum = 0;
    items.innerHTML = "";

    cart.forEach((it, i) => {
      sum += it.price * it.qty;
      items.innerHTML += `
        <div class="cart-row">
          ${it.name} × ${it.qty} — ${it.price} د.ع
          <button onclick="removeFromCart(${i})">حذف</button>
        </div>
      `;
    });

    total.textContent = sum;
    count.textContent = cart.length;
  }

  window.removeFromCart = function (i) {
    cart.splice(i, 1);
    renderCart();
  };

  window.toggleCart = function () {
    document.getElementById("cartPanel").classList.toggle("open");
  };

  window.toggleTableInput = function () {
    const type = document.getElementById("orderType").value;
    document.getElementById("tableNumber").style.display = type === "table" ? "block" : "none";
  };

  // ================================
  //       CHECKOUT
  // ================================
  window.checkout = async function () {
    const type = document.getElementById("orderType").value;
    const tableNum = document.getElementById("tableNumber").value;

    if (type === "table" && tableNum.trim() === "") {
      alert("أدخل رقم الطاولة");
      return;
    }

    if (cart.length === 0) {
      alert("السلة فارغة");
      return;
    }

    const items = cart.map((i) => ({
      id: i.id,
      name: i.name,
      price: i.price,
      qty: i.qty,
    }));

    const total = items.reduce((s, i) => s + i.price * i.qty, 0);

    // INSERT ORDER
    const { data, error } = await supa
      .from("orders")
      .insert({
        order_type: type,
        table_number: type === "table" ? tableNum : null,
        items,
        total,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      alert("خطأ: " + error.message);
      return;
    }

    alert("تم إرسال الطلب.\nرقم الطلب: " + data.order_number);

    // START LISTENING
    listenOrderStatus(data.id);

    cart.length = 0;
    renderCart();
  };

  // ================================
  //    REALTIME ORDER LISTENER
  // ================================
  function listenOrderStatus(orderId) {
    console.log("Starting realtime for:", orderId);

    supa
      .channel("order_status_" + orderId)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          const status = payload.new.status;

          console.log("ORDER STATUS:", status);

          if (status === "accepted") {
            alert("🎉 تم قبول طلبك!");
          } else if (status === "rejected") {
            alert("❌ تم رفض طلبك!");
          }
        }
      )
      .subscribe((s) => {
        console.log("Realtime:", s);
      });
  }

  // ================================
  //      INIT LOAD
  // ================================
  loadCategories();
  loadMenu();
}