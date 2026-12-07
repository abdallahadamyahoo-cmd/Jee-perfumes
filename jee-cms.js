import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function initJeeCMS(app, auth, defaultPerfumes, onDataUpdated) {
  const db = getFirestore(app);
  let livePerfumes = [...defaultPerfumes];
  let liveReviews = [];
  let liveVideos = [];
  let liveOffers = [
    "اطلب دلوقتي 🚚 الشحن علينا.. على أي أوردر!",
    "جودة هاي كوبي إسباني.. تجربة تستاهل!",
    "اطلب وإنت مطمّن • لو فيه مشكلة في الإزازة، بنبدّلهالك خلال 72 ساعة"
  ];

  // 1. الاستماع اللحظي للعطور من Firestore
  onSnapshot(query(collection(db, "jee_perfumes"), orderBy("createdAt", "desc")), (snap) => {
    if (!snap.empty) {
      livePerfumes = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
    } else {
      livePerfumes = [...defaultPerfumes];
    }
    onDataUpdated({ perfumes: livePerfumes, reviews: liveReviews, videos: liveVideos, offers: liveOffers });
    renderAdminPerfumesList(livePerfumes);
  });

  // 2. الاستماع اللحظي لصور آراء وتجارب العملاء
  onSnapshot(query(collection(db, "jee_reviews"), orderBy("createdAt", "desc")), (snap) => {
    liveReviews = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
    onDataUpdated({ perfumes: livePerfumes, reviews: liveReviews, videos: liveVideos, offers: liveOffers });
    renderAdminReviewsList(liveReviews);
  });

  // 3. الاستماع اللحظي لفيديوهات التجارب
  onSnapshot(query(collection(db, "jee_videos"), orderBy("createdAt", "desc")), (snap) => {
    liveVideos = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
    onDataUpdated({ perfumes: livePerfumes, reviews: liveReviews, videos: liveVideos, offers: liveOffers });
    renderAdminVideosList(liveVideos);
  });

  // 4. الاستماع اللحظي للعروض
  onSnapshot(doc(db, "jee_settings", "offers"), (docSnap) => {
    if (docSnap.exists() && Array.isArray(docSnap.data().list) && docSnap.data().list.length > 0) {
      liveOffers = docSnap.data().list;
      onDataUpdated({ perfumes: livePerfumes, reviews: liveReviews, videos: liveVideos, offers: liveOffers });
    }
  });

  // أداة ذكية لتحويل الصورة المختارة من الموبايل إلى رابط مضغوط خفيف يحفظ مباشرة بدون الحاجة لـ Firebase Storage مدفوع
  window.compressImageFile = (file, maxWidth = 700) => {
    return new Promise((resolve) => {
      if (!file) return resolve(null);
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, maxWidth / img.width);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  // ==================== ترحيل العطور الافتراضية أول مرة ====================
  window.seedJeePerfumes = async () => {
    if (!confirm("رفع العطور الافتراضية لقاعدة البيانات لتتمكن من تعديلها وإضافة غيرها؟")) return;
    for (const p of defaultPerfumes) {
      await addDoc(collection(db, "jee_perfumes"), {
        ...p,
        createdAt: serverTimestamp()
      });
    }
    alert("تم تفعيل قاعدة بيانات العطور بنجاح ✨");
  };

  // ==================== إضافة عطر جديد بالمكونات الثلاثية ====================
  window.adminAddPerfume = async () => {
    const name = document.getElementById('admPerfName').value.trim();
    const price50 = parseFloat(document.getElementById('admPrice50').value);
    const price100 = parseFloat(document.getElementById('admPrice100').value);
    const gender = document.getElementById('admGender').value;
    const season = document.getElementById('admSeason').value;
    const collectionTag = document.getElementById('admCollection').value;

    const topNotes = document.getElementById('admTopNotes').value.trim();
    const heartNotes = document.getElementById('admHeartNotes').value.trim();
    const baseNotes = document.getElementById('admBaseNotes').value.trim();

    const topPct = parseInt(document.getElementById('admTopPct').value) || 30;
    const heartPct = parseInt(document.getElementById('admHeartPct').value) || 40;
    const basePct = parseInt(document.getElementById('admBasePct').value) || 30;

    const imageUrlInput = document.getElementById('admPerfImgUrl').value.trim();
    const imageFile = document.getElementById('admPerfImgFile').files[0];

    if (!name || isNaN(price100) || !topNotes || !heartNotes || !baseNotes) {
      alert("يرجى إدخال اسم العطر، سعر الـ 100ml، ومكونات الهرم الثلاثي كاملة");
      return;
    }

    const btn = document.getElementById('admAddPerfBtn');
    btn.disabled = true;
    btn.textContent = "جاري حفظ العطر...";

    try {
      let finalImage = imageUrlInput || "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80";
      if (imageFile) {
        finalImage = await window.compressImageFile(imageFile, 650);
      }

      await addDoc(collection(db, "jee_perfumes"), {
        id: Date.now(),
        name,
        prices: { "50ml": price50 || Math.round(price100 * 0.6), "100ml": price100 },
        gender,
        season,
        collectionTag,
        rating: 5.0,
        reviewsCount: 1,
        image: finalImage,
        pyramid: {
          top: { notes: topNotes, pct: topPct },
          heart: { notes: heartNotes, pct: heartPct },
          base: { notes: baseNotes, pct: basePct }
        },
        longevity: 92,
        sillage: 88,
        createdAt: serverTimestamp()
      });

      ['admPerfName', 'admPrice50', 'admPrice100', 'admTopNotes', 'admHeartNotes', 'admBaseNotes', 'admPerfImgUrl'].forEach(id => {
        document.getElementById(id).value = '';
      });
      document.getElementById('admPerfImgFile').value = '';
      alert(`تم نشر عطر "${name}" في المتجر بنجاح! 👑`);
    } catch (e) {
      alert("خطأ: " + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "+ نشر العطر في المتجر";
    }
  };

  window.adminEditPerfumePrice = async (docId, current100) => {
    const newPriceStr = prompt("اكتب السعر الجديد لحجم 100ml بالجنيه:", current100);
    if (!newPriceStr) return;
    const p100 = parseFloat(newPriceStr);
    if (isNaN(p100) || p100 <= 0) return alert("رقم غير صحيح");
    await updateDoc(doc(db, "jee_perfumes", docId), {
      "prices.100ml": p100,
      "prices.50ml": Math.round(p100 * 0.6)
    });
    alert("تم تحديث السعر فوراً ✅");
  };

  window.adminDeletePerfume = async (docId, name) => {
    if (!confirm(`حذف عطر "${name}" نهائياً؟`)) return;
    await deleteDoc(doc(db, "jee_perfumes", docId));
    alert("تم حذف العطر 🗑️");
  };

  // ==================== إضافة صورة رأي عميل ====================
  window.adminAddReviewPhoto = async () => {
    const clientName = document.getElementById('admRevName').value.trim() || "عميل JEE";
    const comment = document.getElementById('admRevComment').value.trim();
    const file = document.getElementById('admRevFile').files[0];

    if (!file) return alert("يرجى اختيار صورة التقييم أو الأوردر من جهازك");

    const btn = document.getElementById('admAddRevBtn');
    btn.disabled = true;
    btn.textContent = "جاري رفع الصورة...";

    try {
      const compressed = await window.compressImageFile(file, 600);
      await addDoc(collection(db, "jee_reviews"), {
        clientName,
        comment,
        image: compressed,
        createdAt: serverTimestamp()
      });
      document.getElementById('admRevName').value = '';
      document.getElementById('admRevComment').value = '';
      document.getElementById('admRevFile').value = '';
      alert("تمت إضافة صورة تقييم العميل لمعرض الثقة 📸");
    } catch (e) {
      alert("خطأ: " + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "+ نشر صورة التقييم";
    }
  };

  window.adminDeleteReview = async (docId) => {
    if (!confirm("حذف هذه الصورة؟")) return;
    await deleteDoc(doc(db, "jee_reviews", docId));
  };

  // ==================== إضافة فيديو تجربة / ريفيو ====================
  window.adminAddVideo = async () => {
    const title = document.getElementById('admVidTitle').value.trim();
    const rawUrl = document.getElementById('admVidUrl').value.trim();
    if (!title || !rawUrl) return alert("يرجى كتابة عنوان الفيديو ووضع الرابط");

    // تحويل روابط يوتيوب العادية أو Shorts إلى Embed تلقائياً
    let embedUrl = rawUrl;
    const ytMatch = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([a-zA-Z0-9_-]{11})/);
    if (ytMatch) {
      embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}`;
    }

    await addDoc(collection(db, "jee_videos"), {
      title,
      url: embedUrl,
      isYoutube: Boolean(ytMatch),
      createdAt: serverTimestamp()
    });

    document.getElementById('admVidTitle').value = '';
    document.getElementById('admVidUrl').value = '';
    alert("تم نشر فيديو التجربة بنجاح 🎬");
  };

  window.adminDeleteVideo = async (docId) => {
    if (!confirm("حذف هذا الفيديو؟")) return;
    await deleteDoc(doc(db, "jee_videos", docId));
  };

  // ==================== تحديث عروض الشريط العلوي ====================
  window.adminSaveOffers = async () => {
    const o1 = document.getElementById('admOffer1').value.trim();
    const o2 = document.getElementById('admOffer2').value.trim();
    const o3 = document.getElementById('admOffer3').value.trim();
    const list = [o1, o2, o3].filter(Boolean);
    if (list.length === 0) return alert("اكتب عرض واحد على الأقل");

    await setDoc(doc(db, "jee_settings", "offers"), { list }, { merge: true });
    alert("تم تحديث عروض الموقع بنجاح 🔥");
  };

  // رسم القوائم جوه لوحة الأدمن
  function renderAdminPerfumesList(items) {
    const box = document.getElementById('admPerfumesList');
    if (!box) return;
    const isSeeded = items.length > 0 && items[0].docId;
    document.getElementById('admSeedBox')?.classList.toggle('hidden', isSeeded);

    if (!isSeeded) {
      box.innerHTML = '<p class="text-xs opacity-60 text-center py-2">اضغط على الزر الذهبي بالأعلى لتفعيل تعديل العطور.</p>';
      return;
    }

    box.innerHTML = items.map(p => `
      <div class="parchment-subcard p-3 rounded-xl flex justify-between items-center text-xs">
        <div>
          <p class="font-extrabold">${p.name}</p>
          <p class="text-[11px] opacity-70">100ml: ${p.prices?.["100ml"] || 0} LE • ${p.gender}</p>
        </div>
        <div class="flex gap-1.5">
          <button onclick="adminEditPerfumePrice('${p.docId}', ${p.prices?.["100ml"] || 1400})" class="btn-gold px-2.5 py-1 rounded-lg text-[10px]">السعر</button>
          <button onclick="adminDeletePerfume('${p.docId}', '${p.name}')" class="bg-red-600 text-white px-2 py-1 rounded-lg text-[10px] font-bold">✕</button>
        </div>
      </div>
    `).join('');
  }

  function renderAdminReviewsList(reviews) {
    const box = document.getElementById('admReviewsList');
    if (!box) return;
    box.innerHTML = reviews.map(r => `
      <div class="parchment-subcard p-2.5 rounded-xl flex justify-between items-center text-xs">
        <div class="flex items-center gap-2">
          <img src="${r.image}" class="w-10 h-10 rounded-lg object-cover">
          <span class="font-bold">${r.clientName}</span>
        </div>
        <button onclick="adminDeleteReview('${r.docId}')" class="bg-red-600 text-white px-2 py-1 rounded-lg text-[10px]">حذف</button>
      </div>
    `).join('');
  }

  function renderAdminVideosList(videos) {
    const box = document.getElementById('admVideosList');
    if (!box) return;
    box.innerHTML = videos.map(v => `
      <div class="parchment-subcard p-2.5 rounded-xl flex justify-between items-center text-xs">
        <span class="font-bold truncate max-w-[200px]">🎬 ${v.title}</span>
        <button onclick="adminDeleteVideo('${v.docId}')" class="bg-red-600 text-white px-2 py-1 rounded-lg text-[10px]">حذف</button>
      </div>
    `).join('');
  }
}
