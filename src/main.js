import './style.css';
import { supabase } from './supabase.js';

const app = document.querySelector('#app');
let session = null, profile = null, wallet = null, transactions = [], currentTab = 'home', userRoles = [], merchant = null, serviceCatalog = [], serviceProducts = [];

const icon = (name) => {
  const paths = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    services:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    activity:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
    profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', send:'<path d="m4 4 17 8-17 8 3-8zM7 12h14"/>',
    shop:'<path d="M3 9 5 3h14l2 6M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',
    cash:'<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3"/><path d="M7 9h.01M17 15h.01"/>',
    bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>',
    card:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1.1-1.7 1.3-1.7 2.7M12 17h.01"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',
    logout:'<path d="M10 17l5-5-5-5M15 12H3M21 3v18"/>',
    arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>'
  };
  return `<svg class="nabd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||'<circle cx="12" cy="12" r="8"/>'}</svg>`;
};

function money(v, currency='ILS') {
  return new Intl.NumberFormat('ar-PS',{style:'currency',currency}).format(Number(v || 0));
}
function esc(v='') { return String(v).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toast(message, type='info') {
  const el=document.createElement('div'); el.className=`toast ${type}`; el.textContent=message; document.body.append(el);
  setTimeout(()=>el.remove(),3500);
}
function logo(){return `<div class="brand-mark"><span>ن</span><i></i></div>`;}

async function loadData() {
  const {data:u}=await supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
  profile=u;
  const {data:roleRows}=await supabase.from('user_roles').select('role').eq('user_id',session.user.id);
  userRoles=(roleRows||[]).map(x=>x.role);
  const {data:merchantRow}=await supabase.from('merchants').select('id,display_name,legal_name,status,category').eq('owner_user_id',session.user.id).maybeSingle();
  merchant=merchantRow||null;
  const {data:services,error:servicesError}=await supabase.from('service_catalog').select('id,title_ar,title_en,description_ar,category,requires_kyc,requires_account_number,min_amount,max_amount,currency,fee_mode,fee_value').eq('enabled',true).order('title_ar');
  serviceCatalog=servicesError?[]:(services||[]);
  if(serviceCatalog.length){const {data:products}=await supabase.from('service_products').select('id,service_id,code,name_ar,description,face_value,price_amount,currency').in('service_id',serviceCatalog.map(x=>x.id)).eq('enabled',true).order('sort_order');serviceProducts=products||[];}else serviceProducts=[];
  const {data:w,error:we}=await supabase.from('wallets').select('*').eq('user_id',session.user.id).maybeSingle();
  wallet=we?null:w;
  if(wallet){
    const {data:t}=await supabase.from('wallet_transactions').select('id,reference,operation,status,amount,fee,currency,description,created_at,sender_wallet_id,receiver_wallet_id').or(`sender_wallet_id.eq.${wallet.id},receiver_wallet_id.eq.${wallet.id}`).order('created_at',{ascending:false}).limit(8);
    transactions=t||[];
  } else transactions=[];
}
function authView(){
  app.innerHTML=`<main class="auth-shell"><section class="auth-art">${logo()}<div><p class="eyebrow">NABD CASH · محفظتك الرقمية</p><h1>كل خدماتك المالية<br><em>بنبضة واحدة.</em></h1><p class="muted-light">تجربة مالية أكثر وضوحاً، أماناً، وقرباً منك.</p></div><div class="art-foot">خدماتك المالية أقرب إليك</div></section><section class="auth-panel"><div class="auth-card"><div class="mobile-logo">${logo()}<b>نبض كاش</b></div><span class="eyebrow">مرحباً بعودتك</span><h2>تسجيل الدخول</h2><p class="sub">أدخل رقم جوالك وكلمة المرور للوصول إلى محفظتك.</p><form id="loginForm"><label>رقم الجوال</label><input name="phone" type="tel" inputmode="tel" placeholder="059xxxxxxx" autocomplete="tel" required><label>كلمة المرور</label><input name="password" type="password" placeholder="أدخل كلمة المرور" autocomplete="current-password" required minlength="8"><button class="primary wide" type="submit">دخول آمن <span>←</span></button></form><div class="auth-divider"><span>مستخدم جديد؟</span></div><button class="secondary wide" id="signupOpen">إنشاء حساب مواطن</button><p class="secure-note">◇ اتصال مشفّر · لا نطلب منك مشاركة كلمة المرور مع أي شخص</p></div></section></main>`;
  document.querySelector('#loginForm').addEventListener('submit',login);
  document.querySelector('#signupOpen').addEventListener('click',signupView);
}
function signupView(){
  app.innerHTML=`<main class="auth-shell"><section class="auth-art">${logo()}<div><p class="eyebrow">NABD CASH</p><h1>ابدأ رحلتك<br><em>المالية بثقة.</em></h1><p class="muted-light">حسابك ومحفظتك في مكان واحد.</p></div></section><section class="auth-panel"><div class="auth-card"><button class="back" id="back">← العودة للدخول</button><span class="eyebrow">حساب جديد</span><h2>إنشاء حساب مواطن</h2><p class="sub">أكمل بياناتك الأساسية. قد يتطلب التسجيل تفعيل مزود التحقق من الهاتف في إعدادات المشروع.</p><form id="signupForm"><label>الاسم الكامل</label><input name="name" required autocomplete="name"><label>رقم الجوال</label><input name="phone" type="tel" inputmode="tel" placeholder="059xxxxxxx" required><label>كلمة المرور</label><input name="password" type="password" minlength="8" required><button class="primary wide">إنشاء الحساب</button></form><p class="secure-note">بإنشاء الحساب أنت توافق على شروط الاستخدام وسياسة الخصوصية.</p></div></section></main>`;
  document.querySelector('#back').onclick=authView;
  document.querySelector('#signupForm').onsubmit=async e=>{
    e.preventDefault(); const f=new FormData(e.currentTarget), phone=String(f.get('phone')).trim();
    const {data,error}=await supabase.auth.signUp({phone,password:String(f.get('password')),options:{data:{full_name:String(f.get('name')).trim()}}});
    if(error) return toast(error.message,'error');
    if(data.session){session=data.session; await boot();}
    else toast('تم إرسال طلب التسجيل. أكمل خطوة التحقق المطلوبة من إعدادات المصادقة.','success');
  };
}
async function login(e){
  e.preventDefault(); const f=new FormData(e.currentTarget);
  const {data,error}=await supabase.auth.signInWithPassword({phone:String(f.get('phone')).trim(),password:String(f.get('password'))});
  if(error) return toast('تعذر تسجيل الدخول: '+error.message,'error');
  session=data.session; await boot();
}
function serviceCard(key,title,desc,disabled=false){
 return `<button class="service ${disabled?'disabled':''}" data-service="${key}" ${disabled?'disabled':''}><span class="service-icon">${icon(key)}</span><b>${title}</b><small>${desc}</small><i>←</i></button>`;
}
function homeView(){
 if(merchant?.status==='pending') return merchantPendingView();
 if(merchant?.status==='active' && userRoles.includes('merchant')) return merchantHomeView();
 const first=(profile?.full_name||'أهلاً بك').split(' ')[0];
 app.innerHTML=`<div class="app-frame"><header class="topbar"><div class="brand">${logo()}<div><b>نبض كاش</b><small>NABD CASH</small></div></div><div class="top-actions"><button class="icon-btn" id="notifications" aria-label="الإشعارات">♧</button><button class="avatar" id="profileBtn">${esc(first.slice(0,1))}</button></div></header>
 <main class="page"><section class="welcome"><div><span class="eyebrow">مساء الخير</span><h1>${esc(first)}، أهلاً بك 👋</h1><p>كل خدمات محفظتك أقرب إليك.</p></div><span class="welcome-spark">✦</span></section>
 <section class="balance-card"><div class="balance-top"><span>الرصيد المتاح في محفظتك</span><span class="live-dot">● متصل</span></div><div class="balance">${wallet?money(wallet.available_balance,wallet.currency):'غير متاح'}</div><div class="wallet-number">رقم المحفظة <span>•••• •••• ${wallet?esc(wallet.id.slice(-4)):'—'}</span></div><div class="balance-actions"><button data-tab="services"><b>＋</b> شحن المحفظة</button><button data-tab="activity">كشف الحساب ↗</button></div></section>
 <section class="service-center"><div class="service-center-icon">${icon('shield')}</div><div><span class="eyebrow">مركز الخدمات</span><h2>خدمات متاحة لك</h2><p>${serviceCatalog.length?`تتوفر حالياً ${serviceCatalog.length} خدمة معتمدة في محفظتك.`:'نعرض هنا الخدمات التي اعتمدتها الإدارة بعد اكتمال الربط والاختبار.'} لا نعرض أسماء مزودي الخدمة أو تفاصيل واجهات الربط.</p></div><button data-tab="services" class="text-link">التفاصيل ←</button></section>
 <section class="section-head"><div><span class="eyebrow">حركة محفظتك</span><h2>آخر العمليات</h2></div><button data-tab="activity" class="text-link">عرض الكل ←</button></section>
 <section class="transactions">${transactions.length?transactions.map(tx=>transactionRow(tx)).join(''):`<div class="empty"><span>⇄</span><b>لا توجد عمليات حتى الآن</b><p>ستظهر هنا حركات محفظتك الفعلية بعد تنفيذها.</p></div>`}</section>
 <p class="disclaimer">الرصيد والعمليات المعروضة تُقرأ مباشرة من حسابك في نبض كاش. لا يتم إنشاء حركات أو أرصدة تجريبية.</p></main>${bottomNav()}</div>`;
 bindNav();
}
function merchantPendingView(){
 app.innerHTML=`<div class="app-frame"><header class="topbar"><div class="brand">${logo()}<div><b>نبض كاش</b><small>MERCHANT ACCOUNT</small></div></div><button class="icon-btn" id="logout">${icon('logout')}</button></header><main class="page inner-page"><section class="merchant-welcome"><span class="eyebrow">MERCHANT ONBOARDING</span><h1>طلب التاجر قيد المراجعة</h1><p>تم إنشاء حساب نشاطك التجاري بواسطة الإدارة. لن تظهر أدوات التاجر أو صلاحيات التحصيل حتى اعتماد الطلب والتحقق من الهوية.</p><div class="merchant-status">${icon('shield')} <b>${esc(merchant?.display_name||'النشاط التجاري')}</b><span>قيد المراجعة</span></div></section><section class="notice"><b>ما الذي يحدث الآن؟</b><p>تراجع الإدارة بيانات النشاط التجاري وملف KYC. بعد الموافقة ستظهر لك واجهة التاجر ضمن التطبيق نفسه.</p></section></main></div>`;
 document.querySelector('#logout')?.addEventListener('click',async()=>{await supabase.auth.signOut();session=null;authView();});
}
function merchantHomeView(){
 const incoming=transactions.filter(x=>x.operation==='merchant_payment' && x.receiver_wallet_id===wallet?.id);
 app.innerHTML=`<div class="app-frame"><header class="topbar"><div class="brand">${logo()}<div><b>نبض كاش</b><small>MERCHANT PORTAL</small></div></div><div class="top-actions"><button class="icon-btn" id="notifications">${icon('bell')}</button><button class="avatar" id="profileBtn">${esc((profile?.full_name||'ت').slice(0,1))}</button></div></header><main class="page"><section class="welcome"><div><span class="eyebrow">بوابة التاجر</span><h1>${esc(merchant?.display_name||'متجرك')}، أهلاً بك</h1><p>أدِر حساب نشاطك من نفس تطبيق نبض كاش.</p></div><span class="welcome-spark">✦</span></section><section class="balance-card"><div class="balance-top"><span>رصيد محفظة النشاط</span><span class="live-dot">● حساب تاجر معتمد</span></div><div class="balance">${wallet?money(wallet.available_balance,wallet.currency):'غير متاح'}</div><div class="wallet-number">نوع الحساب <span>تاجر</span></div></section><div class="stats merchant-stats"><article><span>العمليات الواردة</span><b>${incoming.length}</b><small>من السجلات المحفوظة</small></article><article><span>حالة المحفظة</span><b>${wallet?.status==='active'?'نشطة':'موقوفة'}</b><small>حسب حالة قاعدة البيانات</small></article></div><section class="service-center"><div class="service-center-icon">${icon('shop')}</div><div><span class="eyebrow">MERCHANT TOOLS</span><h2>أدوات التاجر</h2><p>تم إخفاء أدوات التحصيل والتسوية غير المكتملة. ستظهر بعد ربط بوابة الدفع واعتماد عمليات الاختبار.</p></div></section><section class="section-head"><div><span class="eyebrow">ACTIVITY</span><h2>آخر العمليات الواردة</h2></div></section><section class="transactions">${incoming.length?incoming.map(tx=>transactionRow(tx)).join(''):`<div class="empty"><span>${icon('activity')}</span><b>لا توجد عمليات واردة</b><p>ستظهر عمليات التحصيل المعتمدة هنا.</p></div>`}</section></main>${bottomNav()}</div>`;
 bindNav();
}

function transactionRow(tx){
 const incoming=tx.receiver_wallet_id===wallet?.id;
 const title=({transfer:incoming?'حوالة واردة':'تحويل صادر',topup:'شحن محفظة',withdrawal:'سحب نقدي',merchant_payment:'دفع لتاجر',bill_payment:'دفع فاتورة',refund:'استرداد',adjustment:'تسوية رصيد',fee:'رسوم'})[tx.operation]||tx.operation;
 const sign=incoming?'+':'−';
 return `<div class="tx-row"><div class="tx-icon ${incoming?'in':'out'}">${incoming?'＋':'↗'}</div><div class="tx-info"><b>${esc(title)}</b><small>${esc(tx.reference)} · ${new Date(tx.created_at).toLocaleDateString('ar-PS')}</small><span class="status ${tx.status}">${({succeeded:'مكتملة',pending:'قيد الانتظار',processing:'قيد المعالجة',failed:'فشلت',reversed:'معكوسة',cancelled:'ملغاة'})[tx.status]||esc(tx.status)}</span></div><strong class="${incoming?'positive':'negative'}">${sign} ${money(tx.amount,tx.currency)}</strong></div>`;
}
function bottomNav(){return `<nav class="bottom-nav">${[['home','الرئيسية'],['services','الخدمات'],['activity','العمليات'],['profile','حسابي']].map(([k,v])=>`<button data-tab="${k}" class="${currentTab===k?'active':''}"><span>${icon(k)}</span>${v}</button>`).join('')}</nav>`;}
function bindNav(){
 document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{currentTab=b.dataset.tab;renderTab();}));
 document.querySelector('#profileBtn')?.addEventListener('click',()=>{currentTab='profile';renderTab();});
 document.querySelector('#notifications')?.addEventListener('click',()=>{currentTab='notifications';renderTab();});
 document.querySelectorAll('[data-service]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return; currentTab=b.dataset.service==='help'?'support':'services';renderTab();}));
}
async function renderTab(){
 if(currentTab==='home') return homeView();
 const title={services:'خدمات محفظتي',activity:'العمليات المالية',profile:'حسابي',notifications:'الإشعارات',support:'المساعدة والدعم'}[currentTab]||'الخدمات';
 let body='';
 if(currentTab==='activity') body=`<section class="transactions">${transactions.length?transactions.map(transactionRow).join(''):`<div class="empty"><span>⇄</span><b>لا توجد عمليات مسجلة</b><p>ستظهر حركاتك الفعلية هنا.</p></div>`}</section>`;
 else if(currentTab==='services') body=serviceCatalog.length?`<div class="service-catalog-grid">${serviceCatalog.map(s=>{const category=({mobile_recharge:'شحن اتصالات',mobile_data:'باقات إنترنت',games:'ألعاب',gift_cards:'بطاقات رقمية',subscriptions:'اشتراكات',bill_payment:'فواتير',ai_topup:'ذكاء اصطناعي',crypto:'أصول رقمية',merchant_payment:'مدفوعات',custom:'خدمات متنوعة'})[s.category]||'خدمة رقمية';const limits=[s.min_amount!=null?`أدنى ${money(s.min_amount,s.currency)}`:'',s.max_amount!=null?`أعلى ${money(s.max_amount,s.currency)}`:''].filter(Boolean).join(' · ');const packages=serviceProducts.filter(p=>p.service_id===s.id);return `<article class="catalog-service"><div class="catalog-service-top"><span class="catalog-service-icon">${s.category==='mobile_recharge'?'▣':s.category==='ai_topup'?'✧':s.category==='crypto'?'◈':s.category==='bill_payment'?'▤':'◇'}</span><span class="catalog-service-status">متاحة</span></div><small>${esc(category)}</small><h3>${esc(s.title_ar)}</h3><p>${esc(s.description_ar||'خدمة رقمية معتمدة من نبض كاش.')}</p>${limits?`<div class="catalog-limits">${esc(limits)}</div>`:''}${packages.length?`<div class="catalog-packages">${packages.slice(0,4).map(p=>`<div><span>${esc(p.name_ar)}</span><b>${s.category==='crypto'?`${p.face_value!=null?`${p.face_value} USDT · `:''}${p.price_amount!=null?money(p.price_amount,p.currency):'حسب التعرفة'}`:p.price_amount!=null?money(p.price_amount,p.currency):p.face_value!=null?money(p.face_value,p.currency):'حسب التعرفة'}</b></div>`).join('')}</div>`:''}<div class="catalog-service-foot">${s.requires_kyc?'قد تتطلب التحقق من الهوية':'متاحة للحسابات المؤهلة'} <span>نبض كاش</span></div></article>`;}).join('')}</div><p class="catalog-privacy">تظهر لك أسماء الخدمات فقط. بيانات الشركاء ووسائل الاتصال الداخلية محمية داخل أنظمة نبض كاش.</p>`:`<div class="service-center"><div class="service-center-icon">${icon('shield')}</div><div><span class="eyebrow">SERVICE AVAILABILITY</span><h2>لا توجد خدمات تشغيلية متاحة حالياً</h2><p>أخفينا الخدمات غير المكتملة، بما فيها قنوات الشحن والدفع التي لم تجتز الاختبارات. ستظهر الخدمات هنا بعد اعتمادها من الإدارة.</p></div></div>`;
 else if(currentTab==='profile') body=`<div class="profile-card"><div class="profile-avatar">${esc((profile?.full_name||'ن').slice(0,1))}</div><h3>${esc(profile?.full_name||'مستخدم نبض كاش')}</h3><p>${esc(profile?.phone||session.user.phone||'')}</p><span class="status ${profile?.status||'pending'}">${profile?.status==='active'?'حساب نشط':'الحساب بانتظار التفعيل'}</span></div><div class="settings-list"><div>حالة المحفظة <b>${wallet?.status==='active'?'نشطة':'بانتظار التفعيل'}</b></div><div>العملة <b>${esc(wallet?.currency||'ILS')}</b></div><button id="logout">تسجيل الخروج <span>↪</span></button></div>`;
 else if(currentTab==='notifications'){const {data}=await supabase.from('notifications').select('*').order('created_at',{ascending:false}).limit(30);body=data?.length?data.map(n=>`<div class="notice"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><small>${new Date(n.created_at).toLocaleString('ar-PS')}</small></div>`).join(''):`<div class="empty"><span>♧</span><b>لا توجد إشعارات</b><p>سنخبرك هنا بكل جديد.</p></div>`;}
 else body=`<div class="notice"><b>مركز المساعدة</b><p>تواصل مع فريق الدعم عبر قنوات نبض كاش الرسمية.</p></div>`;
 app.innerHTML=`<div class="app-frame"><header class="topbar"><div class="brand">${logo()}<div><b>نبض كاش</b><small>NABD CASH</small></div></div><button class="icon-btn" data-tab="home">⌂</button></header><main class="page inner-page"><button class="back" data-tab="home">← الرئيسية</button><span class="eyebrow">NABD CASH</span><h1>${title}</h1>${body}</main>${bottomNav()}</div>`;
 bindNav(); document.querySelector('#logout')?.addEventListener('click',async()=>{await supabase.auth.signOut();session=null;authView();});
}
async function boot(){
 const {data:{session:s}}=await supabase.auth.getSession(); session=s;
 if(!session){authView();return;}
 await loadData(); currentTab='home'; homeView();
}
supabase.auth.onAuthStateChange((_event,s)=>{session=s;if(!s)authView();});
boot();

if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
