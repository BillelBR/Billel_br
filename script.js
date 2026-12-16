(function () {
  'use strict';

  /* ================= translations ================= */
  var T = {
    en: {
      title: 'Billel Bouras | Web Developer & Graphic Designer',
      roles: ['Web Developer', 'Graphic Designer', 'Freelancer'],
      a_close: 'Close menu', a_menu: 'Open menu', a_theme: 'Switch light / dark', a_top: 'Back to top',
      p_name: 'Billel Bouras', p_title: 'Web Developer & Graphic Designer', p_status: 'Available for freelance', p_cv: 'Download CV',
      s_overview: 'Overview', s_web: 'Web Developer', s_gd: 'Graphic Designer', s_freelance: 'Freelance', s_available: 'Available',
      s_address: 'Address', s_city: 'Blida, Algeria', s_languages: 'Languages', l_ar: 'Arabic', l_fr: 'French', l_en: 'English',
      s_skills: 'Skills', s_life: 'Life skills / work experience',
      x_truck: 'Truck Mechanics', x_moto: 'Motorcycle delivery', x_carp: 'Carpentry', x_body: 'Car Body Repair',
      hud_model: '3D model', hud_loading: 'Loading 3D model', hud_hint: 'Move to steer. Hold for afterburner. Click to roll.',
      h_kicker: 'Blida, Algeria · Freelancer', h_im: "I'm Billel BR",
      h_desc: 'A web developer and graphic designer who loves turning ideas into clean code and eye-catching visuals. I build responsive websites and design creative brands that feel good and work even better.',
      h_work: 'View my work', h_contact: 'Contact me',
      sv_title: 'My Services',
      sv1_t: 'Web Development', sv1_d: 'Responsive websites, blogs, dashboards, and custom web solutions.',
      sv2_t: 'Frontend Development', sv2_d: 'Modern UI with HTML, CSS, JavaScript, and performance-focused layouts.',
      sv3_t: 'Graphic Design', sv3_d: 'Logos, branding, social media designs, and visual identity.',
      sv4_t: 'UI / UX Design', sv4_d: 'Clean, user-friendly interfaces for websites and web apps.',
      sv5_t: 'WordPress Development', sv5_d: 'Custom WordPress websites, themes, and content management.',
      sv6_t: 'Website Maintenance', sv6_d: 'Updates, fixes, performance optimization, and technical support.',
      ed_title: 'Education & Certifications',
      ed1_t: 'Professional Training Degree', ed1_s: 'National Specialized Institute of Vocational Training, Blida', ed1_d: 'Specialized in graphic arts, printing industries, and digital media.',
      ed2_t: 'Web Development', ed2_s: 'Self-taught and practical projects', ed2_d: 'HTML, CSS, JavaScript, PHP, MySQL, responsive design, and real-world applications.',
      ed3_t: 'Graphic Design & Branding', ed3_s: 'Freelance and self-learning', ed3_d: 'Logo design, visual identity, social media graphics using Adobe tools and Canva.',
      w_title: 'Recent Work', w_all: 'All', w_web: 'Web & Apps', w_design: 'Design',
      w_visit: 'Visit site', w_source: 'Source & download', w_github: 'Source on GitHub', w_live: 'Open live', w_code: 'Code', w_behance: 'See on Behance',
      c_site: 'Website', c_desktop: 'Desktop app · TypeScript', c_desktop_rust: 'Desktop app · Rust', c_webapp: 'Web app', c_gd: 'Graphic Design', c_ux: 'UI / UX Design',
      p1_d: 'The website of Positiv, an embedded creative team for channel partners: brand systems, sales assets, websites and campaigns.',
      p2_d: 'A video editor for Windows that works with you and with AI: timeline editing, motion graphics, automatic subtitles and an assistant for repetitive edits. Everything runs on your computer.',
      p3_d: 'A writing assistant for every app on your computer: word suggestions as you type, instant correction, offline translation between English, French and Arabic, and a wrong-keyboard fixer.',
      p4_d: 'Live gold prices in Algeria for 18, 21, 22 and 24 carat, calculated for the parallel market, with charts and an Arabic / English switch.',
      p5_t: 'Canteen Management System', p5_d: 'Complete system for managing meals, suppliers, stock, users and daily operations, with a dashboard and charts.',
      p6_t: 'Visual Identity & Branding', p6_d: 'Logo design, branding, and complete visual identity.',
      p7_t: 'UI / UX Design', p7_d: 'User-centered interfaces and interactive web experiences.',
      p8_t: 'Social Media Designs', p8_d: 'Creative posts and marketing visuals for social platforms.',
      ct_title: 'Get In Touch', ct_name: 'Your name', ct_email: 'Your email', ct_msg: 'Tell me about your project', ct_send: 'Send message',
      ct_addr: 'Address', ct_mail: 'Email', ct_phone: 'Phone',
      n_home: 'Home', n_services: 'Services', n_education: 'Education', n_works: 'Works', n_contact: 'Contact', f_rights: 'All rights reserved.', f_model: '3D model:'
    },
    ar: {
      title: 'بلال بوراس | مطوّر ويب ومصمّم جرافيك',
      roles: ['مطوّر ويب', 'مصمّم جرافيك', 'عمل حر'],
      a_close: 'إغلاق القائمة', a_menu: 'فتح القائمة', a_theme: 'تبديل الوضع الفاتح / الداكن', a_top: 'العودة للأعلى',
      p_name: 'بلال بوراس', p_title: 'مطوّر ويب ومصمّم جرافيك', p_status: 'متاح للعمل الحر', p_cv: 'تحميل السيرة الذاتية',
      s_overview: 'نظرة عامة', s_web: 'مطوّر ويب', s_gd: 'مصمّم جرافيك', s_freelance: 'العمل الحر', s_available: 'متاح',
      s_address: 'العنوان', s_city: 'البليدة، الجزائر', s_languages: 'اللغات', l_ar: 'العربية', l_fr: 'الفرنسية', l_en: 'الإنجليزية',
      s_skills: 'المهارات', s_life: 'مهارات حياتية / خبرات عمل',
      x_truck: 'ميكانيك الشاحنات', x_moto: 'التوصيل بالدراجة النارية', x_carp: 'النجارة', x_body: 'إصلاح هياكل السيارات',
      hud_model: 'نموذج ثلاثي الأبعاد', hud_loading: 'جارٍ تحميل النموذج', hud_hint: 'حرّك الفأرة للتوجيه. اضغط مطوّلاً للمحرّك اللاحق. انقر لدورة كاملة.',
      h_kicker: 'البليدة، الجزائر · عمل حر', h_im: 'أنا بلال BR',
      h_desc: 'مطوّر ويب ومصمّم جرافيك أحوّل الأفكار إلى كود نظيف وتصاميم لافتة. أبني مواقع متجاوبة وهويات إبداعية تبدو جميلة وتعمل بشكل أفضل.',
      h_work: 'شاهد أعمالي', h_contact: 'تواصل معي',
      sv_title: 'خدماتي',
      sv1_t: 'تطوير الويب', sv1_d: 'مواقع متجاوبة ومدوّنات ولوحات تحكّم وحلول ويب مخصّصة.',
      sv2_t: 'تطوير الواجهات الأمامية', sv2_d: 'واجهات حديثة بـ HTML وCSS وJavaScript وتخطيطات تركّز على الأداء.',
      sv3_t: 'التصميم الجرافيكي', sv3_d: 'شعارات وهويات بصرية وتصاميم لوسائل التواصل الاجتماعي.',
      sv4_t: 'تصميم الواجهات وتجربة المستخدم', sv4_d: 'واجهات نظيفة وسهلة الاستخدام للمواقع والتطبيقات.',
      sv5_t: 'تطوير ووردبريس', sv5_d: 'مواقع ووردبريس مخصّصة وقوالب وإدارة للمحتوى.',
      sv6_t: 'صيانة المواقع', sv6_d: 'تحديثات وإصلاحات وتحسين للأداء ودعم تقني.',
      ed_title: 'التعليم والشهادات',
      ed1_t: 'شهادة التكوين المهني', ed1_s: 'المعهد الوطني المتخصص في التكوين المهني، البليدة', ed1_d: 'تخصص في الفنون الغرافيكية وصناعات الطباعة والوسائط الرقمية.',
      ed2_t: 'تطوير الويب', ed2_s: 'تعلّم ذاتي ومشاريع عملية', ed2_d: 'HTML وCSS وJavaScript وPHP وMySQL والتصميم المتجاوب وتطبيقات واقعية.',
      ed3_t: 'التصميم الجرافيكي والهوية البصرية', ed3_s: 'عمل حر وتعلّم ذاتي', ed3_d: 'تصميم الشعارات والهويات البصرية وتصاميم السوشيال ميديا بأدوات Adobe وCanva.',
      w_title: 'أحدث الأعمال', w_all: 'الكل', w_web: 'مواقع وتطبيقات', w_design: 'تصميم',
      w_visit: 'زيارة الموقع', w_source: 'الكود والتحميل', w_github: 'الكود على GitHub', w_live: 'فتح مباشر', w_code: 'الكود', w_behance: 'على Behance',
      c_site: 'موقع', c_desktop: 'تطبيق سطح المكتب · TypeScript', c_desktop_rust: 'تطبيق سطح المكتب · Rust', c_webapp: 'تطبيق ويب', c_gd: 'تصميم جرافيك', c_ux: 'تصميم واجهات',
      p1_d: 'موقع Positiv، فريق إبداعي مدمج لشركاء القنوات: أنظمة هوية وأصول مبيعات ومواقع وحملات.',
      p2_d: 'محرّر فيديو لويندوز يعمل معك ومع الذكاء الاصطناعي: مونتاج على المخطط الزمني ورسوم متحركة وترجمة تلقائية ومساعد للتعديلات المتكررة. كل شيء يعمل على جهازك.',
      p3_d: 'مساعد كتابة لكل تطبيق على حاسوبك: اقتراح كلمات أثناء الكتابة وتصحيح فوري وترجمة دون اتصال بين الإنجليزية والفرنسية والعربية، وإصلاح لوحة المفاتيح الخاطئة.',
      p4_d: 'أسعار الذهب في الجزائر بعيارات 18 و21 و22 و24 محسوبة للسوق الموازي، مع رسوم بيانية وتبديل بين العربية والإنجليزية.',
      p5_t: 'نظام إدارة المطعم', p5_d: 'نظام متكامل لإدارة الوجبات والموردين والمخزون والمستخدمين والعمليات اليومية، مع لوحة تحكم ورسوم بيانية.',
      p6_t: 'الهوية البصرية والعلامة التجارية', p6_d: 'تصميم شعارات وعلامات وهوية بصرية كاملة.',
      p7_t: 'تصميم الواجهات وتجربة المستخدم', p7_d: 'واجهات تركّز على المستخدم وتجارب ويب تفاعلية.',
      p8_t: 'تصاميم السوشيال ميديا', p8_d: 'منشورات إبداعية ومرئيات تسويقية للمنصات الاجتماعية.',
      ct_title: 'تواصل معي', ct_name: 'الاسم', ct_email: 'البريد الإلكتروني', ct_msg: 'حدّثني عن مشروعك', ct_send: 'إرسال الرسالة',
      ct_addr: 'العنوان', ct_mail: 'البريد', ct_phone: 'الهاتف',
      n_home: 'الرئيسية', n_services: 'الخدمات', n_education: 'التعليم', n_works: 'الأعمال', n_contact: 'تواصل', f_rights: 'جميع الحقوق محفوظة.', f_model: 'المجسم ثلاثي الأبعاد:'
    }
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement, body = document.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = 'en';
  try { lang = localStorage.getItem('lang') === 'ar' ? 'ar' : 'en'; } catch (e) {}

  /* ================= language ================= */
  function applyLang(l) {
    lang = l;
    var d = T[l];
    root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
    document.title = d.title;
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (d[k] != null) el.textContent = d[k]; });
    $$('[data-i18n-ph]').forEach(function (el) { var k = el.getAttribute('data-i18n-ph'); if (d[k] != null) el.placeholder = d[k]; });
    $$('[data-i18n-aria]').forEach(function (el) { var k = el.getAttribute('data-i18n-aria'); if (d[k] != null) el.setAttribute('aria-label', d[k]); });
    $('#lang-toggle').setAttribute('aria-label', l === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    try { localStorage.setItem('lang', l); } catch (e) {}
    restartTyping();
  }

  /* ================= typing ================= */
  var typingEl = $('#typing'), typeTok = 0;
  function restartTyping() {
    var tok = ++typeTok, roles = T[lang].roles, ri = 0, ci = 0, del = false;
    if (reduce) { typingEl.textContent = roles[0]; return; }
    if (lang === 'ar') { // Arabic letters join, so swap whole words instead of typing letter by letter
      (function swap() {
        if (tok !== typeTok) return;
        typingEl.style.animation = 'none'; void typingEl.offsetWidth; typingEl.style.animation = '';
        typingEl.textContent = roles[ri]; ri = (ri + 1) % roles.length;
        setTimeout(swap, 2400);
      })();
      return;
    }
    (function step() {
      if (tok !== typeTok) return;
      var w = roles[ri], wait = 95;
      typingEl.textContent = w.slice(0, ci);
      if (!del && ci < w.length) { ci++; }
      else if (!del) { del = true; wait = 1500; }
      else if (ci > 0) { ci--; wait = 45; }
      else { del = false; ri = (ri + 1) % roles.length; wait = 300; }
      setTimeout(step, wait);
    })();
  }

  /* ================= theme ================= */
  var themeBtn = $('#theme-toggle'), themeIcon = $('i', themeBtn);
  function setTheme(dark) {
    body.classList.toggle('dark-mode', dark);
    themeIcon.className = dark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
    var m = $('meta[name="theme-color"]'); if (m) m.content = dark ? '#0a0f17' : '#1a63e6';
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
  }
  var savedDark = false; try { savedDark = localStorage.getItem('theme') === 'dark'; } catch (e) {}
  setTheme(savedDark);
  themeBtn.addEventListener('click', function () { setTheme(!body.classList.contains('dark-mode')); });
  $('#lang-toggle').addEventListener('click', function () { applyLang(lang === 'ar' ? 'en' : 'ar'); });

  /* ================= sidebar drawer ================= */
  var sidebar = $('#sidebar'), toggle = $('#mobile-menu-toggle'), scrim = $('#scrim'), closeBtn = $('#sb-close');
  var mq = matchMedia('(max-width: 1024px)');
  function setDrawer(open) {
    sidebar.classList.toggle('active', open);
    toggle.classList.toggle('active', open);
    scrim.classList.toggle('on', open);
    toggle.setAttribute('aria-expanded', String(open));
    body.style.overflow = open ? 'hidden' : '';
    if (open) closeBtn.focus({ preventScroll: true }); else if (mq.matches && document.activeElement && sidebar.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    syncInert();
  }
  function syncInert() { if (mq.matches && !sidebar.classList.contains('active')) sidebar.setAttribute('inert', ''); else sidebar.removeAttribute('inert'); }
  toggle.addEventListener('click', function () { setDrawer(!sidebar.classList.contains('active')); });
  closeBtn.addEventListener('click', function () { setDrawer(false); });
  scrim.addEventListener('click', function () { setDrawer(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sidebar.classList.contains('active')) setDrawer(false); });
  (mq.addEventListener ? mq.addEventListener('change', function () { setDrawer(false); }) : mq.addListener(function () { setDrawer(false); }));
  // swipe the drawer closed
  var sx = null;
  sidebar.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  sidebar.addEventListener('touchend', function (e) {
    if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 70 && ((root.dir === 'rtl') ? dx > 0 : dx < 0)) setDrawer(false);
  }, { passive: true });
  syncInert();

  /* ================= skill bars ================= */
  setTimeout(function () { $$('.progress-fill').forEach(function (f) { f.style.width = f.getAttribute('data-width') + '%'; }); }, 500);

  /* ================= nav ================= */
  var navLinks = $$('.right-menubar a');
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id === '#') return;
      var t = $(id); if (!t) return;
      e.preventDefault(); t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });
  var sections = $$('main section[id]');
  var onScroll = function () {
    var y = window.pageYOffset, h = document.documentElement.scrollHeight - innerHeight, cur = 'home';
    sections.forEach(function (s) { if (y >= s.offsetTop - innerHeight * 0.35) cur = s.id; });
    navLinks.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + cur); });
    var p = h > 0 ? y / h : 0, fl = $('.flight');
    $('.flight i').style.width = (p * 100) + '%'; $('.flight b').style.insetInlineStart = (p * 100) + '%';
    fl.classList.toggle('on', y > 40);
    $('.scroll-to-top').classList.toggle('visible', y > 500);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ================= reveal + tilt ================= */
  $$('.reveal').forEach(function (el, i) { el.style.setProperty('--d', ((i % 3) * 0.09) + 's'); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(function (el) { io.observe(el); });

  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('tilting');
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 5) + 'deg) rotateY(' + (x * 6) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; el.classList.remove('tilting'); });
    });
  }

  /* ================= works filter ================= */
  $('#filters').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('#filters button').forEach(function (x) { x.classList.toggle('on', x === b); });
    $$('#projects .portfolio-card').forEach(function (c) {
      var hide = b.dataset.f !== 'all' && c.dataset.c !== b.dataset.f;
      c.classList.toggle('hide', hide);
      if (!hide) { c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); }
    });
  });

  /* ================= contact form ================= */
  $('#contact-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('#name').value, em = $('#email').value, m = $('#message').value;
    location.href = 'mailto:billelbouras31@gmail.com?subject=' + encodeURIComponent('Message from ' + n) + '&body=' + encodeURIComponent('Name: ' + n + '\nEmail: ' + em + '\n\n' + m);
  });
  $('#yr').textContent = new Date().getFullYear();

  /* ================= reticle cursor ================= */
  var cur = $('.cursor');
  if (cur && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    root.classList.add('has-cursor');
    var cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() { cx += (tx - cx) * 0.28; cy += (ty - cy) * 0.28; cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; requestAnimationFrame(loop); })();
    document.addEventListener('pointerover', function (e) { if (e.target.closest('a, button, input, textarea, .filters button')) cur.classList.add('hover'); });
    document.addEventListener('pointerout', function (e) { if (e.target.closest('a, button, input, textarea')) cur.classList.remove('hover'); });
    addEventListener('pointerdown', function () { cur.classList.add('down'); });
    addEventListener('pointerup', function () { cur.classList.remove('down'); });
  }

  /* ================= hero 3D ================= */
  var stage = $('#hero-stage');
  function loadHero() {
    import('./hero3d.js').then(function (m) {
      m.initHero(stage, $('#hero-canvas')); // marks the stage .ready after the first frame, or .no-webgl
    }).catch(function () { stage.classList.add('no-webgl'); });
  }
  if ('requestIdleCallback' in window) requestIdleCallback(loadHero, { timeout: 1200 }); else setTimeout(loadHero, 200);

  applyLang(lang);
})();
