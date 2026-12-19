/* Lingo Planet Movies · film catalog. A film becomes "Now showing" when window.FILM_DATA[id] exists. */
window.FILMS=[
 {id:'zootopia',img:'img/films/zootopia-city.jpg',tag:'Anyone can be anything',t:'Zootopia',y:2016,st:'Disney',lv:'All levels',art:'city',c:['#1b1446','#7a2a4e'],
  blurb:'A small bunny becomes a big-city police officer and teams up with a clever fox. Funny, fast and full of everyday English.',
  ar:'أرنبة صغيرة بتبقى ظابطة في مدينة كبيرة وبتشتغل مع ثعلب ذكي. فيلم مضحك ومليان إنجليزي بنستخدمه كل يوم.'},
 {id:'harry-potter',img:'img/films/magic-hall.jpg',tag:'The magic begins',t:'Harry Potter',y:2001,st:'Warner Bros.',lv:'All levels',art:'magic',c:['#120d2e','#3b2a6b'],
  blurb:'A boy learns he is a wizard and goes to a school of magic. Classes, spells, friends and a lot of clear British English.',
  ar:'ولد بيعرف إنه ساحر وبيروح مدرسة سحر. حصص وتعاويذ وأصحاب وإنجليزي بريطاني واضح.'},
 {id:'finding-nemo',img:'img/films/coral-reef.jpg',tag:'Just keep swimming',t:'Finding Nemo',y:2003,st:'Disney · Pixar',lv:'All levels',art:'sea',c:['#06345c','#0f7bb5'],
  blurb:'A worried clownfish dad crosses the whole ocean to find his son, with a friend who forgets everything. Simple, clear and very funny English.',
  ar:'سمكة مهرّج أب قلقان بيعدّي المحيط كله عشان يلاقي ابنه، ومعاه صاحبة بتنسى كل حاجة. إنجليزي بسيط وواضح ومضحك جدًا.'},
 {id:'migration',img:'img/films/duck-sunset.jpg',tag:'Take the leap',t:'Migration',y:2023,st:'Illumination',lv:'All levels',art:'sky',c:['#2b1d5c','#d9548a'],
  blurb:'A duck family that never left their little pond flies all the way to Jamaica. Family talk, travel English and a lot of laughs.',
  ar:'عيلة بط عمرها ما سابت بركتها الصغيرة بتطير لحد جامايكا. كلام عيلة وإنجليزي سفر وضحك كتير.'},
 {id:'kung-fu-panda',img:'img/films/panda-bamboo.jpg',tag:'There is no secret ingredient',t:'Kung Fu Panda',y:2008,st:'DreamWorks',lv:'All levels',art:'panda',c:['#2a1408','#b5541d'],
  blurb:'A noodle-loving panda becomes the Dragon Warrior. Funny training scenes, wise masters and clear, simple English.',
  ar:'باندا بيحب النودلز بيبقى محارب التنين. تدريب مضحك ومعلمين حكماء وإنجليزي بسيط وواضح.'},
 {id:'paddington-2',img:'img/films/london-night.jpg',tag:'If we are kind and polite, the world will be right',t:'Paddington 2',y:2017,st:'StudioCanal',lv:'Level 2',art:'london',c:['#1b2a4a','#c8202a'],
  blurb:'A polite bear in London is sent to prison for a crime he did not do. Clear British English, everyday jobs, and lots of kindness.',
  ar:'دب مؤدب في لندن بيتحبس في جريمة ما عملهاش. إنجليزي بريطاني واضح، وشغلانات يومية، وطيبة كتير.'},
 {id:'the-wild-robot',img:'img/films/wild-island.jpg',tag:'Kindness is a survival skill',t:'The Wild Robot',y:2024,st:'DreamWorks',lv:'Level 2',art:'film',c:['#0f3b4a','#e0864a'],
  blurb:'A helper robot wakes up on a wild island and becomes a mother to a little goose. Feelings, family and survival — in clear, modern English.',
  ar:'روبوت مساعد بيصحى على جزيرة متوحشة وبيبقى أم لوزّة صغيرة. مشاعر وعيلة وبقاء — بإنجليزي حديث وواضح.'},
 {id:'inside-out',img:'img/films/emotion-orbs.jpg',tag:'Meet the little voices inside your head',t:'Inside Out',y:2015,st:'Disney · Pixar',lv:'Level 2',art:'film',c:['#2a2160','#ffc928'],
  blurb:"Five emotions live inside a girl's head as she moves to a new city. Perfect English for talking about feelings, family and growing up.",
  ar:'خمس مشاعر عايشين جوه دماغ بنت بتنقل لمدينة جديدة. إنجليزي ممتاز للكلام عن المشاعر والعيلة والكِبَر.'},
 {id:'up',img:'img/films/sky-balloons.jpg',tag:'Adventure is out there',t:'Up',y:2009,st:'Disney · Pixar',lv:'Level 2',art:'film',c:['#3a7bd5','#ffb400'],
  blurb:'A grumpy old man flies his house away with balloons — and a little explorer comes along. Great English for adventure, friendship and kindness.',
  ar:'رجل عجوز نكدي بيطير بيته بالبلالين — ومعاه مستكشف صغير. إنجليزي ممتاز للمغامرة والصداقة واللطف.'},
 {id:'ratatouille',img:'img/films/paris-kitchen.jpg',tag:'Anyone can cook',t:'Ratatouille',y:2007,st:'Disney · Pixar',lv:'Level 2',art:'film',c:['#14123a','#ffd36b'],
  blurb:'A young cook with a big dream finds his place in the best kitchen in Paris. Great English for food, work, teamwork and following your dream.',
  ar:'طباخ صغير عنده حلم كبير بيلاقي مكانه في أحسن مطبخ في باريس. إنجليزي ممتاز للأكل والشغل وروح الفريق وتحقيق الحلم.'}
];
/* Levels: a student subscribes to a level; free films stay outside the lock. */
window.PACKS=[
 {id:'p1',name:'Level 1',ar:'المستوى الأول',c:'#e23b4e',films:['zootopia','harry-potter','finding-nemo','migration','kung-fu-panda']},
 {id:'p2',name:'Level 2',ar:'المستوى التاني',c:'#ffb020',films:['paddington-2','the-wild-robot','inside-out','up','ratatouille']},
 {id:'p3',name:'Level 3',ar:'المستوى التالت',c:'#7c5cff',films:[]}
];
