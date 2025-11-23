function initAdmin(supa){
  window.supa = supa;

  async function loadCategories(){
    const {data} = await supa.from("categories").select("*").order('created_at',{ascending:false});
    const sel = document.getElementById("pCat");
    const list = document.getElementById("catsList");

    sel.innerHTML = '<option value="">اختر قسم</option>';
    list.innerHTML = "";
    if(!data) return;
    data.forEach(c=>{
      sel.innerHTML += `<option value="${c.id}">${c.name}</option>`;
      list.innerHTML += `<div class="cat-item">${c.name} <button onclick="deleteCategory('${c.id}')">حذف</button></div>`;
    });
  }

  window.addCategory = async function(){
    const name = document.getElementById("catName").value.trim();
    if(!name) return alert('أدخل اسم القسم');
    await supa.from("categories").insert({name});
    document.getElementById("catName").value='';
    loadCategories();
  }

  window.deleteCategory = async function(id){
    if(!confirm('احذف القسم؟')) return;
    await supa.from("categories").delete().eq("id",id);
    loadCategories();
  }

  async function loadProducts(){
    const {data} = await supa.from("products").select("*").order('created_at',{ascending:false});
    const tb = document.getElementById("productsList");
    tb.innerHTML = "";
    if(!data) return;
    data.forEach(p=>{
      tb.innerHTML += `
        <tr>
          <td>${p.name}</td>
          <td>${p.price}</td>
          <td>
            <button onclick="editProduct('${p.id}')">تعديل</button>
            <button onclick="deleteProduct('${p.id}')">حذف</button>
          </td>
        </tr>`;
    });
  }

  window.editProduct = async function(id){
    const {data} = await supa.from("products").select("*").eq("id",id).single();
    document.getElementById("pId").value = data.id;
    document.getElementById("pName").value = data.name;
    document.getElementById("pPrice").value = data.price;
    document.getElementById("pCat").value = data.category_id;
  }

  window.deleteProduct = async function(id){
    if(!confirm('احذف المنتج؟')) return;
    await supa.from("products").delete().eq("id",id);
    loadProducts();
  }

  window.saveProduct = async function(){
    const id = document.getElementById("pId").value;
    const name = document.getElementById("pName").value.trim();
    const price = document.getElementById("pPrice").value;
    const category_id = document.getElementById("pCat").value;
    if(!name || !price) return alert('اكمل الاسم والسعر');

    let img_url = null;
    const file = document.getElementById("pImg").files[0];
    if(file){
      const fileName = Date.now()+"_"+file.name;
      const { error: uploadError } = await supa.storage.from("product-images").upload(fileName,file);
      if(uploadError) return alert('خطأ رفع الصورة: '+uploadError.message);
      img_url = supa.storage.from("product-images").getPublicUrl(fileName).data.publicUrl;
    }

    if(id){
      await supa.from("products").update({name,price,category_id,img_url}).eq("id",id);
    } else {
      await supa.from("products").insert({name,price,category_id,img_url});
    }
    document.getElementById("pId").value='';
    document.getElementById("pName").value='';
    document.getElementById("pPrice").value='';
    document.getElementById("pImg").value='';
    loadProducts();
  }

  // ---- الطلبات ----
  window.loadOrders = async function(){
    const { data } = await supa.from("orders").select("*").order("created_at",{ascending:false});
    const tb = document.getElementById("ordersList");
    tb.innerHTML = "";
    if(!data) return;
    data.forEach(o=>{
      tb.innerHTML += `
        <tr>
          <td>${o.order_number || o.id}</td>
          <td>${o.order_type}</td>
          <td>${o.table_number||""}</td>
          <td>${o.total}</td>
          <td>${o.status}</td>
          <td>${new Date(o.created_at).toLocaleString()}</td>
          <td>
            <button onclick="updateOrderStatus('${o.id}','accepted')">قبول</button>
            <button onclick="updateOrderStatus('${o.id}','rejected')">رفض</button>
            <button onclick="deleteOrder('${o.id}')">حذف</button>
          </td>
        </tr>`;
    });
  }

  window.updateOrderStatus = async function(id,status){
    await supa.from("orders").update({status}).eq("id", id);
    loadOrders();
  }

  window.deleteOrder = async function(id){
    if(!confirm('احذف الطلب؟')) return;
    await supa.from("orders").delete().eq("id",id);
    loadOrders();
  }

  // initial
  loadCategories();
  loadProducts();
  loadOrders();
}