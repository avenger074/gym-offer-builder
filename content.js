/* Gym Offer Builder — bilingual content library (data only).
 * Edit wording here without touching the maths in engine.js.
 * Browser: window.Content. Node: module.exports.
 * Arabic: Western digits, Arabic punctuation (، ؛ ؟ ٪).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Content = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TIER_NAMES = {
    starter: { en: 'Kickstart', ar: 'الانطلاقة' },
    core: { en: 'Transform', ar: 'التحوّل' },
    vip: { en: 'Elite 1:1', ar: 'النخبة (تدريب خاص)' }
  };

  // Young-professional objections → how the offer answers them
  var OBJECTIONS = [
    { id: 'noTime',
      problem: { en: '"I work 9 to 6. I have no time."', ar: '«أداوم من 9 إلى 6، ما عندي وقت.»' },
      solution: { en: '45-minute sessions, 3 times a week, in early-morning and after-work slots.', ar: 'جلسات مدتها 45 دقيقة، 3 مرات أسبوعياً، في مواعيد صباحية باكرة وبعد الدوام.' } },
    { id: 'intimidated',
      problem: { en: '"Gyms are intimidating. Everyone is already fit."', ar: '«النادي محرج، الكل لياقته عالية.»' },
      solution: { en: 'Small groups of beginners at the same level, led by a coach. No ego, no showing off.', ar: 'مجموعات صغيرة من المبتدئين بنفس المستوى يقودها مدرب، بلا استعراض ولا إحراج.' } },
    { id: 'dontKnow',
      problem: { en: '"I don\'t know what to do once I\'m there."', ar: '«ما بعرف شو أعمل لما أوصل.»' },
      solution: { en: 'A 1:1 onboarding session and a written plan for every workout. You just follow it.', ar: 'جلسة تعريفية خاصة وخطة مكتوبة لكل تمرين، وما عليك إلا أن تتبعها.' } },
    { id: 'eatingOut',
      problem: { en: '"I eat out and order office food. I can\'t diet."', ar: '«أكلي من المطاعم وطلبات المكتب، ما بقدر ألتزم بحمية.»' },
      solution: { en: 'An Amman eating-out guide: what to order at popular restaurants. No calorie counting.', ar: 'دليل مطاعم عمّان: ماذا تطلب من المطاعم الشائعة، بدون حساب سعرات.' } },
    { id: 'quitBefore',
      problem: { en: '"I joined before and quit after 3 weeks."', ar: '«اشتركت قبل هيك وتركت بعد 3 أسابيع.»' },
      solution: { en: 'A weekly WhatsApp check-in with your coach and a cohort that notices when you miss a session.', ar: 'متابعة أسبوعية مع مدربك عبر واتساب، ومجموعة تلاحظ غيابك عن أي جلسة.' } },
    { id: 'lateWork',
      problem: { en: '"My hours change. Some days I finish late."', ar: '«دوامي متغيّر، أحياناً بطلع متأخر.»' },
      solution: { en: 'Flexible booking, make-up sessions, and a 25-minute express workout for busy days.', ar: 'حجز مرن، وجلسات تعويضية، وتمرين سريع مدته 25 دقيقة للأيام المزدحمة.' } },
    { id: 'traffic',
      problem: { en: '"The traffic to the gym kills it."', ar: '«أزمة السير للنادي بتقتلني.»' },
      solution: { en: 'Slots timed to avoid rush hour, and express sessions that fit the gap after work.', ar: 'مواعيد بعيدة عن أوقات الذروة، وجلسات سريعة تناسب الفترة بعد الدوام.' } },
    { id: 'deskPain',
      problem: { en: '"My back and neck hurt from sitting all day."', ar: '«ظهري ورقبتي بوجعوني من القعدة طول اليوم.»' },
      solution: { en: 'A mobility block in every session plus a 10-minute desk routine.', ar: 'فقرة لتحسين المرونة في كل جلسة، وروتين مكتبي مدته 10 دقائق.' } },
    { id: 'noResults',
      problem: { en: '"I trained before and saw nothing."', ar: '«تمرنت قبل وما شفت نتيجة.»' },
      solution: { en: 'An InBody scan every 2 weeks so you see fat and muscle change in numbers.', ar: 'فحص InBody كل أسبوعين لترى تغيّر الدهون والعضلات بالأرقام.' } },
    { id: 'womenOnly',
      problem: { en: '"I\'m only comfortable training with women."', ar: '«بكون مرتاحة أكثر لما أتمرن مع سيدات فقط.»' },
      solution: { en: 'Women-only sessions with a female coach at fixed times.', ar: 'جلسات للسيدات فقط مع مدرّبة، في مواعيد ثابتة.' } },
    { id: 'price',
      problem: { en: '"It\'s expensive and I\'m not sure it will work."', ar: '«غالي، ومش متأكد إنه رح يزبط.»' },
      solution: { en: 'Pay in instalments with CliQ, backed by a results guarantee.', ar: 'ادفع على أقساط عبر CliQ، مع ضمان للنتائج.' } }
  ];

  // Core deliverables: the "stack". value = stated value in JOD
  var DELIVERABLES = [
    { id: 'smallGroup', value: 120, vehicle: 'group',
      name: { en: '3 coached small-group sessions a week (max 8 people)', ar: '3 جلسات أسبوعياً ضمن مجموعة صغيرة مع مدرب (8 أشخاص كحد أقصى)' } },
    { id: 'whatsapp', value: 60, vehicle: 'whatsapp',
      name: { en: 'Weekly WhatsApp check-in with your coach', ar: 'متابعة أسبوعية مع مدربك عبر واتساب' } },
    { id: 'plan', value: 40, vehicle: 'oneToOne',
      name: { en: 'A training plan built around your work schedule', ar: 'خطة تدريب مصممة على مواعيد دوامك' } },
    { id: 'nutrition', value: 35, vehicle: 'guide',
      name: { en: 'Simple nutrition plan, no calorie counting', ar: 'خطة غذائية بسيطة بدون حساب سعرات' } },
    { id: 'progress', value: 30, vehicle: 'oneToOne',
      name: { en: 'InBody progress scan every 2 weeks', ar: 'فحص InBody لمتابعة التقدّم كل أسبوعين' } },
    { id: 'assessment', value: 25, vehicle: 'oneToOne',
      name: { en: '1:1 onboarding assessment and InBody scan', ar: 'جلسة تقييم تعريفية خاصة مع فحص InBody' } },
    { id: 'express', value: 25, vehicle: 'group',
      name: { en: '25-minute express sessions for busy days', ar: 'جلسات سريعة مدتها 25 دقيقة للأيام المزدحمة' } },
    { id: 'app', value: 20, vehicle: 'app',
      name: { en: 'Workout app that logs every session', ar: 'تطبيق تمارين يسجّل كل جلسة' } }
  ];

  var BONUSES = [
    { id: 'mealOutGuide', value: 20,
      name: { en: 'Amman eating-out guide: what to order at popular restaurants', ar: 'دليل المطاعم في عمّان: ماذا تطلب من المطاعم الشائعة' } },
    { id: 'buddyPass', value: 20,
      name: { en: 'Bring-a-colleague pass: 2 free sessions for a friend', ar: 'دعوة زميل: جلستان مجانيتان لصديقك' } },
    { id: 'ramadanPlan', value: 25,
      name: { en: 'Ramadan training and eating plan', ar: 'خطة التمرين والتغذية في رمضان' } },
    { id: 'officeMobility', value: 15,
      name: { en: '10-minute desk routine for back and neck', ar: 'روتين مكتبي لمدة 10 دقائق للظهر والرقبة' } },
    { id: 'inbodyExtra', value: 15,
      name: { en: 'Extra InBody scan at the end of month 3', ar: 'فحص InBody إضافي في نهاية الشهر الثالث' } },
    { id: 'grocery', value: 10,
      name: { en: 'Weekly grocery list for local supermarkets', ar: 'قائمة تسوّق أسبوعية من السوبرماركت المحلي' } }
  ];

  // Every guarantee maps to exactly one costed remedy (see PLAN.md economics model)
  var GUARANTEES = [
    { id: 'conditionalFreeMonth', remedy: 'freeMonth',
      name: { en: 'Conditional: results or a free month', ar: 'مشروط: النتيجة أو شهر مجاني' },
      text: { en: 'Attend at least 90% of your sessions and send your weekly check-in. If your InBody scan shows no progress by the end of the programme, we coach you for another month free.',
              ar: 'احضر 90٪ على الأقل من جلساتك وأرسل متابعتك الأسبوعية. إذا لم يُظهر فحص InBody أي تقدّم في نهاية البرنامج، ندرّبك شهراً إضافياً مجاناً.' } },
    { id: 'conditionalRefund', remedy: 'refund',
      name: { en: 'Conditional: results or your money back', ar: 'مشروط: النتيجة أو استرداد المبلغ' },
      text: { en: 'Attend at least 90% of your sessions and send your weekly check-in. If your InBody scan shows no progress by the end of the programme, we refund the programme in full.',
              ar: 'احضر 90٪ على الأقل من جلساتك وأرسل متابعتك الأسبوعية. إذا لم يُظهر فحص InBody أي تقدّم في نهاية البرنامج، نعيد لك كامل قيمة البرنامج.' } },
    { id: 'unconditional', remedy: 'refund',
      name: { en: 'Unconditional: 14-day money back', ar: 'غير مشروط: استرداد خلال 14 يوماً' },
      text: { en: 'Try the first 14 days. If it is not for you, tell us and get 100% of your money back. No questions asked.',
              ar: 'جرّب أول 14 يوماً. إذا لم يناسبك البرنامج، أخبرنا واسترد كامل المبلغ دون أي أسئلة.' } },
    { id: 'antiGuarantee', remedy: 'none',
      name: { en: 'Anti-guarantee: commitment only', ar: 'بلا ضمان: للملتزمين فقط' },
      text: { en: 'No refunds. We only take people ready to commit for the full programme, and that is why our members finish it.',
              ar: 'لا يوجد استرداد. نقبل فقط من هو مستعد للالتزام بالبرنامج كاملاً، ولهذا يُكمله أعضاؤنا.' } }
  ];

  var SCARCITY = [
    { id: 'spots', en: 'Only {spots} spots per cohort, so every member is actually coached.',
      ar: '{spots} مقعداً فقط في كل دفعة، حتى يحصل كل عضو على متابعة حقيقية.' },
    { id: 'start', en: 'Next cohort starts {date}. Registration closes when it is full.',
      ar: 'تبدأ الدفعة القادمة في {date}، ويُغلق التسجيل عند اكتمال العدد.' },
    { id: 'deadline', en: 'Register by {deadline} to get every bonus free.',
      ar: 'سجّل قبل {deadline} لتحصل على جميع الهدايا مجاناً.' }
  ];

  // ---------- campaign libraries (advertising-fundamentals skill) ----------
  // Ids match engine.js (AD_STAGES, AD_FORMATS, AD_PLATFORMS, FIRST_STEPS).
  var AD_STAGES = {
    cold: { en: 'Cold: show the pain or desire ("that\'s me")', ar: 'بارد: أظهر الألم أو الرغبة («هذا أنا»)' },
    warm: { en: 'Warm: show proof (a real member)', ar: 'دافئ: أظهر الدليل (عضو حقيقي)' },
    hot: { en: 'Hot: a reason to act now', ar: 'ساخن: سبب للتحرك الآن' }
  };
  var AD_FORMATS = {
    talkingHead: { en: 'Talking head / UGC', ar: 'شخص يتحدث للكاميرا' },
    demo: { en: 'Problem-solution demo', ar: 'عرض المشكلة والحل' },
    beforeAfter: { en: 'Before / after', ar: 'قبل وبعد' },
    testimonial: { en: 'Testimonial (filmed member)', ar: 'شهادة عضو (مصوّرة)' },
    threeReasons: { en: '"3 reasons" list', ar: 'قائمة «3 أسباب»' },
    founderStory: { en: 'Founder / coach story', ar: 'قصة المؤسس أو المدرب' },
    boldStatic: { en: 'Bold-headline static', ar: 'صورة بعنوان عريض' }
  };
  var AD_PLATFORMS = {
    meta: { name: { en: 'Meta (Facebook + Instagram)', ar: 'ميتا (فيسبوك وإنستغرام)' },
      why: { en: 'Where Amman\'s desk workers scroll; creative-led ads stir demand that doesn\'t exist yet.', ar: 'حيث يتصفح موظفو عمّان؛ الإعلان المرئي يحرّك طلباً غير موجود بعد.' } },
    googleSearch: { name: { en: 'Google Search', ar: 'بحث Google' },
      why: { en: 'Catches people already searching for a gym in your area.', ar: 'يلتقط من يبحث فعلاً عن نادٍ في منطقتك.' } },
    tiktok: { name: { en: 'TikTok', ar: 'تيك توك' },
      why: { en: 'Native, entertaining short video; strong with under-30s.', ar: 'فيديو قصير عفوي ومسلٍّ؛ قوي مع من هم دون الثلاثين.' } },
    snapchat: { name: { en: 'Snapchat', ar: 'سناب شات' },
      why: { en: 'Young audience; strongest in KSA/UAE, so treat Jordan as a test.', ar: 'جمهور شاب؛ أقوى في السعودية والإمارات، فاعتبره تجربة في الأردن.' } },
    youtube: { name: { en: 'YouTube', ar: 'يوتيوب' },
      why: { en: 'Longer demos and coach explainers for warm audiences.', ar: 'عروض أطول وشرح من المدرب للجمهور الدافئ.' } }
  };
  var FIRST_STEPS = {
    freeInbody: { en: 'Free InBody check + 20-minute coach session', ar: 'فحص InBody مجاني + جلسة 20 دقيقة مع المدرب' },
    freeClass: { en: 'Free first class', ar: 'أول حصة مجاناً' },
    pass3day: { en: '3-day pass', ar: 'تصريح دخول لـ 3 أيام' },
    paidAssessment: { en: 'Paid assessment (InBody + plan), credited to the programme if they join',
      ar: 'تقييم مدفوع (InBody + خطة) يُخصم من سعر البرنامج عند الاشتراك' }
  };

  // Starter hooks: Jordanian Arabic, tagged by objection id ('hot' / 'general' for the rest).
  // "Load starter hooks" fills only empty slots and prefers tags matching the selected objections.
  var HOOK_BANK = [
    { tag: 'noTime', text: 'دوامك من 8 لـ 5 وما ضل وقت للجيم؟ 45 دقيقة بس، 3 مرات بالأسبوع.' },
    { tag: 'noTime', text: 'بتطلع من الشغل هلكان؟ هالبرنامج معمول لإلك بالزبط.' },
    { tag: 'noTime', text: 'ما عندك وقت؟ ولا حدا عنده. عشان هيك الحصة 45 دقيقة وبس.' },
    { tag: 'intimidated', text: 'أول مرة بتفوت جيم؟ ولا يهمك، أول جلسة إلك لحالك مع المدرب.' },
    { tag: 'intimidated', text: 'خايف تفوت الجيم وما تعرف شو تعمل؟ منمشي معك خطوة خطوة.' },
    { tag: 'intimidated', text: 'مش لازم تكون رياضي عشان تبلّش. لازم تبلّش عشان تصير رياضي.' },
    { tag: 'dontKnow', text: 'بتفوت الجيم وبتضلك تلف بين الأجهزة؟ هون في خطة مكتوبة إلك إنت.' },
    { tag: 'dontKnow', text: 'زهقت من فيديوهات التمارين عاليوتيوب؟ خلّي مدرب يكتبلك خطتك.' },
    { tag: 'eatingOut', text: 'خلّي شاورما الجمعة. وإحنا منعلمك شو تطلب من باقي المطاعم.' },
    { tag: 'eatingOut', text: 'غداك كل يوم من برّا عشان الشغل؟ منعطيك دليل شو تطلب من مطاعم عمّان.' },
    { tag: 'eatingOut', text: 'مش رح نحرمك من المنسف. رح نعلمك كيف توازن.' },
    { tag: 'quitBefore', text: 'اشتركت قبل وبطّلت بعد 3 أسابيع؟ المشكلة مش فيك، ما حدا كان يتابعك.' },
    { tag: 'quitBefore', text: 'كل سنة بتحكي السنة الجاي رح أبلّش؟ يلا هالمرة مع مجموعة بتستناك.' },
    { tag: 'lateWork', text: 'دوامك بيخلص متأخر؟ في حصص بعد الدوام وعلى آخر الليل.' },
    { tag: 'traffic', text: 'أزمة السير بتاكل يومك؟ الحصة 45 دقيقة وقريبة من شغلك.' },
    { tag: 'deskPain', text: 'قعدة المكتب بتتعب الظهر. صحّح قعدتك وإنت بتتمرن.' },
    { tag: 'deskPain', text: 'اللابتوب بيشدّ الرقبة طول اليوم. في تمارين منشتغل عليها من أول أسبوع.' },
    { tag: 'noResults', text: 'بتتمرن وما في نتيجة؟ منقيسك على InBody كل أسبوعين عشان تشوف الفرق بعينك.' },
    { tag: 'noResults', text: 'الميزان مش كل إشي. خلّي InBody يحكيلك الحقيقة.' },
    { tag: 'womenOnly', text: 'بدك تتمرني براحتك؟ في حصص للسيدات بس ومع مدرّبات.' },
    { tag: 'womenOnly', text: 'مدرّبة إلك وحصص للبنات بس. تمرّني وإنتِ مرتاحة.' },
    { tag: 'price', text: 'دافع اشتراك شهري وما بتروح؟ هاد أغلى اشتراك بتدفعه.' },
    { tag: 'price', text: 'مش خصم. برنامج 8 أسابيع مع مدرب بيعرفك بالاسم.' },
    { tag: 'hot', text: 'إذا التزمت بالحصص وما شفت تقدّم، الشهر الجاي علينا.' },
    { tag: 'hot', text: 'المقاعد محدودة بكل دفعة، عشان المدرب يعرف كل واحد بالاسم.' },
    { tag: 'hot', text: 'الدفعة الجاي قرّبت تبلّش. سجّل قبل ما تتسكّر.' },
    { tag: 'general', text: 'مش رياضي؟ ممتاز. هالبرنامج إلك.' },
    { tag: 'general', text: 'تعال مع زملائك من الشغل ووفّروا كلكم.' },
    { tag: 'general', text: '8 أسابيع بتفرق. بس لازم تبلّش.' },
    { tag: 'general', text: 'من المكتب للياقة، بدون ما تقلب حياتك.' }
  ];

  // Scaling rules from the skill; {placeholders} are filled from campaignTargets().
  var SCALING = [
    { en: 'Test: run the 3 test hooks, each with every body, at equal budget for 5–7 days.',
      ar: 'الاختبار: شغّل الخطافات الثلاثة المختارة، كل واحد مع كل نص، بميزانية متساوية لمدة 5–7 أيام.' },
    { en: 'Kill: stop any ad that spends {kill} without a lead.',
      ar: 'الإيقاف: أوقف أي إعلان يصرف {kill} دون أي عميل محتمل.' },
    { en: 'Keep: an ad bringing leads under {maxCpl} stays on; raise its budget about 20% every 3 days while it stays under.',
      ar: 'الإبقاء: الإعلان الذي يجلب عملاء بأقل من {maxCpl} يستمر؛ زِد ميزانيته نحو 20٪ كل 3 أيام ما دام تحت الحد.' },
    { en: 'Multiply: turn each winner into 5–10 variations using unused hooks from the bank of 20.',
      ar: 'المضاعفة: حوّل كل إعلان رابح إلى 5–10 نسخ باستخدام خطافات غير مستعملة من الـ 20.' },
    { en: 'Refresh: when frequency passes {freq} or the hook rate falls under {hookRate}, swap the hook first, then the body.',
      ar: 'التجديد: عندما يتجاوز التكرار {freq} أو ينخفض معدل الجذب تحت {hookRate}، غيّر الخطاف أولاً ثم النص.' }
  ];
  var POSITIONING_TPL = { en: 'The {category} for {who} who {need}', ar: '{category} المخصّص لـ{who} الذين {need}' };

  var NAMING = {
    magnet: [
      { id: 'none', en: '', ar: '' },
      { id: 'newYear', en: 'New Year', ar: 'بمناسبة العام الجديد' },
      { id: 'ramadan', en: 'Ramadan', ar: 'في رمضان' },
      { id: 'summer', en: 'Summer-Ready', ar: 'استعداداً للصيف' },
      { id: 'launch', en: 'Launch', ar: 'بمناسبة الافتتاح' }
    ],
    avatar: [
      { id: 'deskPros', en: 'Desk-to-Fit', ar: 'للموظفين' },
      { id: 'beginners', en: 'First-Timer', ar: 'للمبتدئين' },
      { id: 'womenPros', en: 'Women Professionals', ar: 'للموظفات' }
    ],
    goal: {
      fatLoss: { en: 'Fat-Loss', ar: 'لخسارة الدهون' },
      physique: { en: 'Lean Physique', ar: 'لبناء جسم رياضي' }
    },
    container: [
      { id: 'challenge', en: 'Challenge', ar: 'تحدي' },
      { id: 'programme', en: 'Programme', ar: 'برنامج' },
      { id: 'bootcamp', en: 'Bootcamp', ar: 'معسكر' }
    ]
  };

  var DREAM = {
    fatLoss: {
      en: 'In {weeks}, lose a realistic 3 to 6 kg of fat, drop a clothing size and get your energy back at work, training 3 times a week around your office hours.',
      ar: 'خلال {weeks}، اخسر من 3 إلى 6 كيلوغرامات من الدهون بشكل واقعي، وانزل مقاساً في ملابسك، واستعد نشاطك في العمل، بثلاثة تمارين أسبوعياً تناسب ساعات دوامك.' },
    physique: {
      en: 'In {weeks}, build visible muscle tone, stand straighter and look better in your work clothes, training 3 times a week around your office hours.',
      ar: 'خلال {weeks}، ابنِ عضلات واضحة، وحسّن وقفتك، واظهر بشكل أفضل في ملابس العمل، بثلاثة تمارين أسبوعياً تناسب ساعات دوامك.' }
  };

  var LEVER_ADVICE = {
    dream: { en: 'Make the dream outcome more vivid: local member stories, and the status it brings (confidence at work, wedding season).',
             ar: 'اجعل النتيجة المرجوّة أوضح: قصص أعضاء محليين، والمكانة التي تمنحها (ثقة في العمل، موسم الأعراس).' },
    likelihood: { en: 'Raise perceived likelihood: proof from members like them, the guarantee, and InBody numbers.',
                  ar: 'ارفع ثقة العميل بالنتيجة: إثباتات من أعضاء يشبهونه، والضمان، وأرقام InBody.' },
    timeDelay: { en: 'Shorten the time to a first win: a visible result in week 1 (posture, energy, the first scan).',
                 ar: 'قصّر الوقت حتى أول نتيجة: إنجاز ملموس في الأسبوع الأول (الوقفة، النشاط، أول فحص).' },
    effort: { en: 'Cut the effort: fewer, shorter sessions near the office, and ready-made meal choices.',
              ar: 'قلّل الجهد المطلوب: جلسات أقل وأقصر قرب المكتب، وخيارات وجبات جاهزة.' }
  };

  var LOGISTICS = {
    cliq: { en: 'Pay with CliQ', ar: 'الدفع عبر CliQ' },
    installments: { en: 'Split into {n} monthly payments', ar: 'تقسيط المبلغ على {n} دفعات شهرية' },
    sessions: {
      mixed: { en: 'Mixed sessions', ar: 'جلسات مختلطة' },
      womenOnly: { en: 'Women-only sessions', ar: 'جلسات للسيدات فقط' },
      both: { en: 'Women-only and mixed sessions', ar: 'جلسات للسيدات فقط وجلسات مختلطة' }
    },
    slots: {
      early: { en: 'Early morning 06:00–07:00', ar: 'صباحاً باكراً 06:00–07:00' },
      lunch: { en: 'Lunch express 13:00–13:45', ar: 'جلسة الغداء السريعة 13:00–13:45' },
      afterWork: { en: 'After work 18:00–20:00', ar: 'بعد الدوام 18:00–20:00' },
      late: { en: 'Late evening 21:00–23:00', ar: 'مساءً متأخراً 21:00–23:00' }
    },
    ramadan: { en: 'Ramadan schedule: after Taraweeh 21:30–23:00, plus a light pre-iftar session 16:30–17:15',
               ar: 'جدول رمضان: بعد التراويح 21:30–23:00، وجلسة خفيفة قبل الإفطار 16:30–17:15' },
    corporate: { en: 'Corporate pack: groups of {n}+ colleagues save {pct} each',
                 ar: 'باقة الشركات: مجموعات من {n} زملاء أو أكثر، ويوفّر كل منهم {pct}' }
  };

  var DISCLAIMER = {
    en: 'Results vary. The ranges shown are typical for members who attend at least 90% of sessions and follow the nutrition guide; they are not a promise for any individual. Check with a doctor before starting if you have a medical condition.',
    ar: 'النتائج تختلف من شخص لآخر. الأرقام المذكورة نموذجية للأعضاء الذين يحضرون 90٪ على الأقل من الجلسات ويتبعون الدليل الغذائي، وليست وعداً لأي شخص بعينه. استشر طبيبك قبل البدء إذا كانت لديك حالة صحية.'
  };

  // UI strings
  var UI = {
    en: {
      appTitle: 'Gym Offer Builder', appSub: 'Grand Slam Offers for young professionals',
      langToggle: 'العربية', profile: 'Client', newProfile: 'New', loadExample: 'Load example',
      exportJson: 'Export JSON', importJson: 'Import JSON', print: 'Print / Save PDF', deleteProfile: 'Delete',
      step_gym: '1. Gym', step_econ: '2. Economics', step_avatar: '3. Research', step_offer: '4. Offer', step_campaign: '5. Campaign', step_output: '6. Output',
      next: 'Next', back: 'Back',
      gymName: 'Gym name', area: 'Area', monthlyPrice: 'Current monthly membership (JOD)', capacityUse: 'Capacity in use (%)',
      logistics: 'Local options', cliq: 'Accept CliQ', installments: 'Instalments', noInstallments: 'None',
      sessions: 'Session type', slots: 'Time slots', ramadan: 'Include Ramadan schedule',
      corporate: 'Corporate pack', minGroup: 'Minimum group size', corpDiscount: 'Discount per member (%)',
      gymEcon: 'Gym costs and assumptions',
      f_C: 'Variable cost per member per month (JOD)', f_H: 'Coach cost per 1:1 session (JOD)',
      f_f: 'Payment fee (%)', f_g: 'Expected guarantee claim rate (%)', f_S_free: '1:1 sessions in a free month',
      f_Gw: 'Coached group sessions per week', f_Hg: 'Coach cost per group session (JOD)', f_groupSize: 'Members per group',
      f_r: 'Members who continue after the programme (%)', f_churn: 'Monthly churn of continuing members (%)',
      f_minMarginPct: 'Minimum package margin (%)', f_targetRatio: 'Target LTV:CAC',
      tiers: 'Price tiers', tier: 'Tier', hero: 'Hero', f_P: 'Programme price (JOD)', f_W: 'Weeks', f_S: '1:1 sessions',
      f_M: 'Continuity / month (JOD)',
      packageMargin: 'Package margin', marginPct: 'Margin %', continuityValue: 'Continuity value', ltv: 'LTV',
      allowableCac: 'Allowable CAC', flags: 'Flags',
      flag_belowMinMargin: 'Below minimum margin', flag_paybackOnPackage: 'Programme alone pays back CAC',
      flag_retentionCapped: 'Retention capped at 24 months', flag_negativeLtv: 'Negative LTV',
      remedyNote: 'Guarantee remedy used in the maths:',
      goal: 'Main goal', goal_fatLoss: 'Lose weight (fat loss)', goal_physique: 'Build a better physique',
      objections: 'Objections the offer must answer', objectionsHint: 'Select at least 8.',
      valueEq: 'Value equation (rate 1–10)', v_dream: 'Dream outcome (how much they want it)', v_likelihood: 'Perceived likelihood of success',
      v_timeDelay: 'Time until results (10 = very slow)', v_effort: 'Effort and sacrifice (10 = very hard)',
      deliverables: 'Deliverables (the stack)', bonuses: 'Bonuses', bonusesHint: 'Select at least 2.',
      guarantee: 'Guarantee', riskTolerance: "Owner's appetite for risk", risk_low: 'Low', risk_medium: 'Medium', risk_high: 'High',
      recommended: 'Recommended', scarcity: 'Scarcity and urgency', spots: 'Spots per cohort', cohortStart: 'Cohort start date',
      bonusDeadline: 'Bonus deadline', naming: 'Offer name (MAGIC)', n_magnet: 'Magnet (reason now)', n_avatar: 'Avatar',
      n_container: 'Container',
      out_dream: 'Dream outcome', out_value: 'Value score', out_problems: 'Problems we solve', out_stack: 'What you get',
      out_total: 'Total value', out_priceFrom: 'Programme from', out_tiers: 'Choose your tier', out_guarantee: 'Our guarantee',
      out_scarcity: 'Why now', out_logistics: 'Built for your schedule',
      out_econ: 'Unit economics (for the gym owner)', bonusTag: 'Bonus', weakest: 'Weakest lever',
      out_weeks: 'Weeks', out_sessions: '1:1', out_continuity: 'Then / month',
      warnObjections: 'Select at least 8 objections.', warnBonuses: 'Select at least 2 bonuses.', warnCampaign: 'The campaign brief is incomplete: fix the fields marked in step 5.',
      warnInvalid: 'Fix the highlighted fields.',
      importError: 'This file is not a valid Gym Offer Builder export.', confirmDelete: 'Delete this client profile?',
      untitled: 'Untitled gym', currency: 'JOD',
      err_required: 'Required', err_not_a_number: 'Must be a number', err_not_finite: 'Must be a finite number',
      err_must_be_positive: 'Must be greater than 0', err_out_of_range: 'Out of range', err_too_large: 'Too large',
      err_invalid_remedy: 'Pick a guarantee', err_not_integer: 'Must be a whole number from 1 to 10',
      err_spots: 'Whole number from 1 to 100',
      formula: 'Score = (dream × likelihood) ÷ (time × effort)',
      customerWords: 'Customer words (their exact phrases, one per line)', customerWordsHint: 'From reviews, comments and sales chats. Up to 8 lines.',
      competitorAds: 'Competitor ads (Meta Ad Library)', adsDate: 'Date checked', adsNotes: 'What competitors say, and what nobody says',
      thinking: 'Thinking first', desire: 'Desire (the want we channel)', usp: 'USP (one reason competitors don\'t give)',
      bigIdea: 'Big idea (one line)', positioning: 'Positioning', posCategory: 'Category', posWho: 'For who', posNeed: 'Who need…',
      inEnglish: 'English', inArabic: 'Arabic',
      strategy: 'Strategy', firstStep: 'Easy first step', radiusKm: 'Radius (km)', ageMin: 'Age from', ageMax: 'Age to',
      splitTitle: 'Budget split (%)', split_cold: 'Cold', split_warm: 'Warm', split_hot: 'Hot',
      platforms: 'Platforms (1–3)', leadToMember: 'Leads who join (%)',
      copy: 'Ad copy (Arabic only, Jordanian)', hooks: 'Hooks (20)', hooksHint: 'Tick exactly 3 to test first. The rest are the bank for the next round.',
      loadHooks: 'Load starter hooks', test: 'Test', bodies: 'Bodies (3–5, cover cold, warm and hot)', addBody: 'Add body', removeBody: 'Remove',
      stage: 'Stage', format: 'Format', cta: 'Call to action (1)',
      measurement: 'Measurement', targetCpa: 'Target cost per member (= allowable CAC)', maxCpl: 'Max cost per lead',
      cohortBudget: 'Max ad budget for one cohort', byStage: 'By stage', killSpend: 'Stop an ad after spending, with no lead',
      hookRate: 'Hook rate (3-second views ÷ impressions)', frequency: 'Refresh when frequency passes', scaling: 'Scaling plan',
      briefTitle: 'Campaign brief (consultant)', b_research: '1. Research', b_desire: '2. Desire', b_usp: '3. USP', b_bigIdea: '4. Big idea',
      b_positioning: '5. Positioning', b_strategy: '6. Strategy', b_creative: '7–8. Creative and copy', b_platforms: '9. Platforms',
      b_measurement: '10. Measurement', b_scaling: '11. Scaling', testHooks: 'Test first', otherHooks: 'Hook bank',
      audience: 'Audience', ages: 'ages', within: 'within', km: 'km', estimateNote: 'Targets use estimates until the owner confirms costs.',
      err_hooks_count: 'Write all 20 hooks', err_test_count: 'Tick exactly 3 hooks to test', err_duplicate: 'Duplicate hook',
      err_latin: 'Arabic only (InBody, CliQ and the gym name are allowed)', err_bodies_count: 'Use 3–5 bodies',
      err_stages_missing: 'Cover cold, warm and hot', err_invalid_stage: 'Pick a stage', err_invalid_format: 'Pick a format',
      err_invalid_first_step: 'Pick a first step', err_age_order: 'Must be above the starting age', err_split_sum: 'Must add up to 100',
      err_invalid_platforms: 'Pick 1–3 platforms', err_hero_invalid: 'Fix the hero tier first', err_cac_not_positive: 'Hero CAC must be above 0'
    },
    ar: {
      appTitle: 'منشئ عروض النوادي', appSub: 'عروض لا تُرفض للموظفين الشباب',
      langToggle: 'English', profile: 'العميل', newProfile: 'جديد', loadExample: 'تحميل المثال',
      exportJson: 'تصدير JSON', importJson: 'استيراد JSON', print: 'طباعة / حفظ PDF', deleteProfile: 'حذف',
      step_gym: '1. النادي', step_econ: '2. الأرقام', step_avatar: '3. البحث', step_offer: '4. العرض', step_campaign: '5. الحملة', step_output: '6. النتيجة',
      next: 'التالي', back: 'السابق',
      gymName: 'اسم النادي', area: 'المنطقة', monthlyPrice: 'الاشتراك الشهري الحالي (د.أ)', capacityUse: 'نسبة الإشغال (٪)',
      logistics: 'خيارات محلية', cliq: 'قبول الدفع عبر CliQ', installments: 'التقسيط', noInstallments: 'بدون',
      sessions: 'نوع الجلسات', slots: 'المواعيد', ramadan: 'إضافة جدول رمضان',
      corporate: 'باقة الشركات', minGroup: 'أقل عدد للمجموعة', corpDiscount: 'الخصم لكل عضو (٪)',
      gymEcon: 'تكاليف النادي والافتراضات',
      f_C: 'التكلفة المتغيرة لكل عضو شهرياً (د.أ)', f_H: 'تكلفة المدرب لكل جلسة خاصة (د.أ)',
      f_f: 'رسوم الدفع (٪)', f_g: 'نسبة المطالبة المتوقعة بالضمان (٪)', f_S_free: 'الجلسات الخاصة في الشهر المجاني',
      f_Gw: 'الحصص الجماعية مع مدرب أسبوعياً', f_Hg: 'تكلفة المدرب لكل حصة جماعية (د.أ)', f_groupSize: 'عدد الأعضاء في المجموعة',
      f_r: 'نسبة من يستمر بعد البرنامج (٪)', f_churn: 'نسبة الإلغاء الشهرية للمستمرين (٪)',
      f_minMarginPct: 'أدنى هامش للبرنامج (٪)', f_targetRatio: 'نسبة LTV:CAC المستهدفة',
      tiers: 'فئات الأسعار', tier: 'الفئة', hero: 'الأساسية', f_P: 'سعر البرنامج (د.أ)', f_W: 'الأسابيع', f_S: 'جلسات خاصة',
      f_M: 'الاشتراك بعدها / شهرياً (د.أ)',
      packageMargin: 'هامش البرنامج', marginPct: 'نسبة الهامش', continuityValue: 'قيمة الاستمرار', ltv: 'القيمة الدائمة LTV',
      allowableCac: 'أقصى تكلفة اكتساب CAC', flags: 'تنبيهات',
      flag_belowMinMargin: 'أقل من الهامش الأدنى', flag_paybackOnPackage: 'البرنامج وحده يغطي تكلفة الاكتساب',
      flag_retentionCapped: 'الاستمرار محدود بـ 24 شهراً', flag_negativeLtv: 'قيمة دائمة سالبة',
      remedyNote: 'نوع تعويض الضمان المستخدم في الحساب:',
      goal: 'الهدف الرئيسي', goal_fatLoss: 'إنقاص الوزن (خسارة الدهون)', goal_physique: 'بناء جسم أفضل',
      objections: 'الاعتراضات التي يجب أن يجيب عنها العرض', objectionsHint: 'اختر 8 على الأقل.',
      valueEq: 'معادلة القيمة (من 1 إلى 10)', v_dream: 'النتيجة المرجوّة (مدى رغبته بها)', v_likelihood: 'ثقته بتحقيق النتيجة',
      v_timeDelay: 'الوقت حتى النتيجة (10 = بطيء جداً)', v_effort: 'الجهد والتضحية (10 = صعب جداً)',
      deliverables: 'محتوى العرض', bonuses: 'الهدايا', bonusesHint: 'اختر هديتين على الأقل.',
      guarantee: 'الضمان', riskTolerance: 'تقبّل صاحب النادي للمخاطرة', risk_low: 'منخفض', risk_medium: 'متوسط', risk_high: 'مرتفع',
      recommended: 'المقترح', scarcity: 'الندرة والاستعجال', spots: 'المقاعد في كل دفعة', cohortStart: 'تاريخ بدء الدفعة',
      bonusDeadline: 'آخر موعد للهدايا', naming: 'اسم العرض (MAGIC)', n_magnet: 'المناسبة (سبب التوقيت)', n_avatar: 'الفئة المستهدفة',
      n_container: 'الإطار',
      out_dream: 'النتيجة المرجوّة', out_value: 'مؤشر القيمة', out_problems: 'المشاكل التي نحلّها', out_stack: 'ماذا ستحصل',
      out_total: 'القيمة الإجمالية', out_priceFrom: 'البرنامج يبدأ من', out_tiers: 'اختر فئتك', out_guarantee: 'ضماننا',
      out_scarcity: 'لماذا الآن', out_logistics: 'مصمم على مواعيدك',
      out_econ: 'اقتصاديات الوحدة (لصاحب النادي)', bonusTag: 'هدية', weakest: 'أضعف عنصر',
      out_weeks: 'الأسابيع', out_sessions: 'خاص', out_continuity: 'بعدها / شهرياً',
      warnObjections: 'اختر 8 اعتراضات على الأقل.', warnBonuses: 'اختر هديتين على الأقل.', warnCampaign: 'ملخص الحملة غير مكتمل: صحّح الحقول المحددة في الخطوة 5.',
      warnInvalid: 'صحّح الحقول المحددة.',
      importError: 'هذا الملف ليس ملف تصدير صالحاً من منشئ العروض.', confirmDelete: 'هل تريد حذف ملف هذا العميل؟',
      untitled: 'نادٍ بدون اسم', currency: 'د.أ',
      err_required: 'حقل مطلوب', err_not_a_number: 'يجب أن يكون رقماً', err_not_finite: 'يجب أن يكون رقماً محدوداً',
      err_must_be_positive: 'يجب أن يكون أكبر من صفر', err_out_of_range: 'خارج النطاق المسموح', err_too_large: 'القيمة كبيرة جداً',
      err_invalid_remedy: 'اختر ضماناً', err_not_integer: 'يجب أن يكون رقماً صحيحاً من 1 إلى 10',
      err_spots: 'رقم صحيح من 1 إلى 100',
      formula: 'المؤشر = (النتيجة × الثقة) ÷ (الوقت × الجهد)',
      customerWords: 'كلمات العميل (عباراته كما هي، سطر لكل عبارة)', customerWordsHint: 'من المراجعات والتعليقات ومحادثات البيع. حتى 8 أسطر.',
      competitorAds: 'إعلانات المنافسين (مكتبة إعلانات ميتا)', adsDate: 'تاريخ الفحص', adsNotes: 'ماذا يقول المنافسون، وما الذي لا يقوله أحد',
      thinking: 'التفكير أولاً', desire: 'الرغبة (التي نوجّهها)', usp: 'الميزة الفريدة (سبب لا يقدّمه المنافسون)',
      bigIdea: 'الفكرة الكبيرة (سطر واحد)', positioning: 'التموضع', posCategory: 'الفئة', posWho: 'لمن', posNeed: 'الذين…',
      inEnglish: 'بالإنجليزية', inArabic: 'بالعربية',
      strategy: 'الاستراتيجية', firstStep: 'خطوة أولى سهلة', radiusKm: 'النطاق (كم)', ageMin: 'العمر من', ageMax: 'العمر إلى',
      splitTitle: 'توزيع الميزانية (٪)', split_cold: 'بارد', split_warm: 'دافئ', split_hot: 'ساخن',
      platforms: 'المنصات (1–3)', leadToMember: 'نسبة من يشترك من العملاء المحتملين (٪)',
      copy: 'نص الإعلان (بالعربية فقط، باللهجة الأردنية)', hooks: 'الخطافات (20)', hooksHint: 'اختر 3 بالضبط للاختبار أولاً. الباقي مخزون للجولة التالية.',
      loadHooks: 'تحميل خطافات جاهزة', test: 'اختبار', bodies: 'النصوص (3–5، تغطي البارد والدافئ والساخن)', addBody: 'إضافة نص', removeBody: 'حذف',
      stage: 'المرحلة', format: 'الشكل', cta: 'الدعوة لاتخاذ إجراء (1)',
      measurement: 'القياس', targetCpa: 'التكلفة المستهدفة لكل عضو (= أقصى CAC)', maxCpl: 'أقصى تكلفة لكل عميل محتمل',
      cohortBudget: 'أقصى ميزانية إعلانية للدفعة', byStage: 'حسب المرحلة', killSpend: 'أوقف الإعلان بعد صرف هذا المبلغ دون أي عميل',
      hookRate: 'معدل الجذب (مشاهدات 3 ثوانٍ ÷ مرات الظهور)', frequency: 'جدّد عندما يتجاوز التكرار', scaling: 'خطة التوسّع',
      briefTitle: 'ملخص الحملة (للمستشار)', b_research: '1. البحث', b_desire: '2. الرغبة', b_usp: '3. الميزة الفريدة', b_bigIdea: '4. الفكرة الكبيرة',
      b_positioning: '5. التموضع', b_strategy: '6. الاستراتيجية', b_creative: '7–8. الإبداع والنص', b_platforms: '9. المنصات',
      b_measurement: '10. القياس', b_scaling: '11. التوسّع', testHooks: 'للاختبار أولاً', otherHooks: 'مخزون الخطافات',
      audience: 'الجمهور', ages: 'الأعمار', within: 'ضمن', km: 'كم', estimateNote: 'الأهداف مبنية على تقديرات إلى أن يؤكد صاحب النادي التكاليف.',
      err_hooks_count: 'اكتب الخطافات الـ 20 كلها', err_test_count: 'اختر 3 خطافات بالضبط للاختبار', err_duplicate: 'خطاف مكرر',
      err_latin: 'بالعربية فقط (مسموح InBody وCliQ واسم النادي)', err_bodies_count: 'استخدم 3–5 نصوص',
      err_stages_missing: 'غطِّ البارد والدافئ والساخن', err_invalid_stage: 'اختر مرحلة', err_invalid_format: 'اختر شكلاً',
      err_invalid_first_step: 'اختر خطوة أولى', err_age_order: 'يجب أن يكون أكبر من عمر البداية', err_split_sum: 'يجب أن يكون المجموع 100',
      err_invalid_platforms: 'اختر 1–3 منصات', err_hero_invalid: 'صحّح الفئة الأساسية أولاً', err_cac_not_positive: 'يجب أن يكون CAC للفئة الأساسية أكبر من صفر'
    }
  };

  // Built-in worked example (identical to examples/amman-gym.json)
  var EXAMPLE_GYM = {
    version: 1,
    profile: { gymName: 'Example mid-tier gym', area: 'Sweifieh, Amman', monthlyPrice: 35, capacityUse: 0.4 },
    logistics: {
      cliq: true, installments: 2, sessions: 'both', slots: ['early', 'afterWork'], ramadan: true,
      corporate: { enabled: true, minGroup: 5, discountPct: 0.1 }
    },
    gym: { C: 8, H: 7, f: 0.015, g: 0.08, S_free: 0, r: 0.5, churn: 0.12, minMarginPct: 0.4, targetRatio: 3, Gw: 3, Hg: 7, groupSize: 8 },
    tiers: [
      { id: 'starter', P: 99, W: 6, S: 0, M: 35 },
      { id: 'core', P: 179, W: 8, S: 4, M: 45 },
      { id: 'vip', P: 349, W: 8, S: 16, M: 79 }
    ],
    heroTier: 1,
    avatar: {
      goal: 'fatLoss',
      objections: ['noTime', 'intimidated', 'dontKnow', 'eatingOut', 'quitBefore', 'lateWork', 'deskPain', 'noResults', 'womenOnly', 'price']
    },
    value: { dream: 8, likelihood: 7, timeDelay: 4, effort: 3 },
    offer: {
      deliverables: ['smallGroup', 'whatsapp', 'plan', 'nutrition', 'progress', 'assessment', 'express'],
      bonuses: ['mealOutGuide', 'buddyPass', 'officeMobility'],
      riskTolerance: 'low',
      guaranteeId: 'conditionalFreeMonth',
      scarcity: { spots: 8, cohortStart: '2027-01-10', bonusDeadline: '2027-01-03' },
      naming: { magnet: 'newYear', avatar: 'deskPros', container: 'challenge' }
    },
    research: {
      customerWords: [
        'I joined a gym before and quit after 3 weeks.',
        'I don\'t know what to do on the machines.',
        'I eat lunch out every day because of work.',
        'My back hurts from sitting all day.'
      ],
      competitorAds: {
        date: '2026-12-08',
        notes: 'Chains near Sweifieh (Gold\'s Gym, VEGA) advertise New Year and end-of-year discounts. No ad speaks to beginners, names the desk job, or offers a guarantee.'
      }
    },
    ads: {
      desire: { en: 'Feel fit and confident in their clothes again after years at a desk.',
        ar: 'أن يستعيد لياقته وثقته بملابسه بعد سنوات على المكتب.' },
      usp: { en: 'An 8-week coached cohort for desk workers: 45-minute sessions, a written plan, and a free month if they show up and don\'t progress.',
        ar: 'دفعة مدرّبة لمدة 8 أسابيع للموظفين: حصص 45 دقيقة، وخطة مكتوبة، وشهر مجاني إذا التزموا ولم يتقدّموا.' },
      bigIdea: { en: 'Desk to fit in 8 weeks.', ar: 'من المكتب إلى اللياقة خلال 8 أسابيع.' },
      positioning: {
        category: { en: 'gym', ar: 'النادي' },
        who: { en: 'desk workers', ar: 'الموظفين' },
        need: { en: 'want a plan that fits their workday', ar: 'يريدون خطة تناسب دوامهم' }
      },
      firstStep: 'freeInbody',
      radiusKm: 5, ageMin: 23, ageMax: 35,
      split: { cold: 60, warm: 30, hot: 10 },
      platforms: ['meta', 'googleSearch'],
      leadToMember: 0.2,
      hooks: [
        { text: 'دوامك من 8 لـ 5 وما ضل وقت للجيم؟ 45 دقيقة بس، 3 مرات بالأسبوع.', test: true },
        { text: 'أول مرة بتفوت جيم؟ ولا يهمك، أول جلسة إلك لحالك مع المدرب.', test: true },
        { text: 'اشتركت قبل وبطّلت بعد 3 أسابيع؟ المشكلة مش فيك، ما حدا كان يتابعك.', test: true },
        { text: 'بتطلع من الشغل هلكان؟ هالبرنامج معمول لإلك بالزبط.', test: false },
        { text: 'ما عندك وقت؟ ولا حدا عنده. عشان هيك الحصة 45 دقيقة وبس.', test: false },
        { text: 'خايف تفوت الجيم وما تعرف شو تعمل؟ منمشي معك خطوة خطوة.', test: false },
        { text: 'بتفوت الجيم وبتضلك تلف بين الأجهزة؟ هون في خطة مكتوبة إلك إنت.', test: false },
        { text: 'خلّي شاورما الجمعة. وإحنا منعلمك شو تطلب من باقي المطاعم.', test: false },
        { text: 'غداك كل يوم من برّا عشان الشغل؟ منعطيك دليل شو تطلب من مطاعم عمّان.', test: false },
        { text: 'كل سنة بتحكي السنة الجاي رح أبلّش؟ يلا هالمرة مع مجموعة بتستناك.', test: false },
        { text: 'دوامك بيخلص متأخر؟ في حصص بعد الدوام وعلى آخر الليل.', test: false },
        { text: 'قعدة المكتب بتتعب الظهر. صحّح قعدتك وإنت بتتمرن.', test: false },
        { text: 'بتتمرن وما في نتيجة؟ منقيسك على InBody كل أسبوعين عشان تشوف الفرق بعينك.', test: false },
        { text: 'بدك تتمرني براحتك؟ في حصص للسيدات بس ومع مدرّبات.', test: false },
        { text: 'دافع اشتراك شهري وما بتروح؟ هاد أغلى اشتراك بتدفعه.', test: false },
        { text: 'إذا التزمت بالحصص وما شفت تقدّم، الشهر الجاي علينا.', test: false },
        { text: 'المقاعد محدودة بكل دفعة، عشان المدرب يعرف كل واحد بالاسم.', test: false },
        { text: 'تعال مع زملائك من الشغل ووفّروا كلكم.', test: false },
        { text: 'من المكتب للياقة بـ 8 أسابيع، بدون ما تقلب حياتك.', test: false },
        { text: 'السنة الجديدة بالصويفية بتبلّش بحصة 45 دقيقة. يلا؟', test: false }
      ],
      bodies: [
        { stage: 'cold', format: 'talkingHead',
          text: 'إذا يومك كله على المكتب، والجيم صار مكان بتتردد تفوته، هالبرنامج إلك. 8 أسابيع، 3 حصص بالأسبوع، كل حصة 45 دقيقة. مدرب بيكتبلك خطتك، وبيتابعك عالواتساب كل أسبوع، ومنقيسك على InBody عشان تشوف الفرق بعينك.' },
        { stage: 'warm', format: 'testimonial',
          text: 'فيديو لعضو حقيقي بموافقته المكتوبة، 20 إلى 30 ثانية، بدون نص محفوظ. اللقطة الأولى: العضو على مكتبه. الثانية: أول يوم إله بالنادي. الثالثة: هلأ بعد الأسابيع الثمانية. السؤال اللي بنسأله: شو كان مخوّفك قبل ما تبلّش، وشو تغيّر؟ ما منعدّل على كلامه وما منذكر أرقام وزن.' },
        { stage: 'hot', format: 'boldStatic',
          text: 'الدفعة الجاي بتبلّش 10 كانون الثاني، و8 مقاعد بس. سجّل قبل 3 كانون الثاني وخذ كل الهدايا ببلاش. وإذا التزمت بالحصص وما شفت تقدّم، الشهر الجاي علينا.' }
      ],
      cta: 'احجز فحص InBody المجاني وجلستك مع المدرب، المقاعد محدودة.'
    }
  };

  return {
    TIER_NAMES: TIER_NAMES, OBJECTIONS: OBJECTIONS, DELIVERABLES: DELIVERABLES, BONUSES: BONUSES,
    GUARANTEES: GUARANTEES, SCARCITY: SCARCITY, NAMING: NAMING, DREAM: DREAM,
    AD_STAGES: AD_STAGES, AD_FORMATS: AD_FORMATS, AD_PLATFORMS: AD_PLATFORMS, FIRST_STEPS: FIRST_STEPS,
    HOOK_BANK: HOOK_BANK, SCALING: SCALING, POSITIONING_TPL: POSITIONING_TPL,
    LEVER_ADVICE: LEVER_ADVICE, LOGISTICS: LOGISTICS, DISCLAIMER: DISCLAIMER, UI: UI, EXAMPLE_GYM: EXAMPLE_GYM
  };
});
